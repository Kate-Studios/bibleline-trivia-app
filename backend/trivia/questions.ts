import { api } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";

const db = new SQLDatabase("trivia", {
  migrations: "./migrations",
});

export type QuestionType = "multiple_choice" | "true_false" | "fill_blank" | "timed_challenge";
export type QuestionCategory = "people" | "miracles" | "salvation" | "history" | "prophecy" | "wisdom";
export type QuestionDifficulty = "beginner" | "intermediate" | "advanced";

export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  verseRef: string;
  options?: string[];
  correctAnswer: string;
  correctIndex?: number;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  xp: number;
  explanation: string;
  timeLimit?: number;
}

export interface GetQuestionsRequest {
  type?: QuestionType;
  difficulty?: QuestionDifficulty;
  category?: QuestionCategory;
  limit?: number;
}

export interface GetQuestionsResponse {
  questions: Question[];
}

export interface GetQuestionByIdRequest {
  id: string;
}

// Retrieves a single question by its ID.
export const getQuestionById = api<GetQuestionByIdRequest, { question: Question | null }>(
  { expose: false, method: "POST", path: "/trivia/internal/question" },
  async ({ id }) => {
    const row = await db.queryRow<any>`SELECT * FROM questions WHERE id = ${id}`;
    if (!row) {
      return { question: null };
    }
    const question: Question = {
      id: row.id,
      type: row.type,
      prompt: row.prompt,
      verseRef: row.verse_ref,
      options: row.options ? JSON.parse(row.options) : undefined,
      correctAnswer: row.correct_answer,
      correctIndex: row.correct_index === null ? undefined : row.correct_index,
      category: row.category,
      difficulty: row.difficulty,
      xp: row.xp,
      explanation: row.explanation,
      timeLimit: row.time_limit === null ? undefined : row.time_limit,
    };
    return { question };
  }
);

