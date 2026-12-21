const { HttpsError } = require("firebase-functions/v2/https");

const maxLists = 20;
const maxQuestions = 50;
const validId = /^[A-Za-z0-9_-]{1,220}$/;

function requireId(value) {
  if (typeof value !== "string" || !validId.test(value) || /^__.*__$/.test(value)) {
    throw new HttpsError("invalid-argument", "Invalid Study List or round.");
  }
  return value;
}

function newListName(value) {
  const name = typeof value === "string" ? value.normalize("NFC").trim() : "";
  if (!name || name.length > 50 || /[\p{Cc}\p{Cf}]/u.test(name)) {
    throw new HttpsError("invalid-argument", "Enter a list name of 1–50 characters.");
  }
  return name;
}

async function studyLists(db, getMembershipPlan, uid, input) {
  const data = input ?? {};
  const profile = db.collection("users").doc(uid);
  const lists = profile.collection("studyLists");
  const catalog = profile.collection("studySettings").doc("catalog");
  const premium = (await getMembershipPlan(uid)) === "premium";

  if (data.action === "list") {
    const snapshot = await catalog.get();
    return { premium, lists: snapshot.data()?.lists ?? [] };
  }

  if (data.action === "view") {
    const snapshot = await lists.doc(requireId(data.listId)).get();
    if (!snapshot.exists) throw new HttpsError("not-found", "Study List unavailable.");
    return { items: snapshot.data().items };
  }

  if (data.action === "startPractice" || data.action === "checkPractice") {
    if (!premium) throw new HttpsError("permission-denied", "Practicing a Study List requires active Premium.");
    const snapshot = await lists.doc(requireId(data.listId)).get();
    const items = snapshot.data()?.items;
    if (!items?.length) throw new HttpsError("not-found", "No questions are available in this Study List.");

    if (data.action === "startPractice") {
      return { questions: items.map(({ question, options }) => ({ question, options: options ?? [] })) };
    }

    const index = data.questionIndex;
    const submitted = typeof data.answer === "string" ? data.answer.trim() : "";
    if (!Number.isInteger(index) || index < 0 || index >= items.length || !submitted || submitted.length > 2000) {
      throw new HttpsError("invalid-argument", "Enter a valid practice answer.");
    }
    const item = items[index];
    return {
      correct: submitted.toLowerCase() === item.correctAnswer.trim().toLowerCase(),
      correctAnswer: item.correctAnswer,
      verseReference: item.verseReference,
      explanation: item.explanation,
    };
  }

  if (data.action !== "save") throw new HttpsError("invalid-argument", "Unknown Study List action.");
  if (!premium) throw new HttpsError("permission-denied", "Saving questions requires active Premium.");

  const game = profile.collection("games").doc(requireId(data.gameId));
  const index = data.questionIndex;
  if (!Number.isInteger(index) || index < 0 || index >= 20) {
    throw new HttpsError("invalid-argument", "Invalid question.");
  }

  const name = data.listId == null ? newListName(data.name) : null;
  const id = name === null
    ? requireId(data.listId)
    : "list-" + Buffer.from(name.toLowerCase(), "utf8").toString("base64url");
  const list = lists.doc(id);

  return db.runTransaction(async (tx) => {
    const [gameSnapshot, listSnapshot, catalogSnapshot] = await tx.getAll(game, list, catalog);
    const round = gameSnapshot.data();
    const answer = round?.review?.[index];
    if (!round?.completedAt || !Array.isArray(round.review) || round.review.length !== round.totalQuestions ||
        typeof answer?.questionId !== "string" || !answer.questionId ||
        typeof answer.question !== "string" || !answer.question ||
        typeof answer.correctAnswer !== "string" || !answer.correctAnswer) {
      throw new HttpsError("not-found", "This question is unavailable in your completed rounds.");
    }

    const existing = listSnapshot.data();
    if (!existing && name === null) throw new HttpsError("not-found", "Study List unavailable.");
    const entries = catalogSnapshot.data()?.lists ?? [];
    if (!existing && entries.length >= maxLists) {
      throw new HttpsError("resource-exhausted", "You can create up to 20 Study Lists.");
    }

    const items = existing?.items ?? [];
    const listName = existing?.name ?? name;
    if (items.some((item) => item.questionId === answer.questionId)) {
      return { name: listName, alreadySaved: true };
    }
    if (items.length >= maxQuestions) {
      throw new HttpsError("resource-exhausted", "A Study List can hold up to 50 questions.");
    }

    const next = [...items, {
      questionId: answer.questionId,
      question: answer.question,
      correctAnswer: answer.correctAnswer,
      options: Array.isArray(answer.options) ? answer.options : [],
      verseReference: answer.verseReference ?? "",
      explanation: answer.explanation ?? "",
    }];
    const summary = { id, name: listName, count: next.length };
    tx.set(list, { name: listName, items: next });
    tx.set(catalog, { lists: existing
      ? entries.map((entry) => entry.id === id ? summary : entry)
      : [...entries, summary] });
    return { name: listName, alreadySaved: false };
  });
}

module.exports = { studyLists };
