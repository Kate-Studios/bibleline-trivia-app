const { studyLists } = require("./study-lists");
const { communitySocial } = require("./community-social");
const { handleCommunity } = require("./community");
const { earnedPremiumBadges } = require("./premium-badges");
const { recordBadgeRound, earnedFreeBadges, restoreBadgeStats } = require("./badges");
const {
  awardProgressionXP, levelProgress, recordPlay, restorePlayProgress,
} = require("./progression");
const { normalizeTimeZone, localDay, planSignIn } = require("./daily-sign-in");
const { selectQuestions } = require("./question-sampling");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { randomUUID } = require("node:crypto");

initializeApp();

const db = getFirestore();

function requireUser(request) {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Sign in required.");
  }

  if (request.auth.token.email_verified !== true) {
    throw new HttpsError(
      "permission-denied",
      "Email verification required."
    );
  }

  return request.auth.uid;
}

exports.communitySocial = onCall((request) => communitySocial(db, getMembershipPlan, requireUser(request), request.data));

exports.community = onCall((request) => handleCommunity(db, requireUser(request), request.data));

async function getMembershipPlan(uid) {
  const account = await getAuth().getUser(uid);
  if (account.disabled || !account.emailVerified) {
    throw new HttpsError("permission-denied", "An active, verified account is required.");
  }
  if (account.customClaims?.bibleLineComplimentaryPremium === true) return "premium";
  const plan = account.customClaims?.bibleLinePlan;
  return plan === "premium" || plan === "supporter" ? plan : "free";
}

exports.studyLists = onCall((request) => studyLists(db, getMembershipPlan, requireUser(request), request.data));

exports.getMembership = onCall(async (request) => {
  const uid = requireUser(request);
  return { plan: await getMembershipPlan(uid) };
});

function initialProfile(request, uid) {
  return {
    uid,
    username: String(request.auth.token.name || "Player").trim().slice(0, 50) || "Player",
    xp: 0,
    level: 1,
    streak: 0,
    isPremium: false,
    createdAt: FieldValue.serverTimestamp(),
  };
}

exports.claimDailySignIn = onCall(async (request) => {
  const uid = requireUser(request);
  const ref = db.collection("users").doc(uid);

  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const profile = snapshot.exists ? snapshot.data() : initialProfile(request, uid);
    const timeZone = normalizeTimeZone(profile.timeZone) ||
      normalizeTimeZone(request.data?.timeZone);
    if (!timeZone) throw new HttpsError("invalid-argument", "A valid time zone is required.");

    const now = new Date();
    const day = localDay(now, timeZone);
    const update = planSignIn(profile, now, timeZone);
    if (!update) return { earnedXP: 0, day, timeZone };

    transaction.set(ref, {
      ...(snapshot.exists ? {} : profile),
      xp: update.xp,
      ...levelProgress(update.xp, profile.playProgress?.playDays ?? 0, profile.level),
      timeZone,
      dailySignIn: update.dailySignIn,
    }, { merge: true });
    return { earnedXP: update.earnedXP, day, timeZone };
  });
});

function publicQuestion(question) {
  return {
    id: question.id,
    question: question.question,
    options: question.gameType === "fill_blank"
      ? []
      : question.options,
    difficulty: question.difficulty,
    category: question.category,
    gameType: question.gameType,
    verseReference: question.verseReference,
  };
}

function deadline(question) {
  return question.gameType === "timed_challenge"
    ? Date.now() + 30000
    : null;
}

function calculateXP(score, total, difficulty) {
  let xp = score;

  if (total >= 5) {
    // Scale the bonus with correct answers above half of the round.
    xp += 2 * Math.max(0, 2 * score - total);
  }

  if (difficulty === "hard") {
    xp = Math.floor(xp * 1.5);
  }

  return xp;
}

async function loadBadgeStats(transaction, profileRef, timeZone) {
  const history = await transaction.get(profileRef.collection("games").select(
    "score", "totalQuestions", "gameType", "category", "difficulty", "review", "completedAt"
  ));
  return restoreBadgeStats(history.docs.map((doc) => doc.data()), (date) => localDay(date, timeZone));
}

