const { FieldValue } = require("firebase-admin/firestore");
const { HttpsError } = require("firebase-functions/v2/https");

const reasons = ["answer", "verse", "wording", "other"];
const validId = (value) => typeof value === "string" && /^[\w-]{1,128}$/.test(value);

async function submitQuestionFeedback(db, uid, data) {
  const { gameId, questionIndex, reason, note = "" } = data ?? {};
  if (!validId(gameId) || !Number.isInteger(questionIndex) || questionIndex < 0 ||
      questionIndex >= 20 || !reasons.includes(reason) || typeof note !== "string" || note.length > 500) {
    throw new HttpsError("invalid-argument", "Choose a reason and keep your note under 500 characters.");
  }

  return db.runTransaction(async (transaction) => {
    const game = (await transaction.get(db.collection("activeGames").doc(uid))).data();
    const question = game?.questions?.[questionIndex];
    if (game?.gameId !== gameId || game.lastFeedback?.questionIndex !== questionIndex ||
        typeof question?.id !== "string" || !question.id || question.id.includes("/")) {
      throw new HttpsError("not-found", "Feedback is available after you answer the question.");
    }

    const queueRef = db.collection("questionFeedback").doc(question.id);
    const current = (await transaction.get(queueRef)).data();
    const open = current?.status === "open";
    const cycle = open ? current.cycle : (current?.cycle ?? 0) + 1;
    const entry = queueRef.collection("submissions").doc(cycle + "_" + uid);
    if ((await transaction.get(entry)).exists) return { duplicate: true };

    const summary = { reason, note: note.trim() };
    transaction.create(entry, { ...summary, submittedAt: FieldValue.serverTimestamp() });
    transaction.set(queueRef, {
      status: "open",
      cycle,
      question: question.question,
      correctAnswer: question.correctAnswer,
      verseReference: question.verseReference ?? "",
      count: (open ? current.count : 0) + 1,
      recent: [summary, ...(open ? current.recent : [])].slice(0, 10),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return { duplicate: false };
  });
}

async function listQuestionFeedback(db) {
  const snapshot = await db.collection("questionFeedback").where("status", "==", "open").limit(50).get();
  return { reports: snapshot.docs.map((doc) => {
    const { cycle, question, correctAnswer, verseReference, count, recent } = doc.data();
    return { id: doc.id, cycle, question, correctAnswer, verseReference, count, recent };
  }) };
}

async function resolveQuestionFeedback(db, { questionId, cycle, count }) {
  if (typeof questionId !== "string" || !questionId || questionId.includes("/") ||
      !Number.isInteger(cycle) || !Number.isInteger(count)) {
    throw new HttpsError("invalid-argument", "Invalid question feedback selection.");
  }
  return db.runTransaction(async (transaction) => {
    const ref = db.collection("questionFeedback").doc(questionId);
    const current = (await transaction.get(ref)).data();
    if (current?.status !== "open" || current.cycle !== cycle || current.count !== count) {
      throw new HttpsError("failed-precondition", "Feedback changed. Refresh the queue and review it again.");
    }
    transaction.update(ref, { status: "resolved", resolvedAt: FieldValue.serverTimestamp() });
    return { resolved: true };
  });
}

module.exports = { submitQuestionFeedback, listQuestionFeedback, resolveQuestionFeedback };
