const modes = ["multiple_choice", "true_false", "fill_blank", "timed_challenge"];
const categories = ["People", "Miracles", "Salvation", "History", "Prophecy", "Wisdom"];

function recordBadgeRound(previous, round, trackSteady = true) {
  const stats = {
    ...previous,
    rounds: (previous?.rounds ?? 0) + 1,
    correct: (previous?.correct ?? 0) + round.score,
    byMode: { ...previous?.byMode },
    byCategory: { ...previous?.byCategory },
    completedModes: [...(previous?.completedModes ?? [])],
  };
  const { score, totalQuestions, difficulty, gameType, category, review } = round;
  if (modes.includes(gameType) && !stats.completedModes.includes(gameType)) {
    stats.completedModes.push(gameType);
  }

  if (Array.isArray(review) && review.length === totalQuestions) {
    for (const answer of review) {
      if (!answer.correct) continue;
      const mode = answer.gameType ?? gameType;
      const topic = answer.category ?? category;
      if (modes.includes(mode)) stats.byMode[mode] = (stats.byMode[mode] ?? 0) + 1;
      if (categories.includes(topic)) stats.byCategory[topic] = (stats.byCategory[topic] ?? 0) + 1;
    }
  } else {
    if (modes.includes(gameType)) stats.byMode[gameType] = (stats.byMode[gameType] ?? 0) + score;
    if (categories.includes(category)) stats.byCategory[category] = (stats.byCategory[category] ?? 0) + score;
  }

  const perfect = score === totalQuestions;
  stats.perfect = !!stats.perfect || (perfect && totalQuestions >= 5);
  stats.fullRound = !!stats.fullRound || totalQuestions === 20;
  stats.twentyPerfect = !!stats.twentyPerfect || (perfect && totalQuestions === 20);
  stats.timedPerfect = !!stats.timedPerfect || (perfect && totalQuestions === 10 && gameType === "timed_challenge");
  stats.mediumTen = !!stats.mediumTen || (totalQuestions === 10 && score >= 8 && difficulty === "medium");
  stats.hardTen = !!stats.hardTen || (totalQuestions === 10 && score >= 8 && difficulty === "hard");

  if (trackSteady && totalQuestions >= 10) {
    stats.steady = score * 5 >= totalQuestions * 4 ? (stats.steady ?? 0) + 1 : 0;
    stats.bestSteady = Math.max(stats.bestSteady ?? 0, stats.steady);
  }
  return stats;
}

function earnedFreeBadges(profile, stats) {
  const earned = new Set(Array.isArray(profile.earnedBadges) ? profile.earnedBadges : []);
  const streak = Math.max(stats.bestStreak ?? 0, profile.streak ?? 0);
  const studied = profile.studyCorrectCount ?? 0;
  const tests = {
    first_round: stats.rounds >= 1,
    perfect_round: stats.perfect,
    full_round: stats.fullRound,
    ten_rounds: stats.rounds >= 10,
    fifty_rounds: stats.rounds >= 50,
    three_day_streak: streak >= 3,
    week_streak: streak >= 7,
    month_streak: streak >= 30,
    hundred_correct: stats.correct >= 100,
    five_hundred_correct: stats.correct >= 500,
    all_modes: modes.every((mode) => stats.completedModes?.includes(mode)),
    multiple_choice_regular: stats.byMode?.multiple_choice >= 25,
    true_false_regular: stats.byMode?.true_false >= 25,
    fill_blank_regular: stats.byMode?.fill_blank >= 25,
    timed_regular: stats.byMode?.timed_challenge >= 25,
    timed_perfect: stats.timedPerfect,
    medium_ten: stats.mediumTen,
    hard_ten: stats.hardTen,
    steady_hand: stats.bestSteady >= 5,
    twenty_perfect: stats.twentyPerfect,
    first_study: studied >= 1,
    five_study: studied >= 5,
    twenty_five_study: studied >= 25,
  };
  for (const category of categories) {
    tests[category.toLowerCase() + "_explorer"] = stats.byCategory?.[category] >= 20;
  }
  tests.all_categories = categories.every((category) => tests[category.toLowerCase() + "_explorer"]);
  for (const [badge, qualifies] of Object.entries(tests)) {
    if (qualifies) earned.add(badge);
  }
  return [...earned];
}

function restoreBadgeStats(rounds, dayForTimestamp) {
  let stats = {};
  const totals = new Map();
  for (const round of rounds) {
    if (!Number.isInteger(round.totalQuestions) || round.totalQuestions < 1 || round.totalQuestions > 20 ||
        !Number.isInteger(round.score) || round.score < 0 || round.score > round.totalQuestions) continue;
    stats = recordBadgeRound(stats, round, false);
    if (typeof round.completedAt?.toDate !== "function") continue;
    const day = dayForTimestamp(round.completedAt.toDate());
    totals.set(day, (totals.get(day) ?? 0) + round.totalQuestions);
  }

  let last;
  let streak = 0;
  for (const day of [...totals.keys()].sort()) {
    if (totals.get(day) < 5) continue;
    const yesterday = new Date(day + "T00:00:00Z");
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    streak = last === yesterday.toISOString().slice(0, 10) ? streak + 1 : 1;
    stats.bestStreak = Math.max(stats.bestStreak ?? 0, streak);
    last = day;
  }
  return stats;
}

module.exports = { recordBadgeRound, earnedFreeBadges, restoreBadgeStats };