async function readPlayerBadges(uid, timeZoneHint) {
  const plan = await getMembershipPlan(uid);
  const supporterActive = plan === "supporter";
  const premiumActive = plan === "premium";
  const ref = db.collection("users").doc(uid);
  const freeBadges = db.runTransaction(async (transaction) => {
    const profile = (await transaction.get(ref)).data();
    if (!profile) return { earned: [] };

    const timeZone = normalizeTimeZone(profile.timeZone) || normalizeTimeZone(timeZoneHint) || "UTC";
    const stats = profile.badgeStats ?? await loadBadgeStats(transaction, ref, timeZone);
    const earned = earnedFreeBadges(profile, stats);
    if (!profile.badgeStats || earned.length !== profile.earnedBadges?.length) {
      transaction.update(ref, { badgeStats: stats, earnedBadges: earned });
    }
    return { earned, profileBadgeId: profile.profileBadgeId ?? null };
  });

  if (!premiumActive) return { ...await freeBadges, supporterActive, premiumActive, premiumEarned: [] };

  const [progression, history, hardStudy] = await Promise.all([
    freeBadges,
    ref.collection("games").where("difficulty", "in", ["hard", "all"])
      .select("difficulty", "gameType", "category", "score", "totalQuestions", "review").get(),
    ref.collection("studiedQuestions").where("masteredOnHard", "==", true).limit(50).count().get(),
  ]);
  const premiumEarned = earnedPremiumBadges(history.docs.map((doc) => doc.data()), hardStudy.data().count);
  return { ...progression, supporterActive, premiumActive, premiumEarned };
}

exports.getPlayerBadges = onCall(async (request) => {
  const uid = requireUser(request);
  const badgeId = request.data?.profileBadgeId;
  if (badgeId !== undefined && badgeId !== null &&
      (typeof badgeId !== "string" || !/^[a-z0-9_]{1,60}$/.test(badgeId))) {
    throw new HttpsError("invalid-argument", "Select a valid badge.");
  }

  const badges = await readPlayerBadges(uid, request.data?.timeZone);
  if (badgeId === undefined) return badges;
  if (badgeId !== null && !badges.earned.includes(badgeId) && !badges.premiumEarned.includes(badgeId)) {
    throw new HttpsError("permission-denied", "Earn this badge before choosing it.");
  }

  await db.collection("users").doc(uid).update({ profileBadgeId: badgeId });
  return { ...badges, profileBadgeId: badgeId };
});

exports.startGame = onCall(async (request) => {
  const uid = requireUser(request);

  const {
    gameType = "all",
    difficulty = "all",
    category = "all",
    questionCount = 10,
  } = request.data || {};

  if (![5, 10, 15, 20].includes(questionCount)) {
    throw new HttpsError(
      "invalid-argument",
      "Invalid question count."
    );
  }

  const modes = [
    "all",
    "multiple_choice",
    "true_false",
    "fill_blank",
    "timed_challenge",
  ];

  const categories = [
    "all", "People", "Miracles",
    "Salvation", "History", "Prophecy", "Wisdom",
  ];

  if (
    !modes.includes(gameType) ||
    !["all", "easy", "medium", "hard"].includes(difficulty) ||
    !categories.includes(category)
  ) {
    throw new HttpsError("invalid-argument", "Invalid game settings.");
  }

  const selected = await selectQuestions(db.collection("questions"), {
    gameType,
    difficulty,
    category,
    questionCount,
  });

  if (!selected.length) {
    throw new HttpsError(
      "not-found",
      "No questions match these settings."
    );
  }

  const gameId = randomUUID();
  const deadlineMs = deadline(selected[0]);

  const activeRef = db.collection("activeGames").doc(uid);
  const profileRef = db.collection("users").doc(uid);
  await db.runTransaction(async (transaction) => {
    const active = (await transaction.get(activeRef)).data();
    if (active && active.status !== "completed" && active.questions?.length >= 10 &&
        Number.isInteger(active.lastFeedback?.questionIndex)) {
      const profile = (await transaction.get(profileRef)).data();
      if (profile?.badgeStats?.steady > 0) {
        transaction.update(profileRef, { "badgeStats.steady": 0 });
      }
    }
    transaction.set(activeRef, {
      gameId,
      uid,
      questions: selected,
      index: 0,
      score: 0,
      status: "playing",
      difficulty,
      gameType,
      category,
      deadlineMs,
      startedAt: FieldValue.serverTimestamp(),
    });
  });

  return {
    gameId,
    questionIndex: 0,
    totalQuestions: selected.length,
    question: publicQuestion(selected[0]),
    deadlineMs,
  };
});

