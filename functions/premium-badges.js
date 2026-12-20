const mastery = new Map([
  ["People", "people_mastery"],
  ["Miracles", "miracles_mastery"],
  ["Salvation", "salvation_mastery"],
  ["History", "history_mastery"],
  ["Prophecy", "prophecy_mastery"],
  ["Wisdom", "wisdom_mastery"],
]);

function earnedPremiumBadges(rounds, hardStudyCount) {
  const correctByCategory = new Map(Array.from(mastery.keys(), (category) => [category, new Set()]));
  const earned = new Set();

  for (const round of rounds) {
    if (round.difficulty === "hard" && round.totalQuestions === 20 && round.score === 20) {
      if (round.gameType === "timed_challenge") earned.add("perfect_under_pressure");
      if (round.gameType === "fill_blank") earned.add("word_for_word");
    }

    for (const answer of round.review ?? []) {
      if (answer.correct !== true || (answer.difficulty ?? round.difficulty) !== "hard") continue;
      if (typeof answer.questionId !== "string" || !answer.questionId) continue;
      correctByCategory.get(answer.category ?? round.category)?.add(answer.questionId);
    }
  }

  for (const [category, id] of mastery) {
    if (correctByCategory.get(category).size >= 50) earned.add(id);
  }
  if (Array.from(mastery.values()).every((id) => earned.has(id))) earned.add("master_all_six");
  if (hardStudyCount >= 50) earned.add("comeback_scholar");
  return [...earned];
}

module.exports = { earnedPremiumBadges };
