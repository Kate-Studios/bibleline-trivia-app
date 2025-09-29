import { api } from "encore.dev/api";
import { createClient } from "@supabase/supabase-js";
import type {
  QuestionType,
  QuestionCategory,
  QuestionDifficulty,
  Question,
} from "../shared/questionTypes";

export type { QuestionType, QuestionCategory, QuestionDifficulty, Question };

const supabaseUrl = process.env.SUPABASE_URL;
if (!supabaseUrl) {
  throw new Error(
    "Supabase URL is not configured. Set the SUPABASE_URL environment variable.",
  );
}

const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseServiceKey) {
  throw new Error(
    "Supabase service role key is not configured. Set the SUPABASE_SERVICE_ROLE_KEY environment variable.",
  );
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

type SupabaseDifficulty = "easy" | "medium" | "hard" | string;

interface SupabaseQuestionRow {
  id: string;
  question: string;
  options: string[] | string | null;
  correct_answer: string;
  difficulty: SupabaseDifficulty;
  category: string | null;
  verse_reference: string | null;
  explanation: string | null;
  game_type: string | null;
}

const difficultyFromSupabase: Record<
  SupabaseDifficulty,
  QuestionDifficulty | undefined
> = {
  easy: "beginner",
  medium: "intermediate",
  hard: "advanced",
};

const difficultyToSupabase: Record<QuestionDifficulty, SupabaseDifficulty> = {
  beginner: "easy",
  intermediate: "medium",
  advanced: "hard",
};

const xpByDifficulty: Record<QuestionDifficulty, number> = {
  beginner: 10,
  intermediate: 15,
  advanced: 20,
};

const defaultTimeLimitByDifficulty: Record<QuestionDifficulty, number> = {
  beginner: 15,
  intermediate: 12,
  advanced: 10,
};

const validCategories: readonly QuestionCategory[] = [
  "people",
  "miracles",
  "salvation",
  "history",
  "prophecy",
  "wisdom",
];

function mapQuestionType(value: string | null): QuestionType {
  const defaultType: QuestionType = "multiple_choice";
  if (!value) return defaultType;

  const normalized = value.toLowerCase() as QuestionType;
  const validTypes: QuestionType[] = [
    "multiple_choice",
    "true_false",
    "fill_blank",
    "timed_challenge",
  ];

  return validTypes.includes(normalized) ? normalized : defaultType;
}

function mapDifficulty(value: SupabaseDifficulty | null | undefined): QuestionDifficulty {
  return difficultyFromSupabase[value ?? ""] ?? "beginner";
}

function mapCategoryFromSupabase(value: string | null | undefined): QuestionCategory {
  const normalized = (value ?? "history").toLowerCase();
  if ((validCategories as readonly string[]).includes(normalized)) {
    return normalized as QuestionCategory;
  }
  return "history";
}

function mapCategoryToSupabase(value: QuestionCategory): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function parseOptions(options: SupabaseQuestionRow["options"]): string[] | undefined {
  if (!options) return undefined;
  if (Array.isArray(options)) {
    return options.map((opt) => String(opt));
  }

  try {
    const parsed = JSON.parse(options);
    return Array.isArray(parsed) ? parsed.map((opt) => String(opt)) : undefined;
  } catch (error) {
    console.error("Failed to parse Supabase question options:", error);
    return undefined;
  }
}

function mapSupabaseQuestion(row: SupabaseQuestionRow): Question {
  const difficulty = mapDifficulty(row.difficulty);
  const type = mapQuestionType(row.game_type);
  const options = parseOptions(row.options);
  const correctIndex = options
    ? options.findIndex(
      (option) =>
        option.trim().toLowerCase() === row.correct_answer.trim().toLowerCase(),
    )
    : -1;

  const mapped: Question = {
    id: row.id,
    type,
    prompt: row.question,
    verseRef: row.verse_reference ?? "",
    options: options?.length ? options : undefined,
    correctAnswer: row.correct_answer,
    correctIndex: correctIndex >= 0 ? correctIndex : undefined,
    category: mapCategoryFromSupabase(row.category),
    difficulty,
    xp: xpByDifficulty[difficulty],
    explanation: row.explanation ?? "",
    timeLimit:
      type === "timed_challenge"
        ? defaultTimeLimitByDifficulty[difficulty]
        : undefined,
  };

  return mapped;
}

function shuffleArray<T>(items: T[]): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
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

// Retrieves a single question by its ID from Supabase.
export const getQuestionById = api<
  GetQuestionByIdRequest,
  { question: Question | null }
>(
  { expose: false, method: "POST", path: "/trivia/internal/question" },
  async ({ id }) => {
    try {
      console.log("Getting question by ID from Supabase:", id);

      const { data, error } = await supabaseAdmin
        .from("questions")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (error) {
        console.error("Supabase error fetching question by ID:", error);
        return { question: null };
      }

      const supabaseRow = data as SupabaseQuestionRow | null;

      if (!supabaseRow) {
        console.log("Question not found in Supabase:", id);
        return { question: null };
      }

      const question = mapSupabaseQuestion(supabaseRow);
      console.log("Question retrieved from Supabase:", question.id);
      return { question };
    } catch (error) {
      console.error("Error fetching question by ID from Supabase:", error);
      return { question: null };
    }
  },
);

// Retrieves trivia questions from Supabase based on filters.
export const getQuestions = api<GetQuestionsRequest, GetQuestionsResponse>(
  { expose: true, method: "POST", path: "/trivia/questions" },
  async (req) => {
    try {
      console.log("Getting questions from Supabase with filters:", req);

      const limit = req.limit ?? 10;
      const supabaseLimit = limit * 3; // Fetch extra questions to allow randomization

      let query = supabaseAdmin
        .from("questions")
        .select("*");

      if (req.type) {
        query = query.eq("game_type", req.type);
      }

      if (req.difficulty) {
        const supabaseDifficulty = difficultyToSupabase[req.difficulty];
        query = query.eq("difficulty", supabaseDifficulty);
      }

      if (req.category) {
        query = query.eq("category", mapCategoryToSupabase(req.category));
      }

      const { data, error } = await query.limit(supabaseLimit);

      if (error) {
        console.error("Supabase error fetching questions:", error);
        return { questions: [] };
      }

      const mappedQuestions = ((data ?? []) as SupabaseQuestionRow[]).map(
        mapSupabaseQuestion,
      );
      const randomized = shuffleArray(mappedQuestions).slice(0, limit);

      console.log(
        "Returning Supabase questions:",
        randomized.map((q) => q.id),
      );

      return { questions: randomized };
    } catch (error) {
      console.error("Error fetching questions from Supabase:", error);
      return { questions: [] };
    }
  },
);