exports.submitAnswer = onCall(async (request) => {
  const uid = requireUser(request);

  const { gameId, questionIndex, answer, timeZone } = request.data || {};

  if (
    typeof gameId !== "string" ||
    !Number.isInteger(questionIndex) ||
    typeof answer !== "string" ||
    answer.length > 300
  ) {
    throw new HttpsError("invalid-argument", "Invalid answer.");
  }

  const gameRef = db.collection("activeGames").doc(uid);
  const profileRef = db.collection("users").doc(uid);

  return db.runTransaction(async transaction => {
    const snapshot = await transaction.get(gameRef);

    if (!snapshot.exists) {
      throw new HttpsError("not-found", "Game not found.");
    }

    const game = snapshot.data();

    if (game.gameId !== gameId) {
      throw new HttpsError("failed-precondition", "Game changed.");
    }

    // Return the previously saved response on a retry.
    if (
      game.lastFeedback &&
      game.lastFeedback.questionIndex === questionIndex
    ) {
      return game.lastFeedback;
    }

    if (
      game.status !== "playing" ||
      game.index !== questionIndex
    ) {
      throw new HttpsError(
        "failed-precondition",
        "Question unavailable."
      );
    }

    const question = game.questions[game.index];

    const expired =
      game.deadlineMs !== null &&
      Date.now() >= game.deadlineMs;

    if (!answer.trim() && !expired) {
      throw new HttpsError(
        "invalid-argument",
        "An answer is required."
      );
    }

    const correct = !expired &&
      answer.trim().toLowerCase() ===
      question.correctAnswer.trim().toLowerCase();

    const score = game.score + (correct ? 1 : 0);
    const total = game.questions.length;
    const completed = game.index + 1 === total;

    const feedback = {
      questionIndex,
      correct,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation,
      score,
      totalQuestions: total,
      completed,
    };

    // A game already in progress during deployment may lack earlier answers.
    const previousReview = game.review ?? [];
    const review = previousReview.length === questionIndex
      ? [...previousReview, {
          questionId: question.id,
          question: question.question,
          gameType: question.gameType,
          category: question.category,
          difficulty: question.difficulty ?? null,
          options: question.gameType === "fill_blank" ? [] : question.options ?? [],
          submittedAnswer: answer.trim(),
          correctAnswer: question.correctAnswer,
          correct,
          timedOut: expired,
          verseReference: question.verseReference ?? "",
          explanation: question.explanation ?? "",
        }]
      : previousReview;

    if (completed) {
      const profileSnapshot =
        await transaction.get(profileRef);

      const profile = profileSnapshot.exists
        ? profileSnapshot.data()
        : initialProfile(request, uid);

      const previousXP = profile.xp || 0;
      const earnedXP = awardProgressionXP(previousXP, calculateXP(score, total, game.difficulty));
      const totalXP = previousXP + earnedXP;
      const savedTimeZone = normalizeTimeZone(profile.timeZone) || normalizeTimeZone(timeZone) || "UTC";
      const today = localDay(new Date(), savedTimeZone);
      let playProgress = profile.playProgress;
      if (!playProgress) {
        const history = await transaction.get(
          profileRef.collection("games").select("completedAt", "totalQuestions")
        );
        playProgress = restorePlayProgress(history.docs.map((doc) => doc.data()), today,
          (timestamp) => localDay(timestamp, savedTimeZone));
      }
      playProgress = recordPlay(playProgress, today, total);
      const progression = levelProgress(totalXP, playProgress.playDays, profile.level);
      const previousStats = profile.badgeStats ?? await loadBadgeStats(transaction, profileRef, savedTimeZone);
      const badgeStats = recordBadgeRound(previousStats, {
        score,
        totalQuestions: total,
        gameType: game.gameType,
        category: game.category,
        difficulty: game.difficulty,
        review,
      });
      badgeStats.bestStreak = Math.max(badgeStats.bestStreak ?? 0, playProgress.streak);
      const earnedBadges = earnedFreeBadges(profile, badgeStats);


      transaction.set(profileRef, {
        ...profile,
        xp: totalXP,
        ...progression,
        timeZone: savedTimeZone,
        streak: playProgress.streak,
        lastPlayedDay: today,
        playProgress,
        badgeStats,
        earnedBadges,
      });

      transaction.create(
        profileRef.collection("games").doc(gameId),
        {
          gameId,
          uid,
          score,
          totalQuestions: total,
          earnedXP,
          gameType: game.gameType,
          category: game.category,
          difficulty: game.difficulty,
          ...(review.length === total ? { review } : {}),
          completedAt: FieldValue.serverTimestamp(),
        }
      );

      feedback.earnedXP = earnedXP;
      feedback.totalXP = totalXP;
      Object.assign(feedback, progression);
      feedback.streak = playProgress.streak;
    }

    transaction.update(gameRef, {
      score,
      status: completed ? "completed" : "feedback",
      lastFeedback: feedback,
      review,
    });

    return feedback;
  });
});

