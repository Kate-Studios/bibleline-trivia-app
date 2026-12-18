const { createHash, randomBytes, randomInt } = require("node:crypto");

function scope(gameType, difficulty, category) {
  return [gameType, difficulty, category].join("|");
}

function samplingFields(id, { gameType, difficulty, category }) {
  if (!["multiple_choice", "true_false", "fill_blank", "timed_challenge"].includes(gameType) ||
      !["easy", "medium", "hard"].includes(difficulty) ||
      !["People", "Miracles", "Salvation", "History", "Prophecy", "Wisdom"].includes(category)) {
    throw new Error("Invalid question filters for " + id);
  }
  const sampleScopes = [];
  for (const mode of ["all", gameType]) {
    for (const level of ["all", difficulty]) {
      for (const topic of ["all", category]) {
        sampleScopes.push(scope(mode, level, topic));
      }
    }
  }
  return { sampleScopes, sampleKey: createHash("sha256").update(id).digest("hex") };
}

async function selectQuestions(collection, settings, pivot = randomBytes(32).toString("hex")) {
  const { gameType, difficulty, category, questionCount } = settings;
  const timed = gameType === "timed_challenge";
  const matchingScope = scope(gameType, difficulty, category);
  const matching = timed
    ? collection.where("sampleScopes", "array-contains-any", [
      matchingScope,
      scope("multiple_choice", difficulty, category),
    ])
    : collection.where("sampleScopes", "array-contains", matchingScope);
  const query = matching.orderBy("sampleKey");
  const first = await query.startAt(pivot).limit(questionCount).get();
  const docs = [...first.docs];
  const missing = questionCount - docs.length;
  if (missing > 0) {
    const wrapped = await query.endBefore(pivot).limit(missing).get();
    docs.push(...wrapped.docs);
  }

  const questions = docs.map((doc) => {
    const { sampleKey, sampleScopes, ...data } = doc.data();
    const roundMode = timed ? "timed_challenge" : (
      data.gameType === "timed_challenge" ? "multiple_choice" : data.gameType
    );
    return { ...data, id: doc.id, gameType: roundMode };
  });
  for (let index = questions.length - 1; index > 0; index--) {
    const other = randomInt(index + 1);
    [questions[index], questions[other]] = [questions[other], questions[index]];
  }
  return questions;
}

module.exports = { samplingFields, selectQuestions };
