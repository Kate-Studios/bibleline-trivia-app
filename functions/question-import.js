const { listQuestionFeedback, resolveQuestionFeedback } = require("./question-feedback");
const { samplingFields } = require("./question-sampling");
const { createHash } = require("node:crypto");
const { defineString } = require("firebase-functions/params");
const { onCall, HttpsError } = require("firebase-functions/v2/https");

const adminUid = defineString("QUESTION_IMPORT_ADMIN_UID", { default: "" });
const categories = ["People", "Miracles", "Salvation", "History", "Prophecy", "Wisdom"];
const requiredColumns = [
  "question", "correctAnswer", "gameType", "difficulty", "category",
  "verseReference", "explanation", "option_1", "option_2", "option_3", "option_4",
];

function normalize(value) {
  return String(value ?? "").normalize("NFKC").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

function digest(value) {
  return createHash("sha256").update(value).digest("hex");
}

function parseCsv(csv) {
  if (typeof csv !== "string" || !csv.length || Buffer.byteLength(csv) > 300000) {
    throw new HttpsError("invalid-argument", "Choose a CSV smaller than 300 KB.");
  }

  csv = csv.replace(/^\uFEFF/, "");
  const field = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n|\n|\r|$)/y;
  const records = [];
  let record = [];
  while (field.lastIndex < csv.length) {
    const match = field.exec(csv);
    if (!match || !match[0].length) {
      throw new HttpsError("invalid-argument", "Check the CSV quoting and separators.");
    }
    record.push((match[1]?.replace(/""/g, '"') ?? match[2]).trim());
    if (match[3] !== ",") {
      records.push(record);
      record = [];
    }
  }
  if (record.length) records.push([...record, ""]);
  const headers = records.shift() ?? [];
  const rows = records.filter((row) => row.some(Boolean));
  if (new Set(headers).size !== headers.length ||
      !requiredColumns.every((column) => headers.includes(column))) {
    throw new HttpsError("invalid-argument", "Use the question review CSV column headings.");
  }
  if (!rows.length || rows.length > 100 || rows.some((row) => row.length !== headers.length)) {
    throw new HttpsError("invalid-argument", "Upload 1 to 100 questions with the same columns on every row.");
  }

  return rows.map((row, index) => {
    const get = (column) => row[headers.indexOf(column)];
    const options = [1, 2, 3, 4].map((number) => get("option_" + number)).filter(Boolean);
    const { question, correctAnswer, gameType, difficulty, category, verseReference, explanation } =
      Object.fromEntries(requiredColumns.slice(0, 7).map((column) => [column, get(column)]));
    const data = { question, correctAnswer, gameType, difficulty, category, verseReference, explanation, options };
    const required = [question, correctAnswer, verseReference, explanation, ...options];
    const validOptions = options.every((option) => option.length <= 300) &&
      new Set(options.map(normalize)).size === options.length &&
      options.includes(correctAnswer);
    const validMode =
      ((gameType === "multiple_choice" || gameType === "timed_challenge") &&
        options.length === 4 && validOptions) ||
      (gameType === "true_false" && options.length === 2 && validOptions &&
        options.includes("True") && options.includes("False")) ||
      (gameType === "fill_blank" && !options.length &&
        question.match(/_{2,}/g)?.length === 1 && !correctAnswer.includes(","));
    const error = !required.every(normalize) || question.length > 1000 ||
      correctAnswer.length > 300 || explanation.length > 2000 || verseReference.length > 120 ||
      !["easy", "medium", "hard"].includes(difficulty) || !categories.includes(category) || !validMode
      ? "Check the question, answer, options, mode, difficulty, category, reference, and explanation."
      : "";
    return { row: index + 1, data, error };
  });
}