exports.submitStudyAnswer = onCall(async (request) => {
  const uid = requireUser(request);
  const { gameId, questionIndex, answer } = request.data || {};
  if (
    typeof gameId !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(gameId) ||
    !Number.isInteger(questionIndex) || questionIndex < 0 || questionIndex >= 20 ||
    typeof answer !== "string" || !answer.trim() || answer.length > 300
  ) {
    throw new HttpsError("invalid-argument", "Invalid study answer.");
  }

  const profileRef = db.collection("users").doc(uid);
  const gameRef = profileRef.collection("games").doc(gameId);

  return db.runTransaction(async (transaction) => {
    const game = (await transaction.get(gameRef)).data();
    const question = game?.review?.[questionIndex];
    if (
      !question || question.correct !== false ||
      typeof question.questionId !== "string" ||
      !question.questionId || question.questionId.includes("/")
    ) {
      throw new HttpsError("not-found", "Missed question unavailable.");
    }

    const correct = answer.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase();
    if (!correct) return { correct: false, newlyMastered: false };

    // The question ID is shared across rounds, so repeats count only once.
    const progressRef = profileRef.collection("studiedQuestions").doc(question.questionId);
    const hard = (question.difficulty ?? game.difficulty) === "hard";
    const progress = await transaction.get(progressRef);
    if (progress.exists) {
      if (hard && progress.data().masteredOnHard !== true) {
        transaction.update(progressRef, { masteredOnHard: true });
      }
      return { correct: true, newlyMastered: false };
    }

    transaction.create(progressRef, {
      questionId: question.questionId,
      masteredAt: FieldValue.serverTimestamp(),
      masteredOnHard: hard,
    });
    transaction.update(profileRef, { studyCorrectCount: FieldValue.increment(1) });
    return { correct: true, newlyMastered: true };
  });
});

exports.nextQuestion = onCall(async (request) => {
  const uid = requireUser(request);

  const { gameId, questionIndex } = request.data || {};

  if (
    typeof gameId !== "string" ||
    !Number.isInteger(questionIndex)
  ) {
    throw new HttpsError("invalid-argument", "Invalid question.");
  }

  const gameRef = db.collection("activeGames").doc(uid);

  return db.runTransaction(async transaction => {
    const snapshot = await transaction.get(gameRef);

    if (!snapshot.exists) {
      throw new HttpsError("not-found", "Game not found.");
    }

    const game = snapshot.data();

    if (game.gameId !== gameId) {
      throw new HttpsError("failed-precondition", "Game changed.");
    }

    if (
      game.status === "playing" &&
      game.index === questionIndex
    ) {
      return {
        questionIndex,
        question: publicQuestion(game.questions[game.index]),
        deadlineMs: game.deadlineMs,
      };
    }

    if (
      game.status !== "feedback" ||
      questionIndex !== game.index + 1
    ) {
      throw new HttpsError(
        "failed-precondition",
        "Next question unavailable."
      );
    }

    const question = game.questions[questionIndex];
    const deadlineMs = deadline(question);

    transaction.update(gameRef, {
      index: questionIndex,
      status: "playing",
      deadlineMs,
    });

    return {
      questionIndex,
      question: publicQuestion(question),
      deadlineMs,
    };
  });
});

exports.importQuestions = require("./question-import").questionImport(db);


exports.reportQuestion = onCall((request) => require("./question-feedback").submitQuestionFeedback(db, requireUser(request), request.data));