// Retrieves trivia questions based on filters.
export const getQuestions = api<GetQuestionsRequest, GetQuestionsResponse>(
  { expose: true, method: "POST", path: "/trivia/questions" },
  async (req) => {
    // Auto-seed if no questions exist
    const count = await db.queryRow<{ count: string }>`SELECT COUNT(*) as count FROM questions`;
    if (!count || parseInt(count.count) === 0) {
      await seedQuestionsInternal();
    }

    let query = "SELECT * FROM questions";
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (req.type) {
      conditions.push(`type = $${params.length + 1}`);
      params.push(req.type);
    }
    if (req.difficulty) {
      conditions.push(`difficulty = $${params.length + 1}`);
      params.push(req.difficulty);
    }
    if (req.category) {
      conditions.push(`category = $${params.length + 1}`);
      params.push(req.category);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(" AND ")}`;
    }

    query += ` ORDER BY RANDOM() LIMIT $${params.length + 1}`;
    params.push(req.limit || 10);

    const rows = await db.rawQueryAll<any>(query, ...params);
    
    // Parse options JSON and map to proper interface
    const questions: Question[] = rows.map(row => ({
      id: row.id,
      type: row.type,
      prompt: row.prompt,
      verseRef: row.verse_ref,
      options: row.options ? JSON.parse(row.options) : undefined,
      correctAnswer: row.correct_answer,
      correctIndex: row.correct_index === null ? undefined : row.correct_index,
      category: row.category,
      difficulty: row.difficulty,
      xp: row.xp,
      explanation: row.explanation,
      timeLimit: row.time_limit === null ? undefined : row.time_limit,
    }));

    return { questions };
  }
);

// Initializes the database with sample questions.
export const seedQuestions = api<void, { message: string }>(
  { expose: true, method: "POST", path: "/trivia/seed" },
  async () => {
    return await seedQuestionsInternal();
  }
);

async function seedQuestionsInternal(): Promise<{ message: string }> {
  // Check if questions already exist
  const existingCount = await db.queryRow<{ count: string }>`
    SELECT COUNT(*) as count FROM questions
  `;

  if (existingCount?.count && parseInt(existingCount.count) > 0) {
    return { message: "Questions already seeded" };
  }

  const questions = getSampleQuestions();
  
  for (const q of questions) {
    await db.exec`
      INSERT INTO questions (id, type, prompt, verse_ref, options, correct_answer, correct_index, category, difficulty, xp, explanation, time_limit)
      VALUES (${q.id}, ${q.type}, ${q.prompt}, ${q.verseRef}, ${q.options ? JSON.stringify(q.options) : null}, ${q.correctAnswer}, ${q.correctIndex === undefined ? null : q.correctIndex}, ${q.category}, ${q.difficulty}, ${q.xp}, ${q.explanation}, ${q.timeLimit || null})
    `;
  }

  return { message: `Seeded ${questions.length} questions` };
}

function getSampleQuestions(): Question[] {
  return [
    // ==================================
    // Multiple Choice - Beginner (30)
    // ==================================
    {
      id: "mc-b-001", type: "multiple_choice", prompt: "Who was the first man created by God?", verseRef: "Genesis 2:7",
      options: ["Abraham", "Adam", "Moses", "Noah"], correctAnswer: "Adam", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "And the LORD God formed man of the dust of the ground, and breathed into his nostrils the breath of life; and man became a living soul."
    },
    {
      id: "mc-b-002", type: "multiple_choice", prompt: "How many days did it take God to create the world?", verseRef: "Genesis 1:31-2:2",
      options: ["5", "6", "7", "8"], correctAnswer: "6", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "And God saw every thing that he had made, and, behold, it was very good. And the evening and the morning were the sixth day."
    },
    {
      id: "mc-b-003", type: "multiple_choice", prompt: "What did Jesus turn water into at the wedding in Cana?", verseRef: "John 2:9",
      options: ["Oil", "Wine", "Milk", "Honey"], correctAnswer: "Wine", correctIndex: 1,
      category: "miracles", difficulty: "beginner", xp: 10,
      explanation: "When the ruler of the feast had tasted the water that was made wine, and knew not whence it was."
    },
    {
      id: "mc-b-004", type: "multiple_choice", prompt: "Who betrayed Jesus for thirty pieces of silver?", verseRef: "Matthew 26:15",
      options: ["Peter", "John", "Judas Iscariot", "Thomas"], correctAnswer: "Judas Iscariot", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "And said unto them, What will ye give me, and I will deliver him unto you? And they covenanted with him for thirty pieces of silver."
    },
    {
      id: "mc-b-005", type: "multiple_choice", prompt: "How many apostles did Jesus choose?", verseRef: "Matthew 10:1",
      options: ["10", "11", "12", "13"], correctAnswer: "12", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "And when he had called unto him his twelve disciples, he gave them power against unclean spirits."
    },
    {
      id: "mc-b-006", type: "multiple_choice", prompt: "Who built the ark to survive the great flood?", verseRef: "Genesis 6:14",
      options: ["Abraham", "Moses", "Noah", "David"], correctAnswer: "Noah", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "Make thee an ark of gopher wood; rooms shalt thou make in the ark, and shalt pitch it within and without with pitch."
    },
    {
      id: "mc-b-007", type: "multiple_choice", prompt: "What was the name of the giant that David defeated?", verseRef: "1 Samuel 17:4",
      options: ["Samson", "Goliath", "Og", "Gog"], correctAnswer: "Goliath", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "And there went out a champion out of the camp of the Philistines, named Goliath, of Gath, whose height was six cubits and a span."
    },
    {
      id: "mc-b-008", type: "multiple_choice", prompt: "In which city was Jesus born?", verseRef: "Luke 2:4",
      options: ["Jerusalem", "Nazareth", "Bethlehem", "Capernaum"], correctAnswer: "Bethlehem", correctIndex: 2,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "And Joseph also went up from Galilee, out of the city of Nazareth, into Judaea, unto the city of David, which is called Bethlehem."
    },
    {
      id: "mc-b-009", type: "multiple_choice", prompt: "Who was swallowed by a great fish?", verseRef: "Jonah 1:17",
      options: ["Jonah", "Job", "Joshua", "Jeremiah"], correctAnswer: "Jonah", correctIndex: 0,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "Now the LORD had prepared a great fish to swallow up Jonah. And Jonah was in the belly of the fish three days and three nights."
    },
    {
      id: "mc-b-010", type: "multiple_choice", prompt: "Who was the strongest man in the Bible?", verseRef: "Judges 16:17",
      options: ["David", "Samson", "Solomon", "Daniel"], correctAnswer: "Samson", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "Samson's strength was legendary, a gift from God as long as he remained a Nazarite."
    }
  ];
}