function reviewRows(rows, questions) {
  const seen = new Map();
  const byAnswer = new Map();
  const byVerse = new Map();

  function remember(question) {
    const text = normalize(question.question);
    const answer = normalize(question.correctAnswer);
    const verse = normalize(question.verseReference);
    if (text && !seen.has(text)) seen.set(text, question.question);
    if (answer && !["true", "false"].includes(answer)) {
      const matches = byAnswer.get(answer) ?? [];
      matches.push(question.question);
      byAnswer.set(answer, matches);
    }
    if (verse) {
      const matches = byVerse.get(verse) ?? [];
      matches.push(question.question);
      byVerse.set(verse, matches);
    }
  }

  questions.forEach(remember);
  return rows.map(({ row, data, error }) => {
    const key = normalize(data.question);
    const existing = seen.get(key);
    const matches = [...new Set([
      ...(byAnswer.get(normalize(data.correctAnswer)) ?? []),
      ...(byVerse.get(normalize(data.verseReference)) ?? []),
    ])];
    const status = error ? "invalid" : existing ? "duplicate" : matches.length ? "review" : "ready";
    if (!error && !existing) remember(data);
    return {
      row,
      question: data.question,
      status,
      detail: error || existing || matches.slice(0, 6).join(" • "),
      ...(matches.length > 6 && status === "review" ? { moreMatches: true } : {}),
    };
  });
}

function describeCoverage(questions) {
  const target = 20;
  const cells = new Map();
  for (const gameType of ["multiple_choice", "true_false", "fill_blank"]) {
    for (const category of categories) {
      for (const difficulty of ["easy", "medium", "hard"]) {
        cells.set([gameType, difficulty, category].join("|"), { gameType, category, difficulty, count: 0 });
      }
    }
  }

  let timedOnly = 0;
  let excluded = 0;
  for (const question of questions) {
    const { gameType, difficulty, category, sampleScopes, sampleKey } = question;
    const key = [gameType, difficulty, category].join("|");
    const cell = cells.get(key);
    const indexed = typeof sampleKey === "string" && /^[a-f0-9]{64}$/.test(sampleKey) &&
      Array.isArray(sampleScopes) && sampleScopes.includes(key);
    if (indexed && cell) {
      cell.count++;
    } else if (indexed && gameType === "timed_challenge" &&
        cells.has(["multiple_choice", difficulty, category].join("|"))) {
      timedOnly++;
    } else {
      excluded++;
    }
  }

  return {
    target,
    total: questions.length,
    timedOnly,
    excluded,
    cells: [...cells.values()]
      .map((cell) => ({ ...cell, needed: Math.max(0, target - cell.count) }))
      .sort((a, b) => b.needed - a.needed),
  };
}

function questionImport(db) {
  return onCall(async (request) => {
    const uid = adminUid.value();
    if (!uid || request.auth?.uid !== uid || request.auth.token.email_verified !== true) {
      throw new HttpsError("permission-denied", "Question import requires an authorized admin account.");
    }
    const { action, csv, selected, reviewId } = request.data ?? {};
    if (action === "listFeedback") return listQuestionFeedback(db);
    if (action === "resolveFeedback") return resolveQuestionFeedback(db, request.data);
    if (action === "coverage") {
      const snapshot = await db.collection("questions")
        .select("gameType", "difficulty", "category", "sampleKey", "sampleScopes").get();
      return describeCoverage(snapshot.docs.map((doc) => doc.data()));
    }
    if (!["preview", "import"].includes(action)) {
      throw new HttpsError("invalid-argument", "Choose preview or import.");
    }

    const rows = parseCsv(csv);
    const collection = db.collection("questions");
    const snapshot = await collection.select("question", "correctAnswer", "verseReference").get();
    const review = reviewRows(rows, snapshot.docs.map((doc) => doc.data()));
    const currentReviewId = digest(JSON.stringify([csv, review]));
    if (action === "preview") return { review, reviewId: currentReviewId };

    if (reviewId !== currentReviewId) {
      throw new HttpsError("failed-precondition", "The question bank changed. Preview the file again.");
    }
    if (!Array.isArray(selected) || !selected.length || selected.length > rows.length ||
      new Set(selected).size !== selected.length || !selected.every((row) =>
        Number.isInteger(row) && ["ready", "review"].includes(review[row - 1]?.status)
      )) {
      throw new HttpsError("invalid-argument", "Select valid questions from the preview.");
    }

    const batch = db.batch();
    for (const row of selected) {
      const data = rows[row - 1].data;
      const id = "csv-" + digest(normalize(data.question));
      batch.create(collection.doc(id), { ...data, id, ...samplingFields(id, data) });
    }
    try {
      await batch.commit();
    } catch (error) {
      if (error.code === 6) {
        throw new HttpsError("already-exists", "A question was added concurrently. Preview the file again.");
      }
      throw error;
    }
    return { imported: selected.length };
  });
}

module.exports = { questionImport, parseCsv, reviewRows };
