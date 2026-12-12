import { readFileSync, writeFileSync } from "node:fs";

const files = [
  "supabase/migrations/003_sample_data.sql",
  "supabase/migrations/005_game_modes_and_categories.sql",
];

function extractRows(file) {
  const sql = readFileSync(file, "utf8");

  const insert = sql.match(
    /INSERT INTO public\.questions\s*\([^)]*\)\s*VALUES\s*([\s\S]*?);/i
  );

  if (!insert) {
    throw new Error(`Questions not found in ${file}`);
  }

  const body = insert[1].replace(/^\s*--.*$/gm, "");

  return [...body.matchAll(
    /\(\s*('(?:''|[^'])*'(?:\s*,\s*'(?:''|[^'])*')*)\s*\)/g
  )].map(row =>
    [...row[1].matchAll(/'((?:''|[^'])*)'/g)]
      .map(value => value[1].replace(/''/g, "'"))
  );
}

const originalCategories = [
  "People", "History", "People", "Salvation",
  "Wisdom", "People", "Salvation", "Miracles",
  "People", "History",
];

const first = extractRows(files[0]);
const second = extractRows(files[1]);

if (first.length !== 10 || second.length !== 10) {
  throw new Error("Unexpected question count. Import stopped.");
}

const rows = [...first, ...second];

const questions = rows.map((row, index) => {
  const [
    question,
    optionsJson,
    correctAnswer,
    difficulty,
    category,
    verseReference,
    explanation,
    gameType,
  ] = row;

  const options = JSON.parse(optionsJson);

  if (!options.includes(correctAnswer)) {
    throw new Error(`Invalid answer for question ${index + 1}`);
  }

  return {
    id: `q${String(index + 1).padStart(3, "0")}`,
    question,
    options,
    correctAnswer,
    difficulty,
    category: index < 10
      ? originalCategories[index]
      : category,
    verseReference,
    explanation,
    gameType: gameType || "multiple_choice",
  };
});

writeFileSync(
  "questions.seed.json",
  JSON.stringify(questions, null, 2)
);

console.log(`Successfully exported ${questions.length} questions.`);