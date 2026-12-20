import { httpsCallable } from "firebase/functions";
import { functions } from "./firebase";

export interface GameOptions {
  gameType: string;
  difficulty: string;
  questionCount: number;
  category?: string;
}

export interface ServerQuestion {
  id: string;
  question: string;
  options: string[];
  difficulty: "easy" | "medium" | "hard";
  category: string;
  verseReference: string;
  gameType:
    | "multiple_choice"
    | "true_false"
    | "fill_blank"
    | "timed_challenge";
}

export interface ServerGame {
  gameId: string;
  questionIndex: number;
  totalQuestions: number;
  question: ServerQuestion;
  deadlineMs: number | null;
}

export interface AnswerFeedback {
  questionIndex: number;
  correct: boolean;
  correctAnswer: string;
  explanation: string;
  score: number;
  totalQuestions: number;
  completed: boolean;
  earnedXP?: number;
  totalXP?: number;
  level?: number;
  streak?: number;
  nextLevelXP?: number | null;
  playDays?: number;
}

export async function startServerGame(
  options: GameOptions
): Promise<ServerGame> {
  const call = httpsCallable<GameOptions, ServerGame>(
    functions,
    "startGame"
  );

  const result = await call(options);
  return result.data;
}

export async function submitServerAnswer(
  gameId: string,
  questionIndex: number,
  answer: string
): Promise<AnswerFeedback> {
  const call = httpsCallable<
    {
      gameId: string;
      questionIndex: number;
      answer: string;
      timeZone: string;
    },
    AnswerFeedback
  >(functions, "submitAnswer");

  const result = await call({
    gameId,
    questionIndex,
    answer,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  });

  return result.data;
}

export async function getNextServerQuestion(
  gameId: string,
  questionIndex: number
) {
  const call = httpsCallable<
    { gameId: string; questionIndex: number },
    {
      questionIndex: number;
      question: ServerQuestion;
      deadlineMs: number | null;
    }
  >(functions, "nextQuestion");

  const result = await call({
    gameId,
    questionIndex,
  });

  return result.data;
}