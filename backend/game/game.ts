import { api, APIError } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";
import { getAuthData } from "encore.dev/auth";
import { auth, trivia } from "~encore/clients";
import type { Question, QuestionType, QuestionDifficulty } from "../shared/questionTypes";
import { getStatsForUser } from "./stats.js";

const db = new SQLDatabase("game", {
  migrations: "./migrations",
});

export interface GameSession {
  id: string;
  userId: string;
  questionIds: string[];
  currentQuestionIndex: number;
  score: number;
  totalXP: number;
  isComplete: boolean;
  startedAt: Date;
  completedAt?: Date;
}

export interface GameAnswer {
  sessionId: string;
  questionId: string;
  userAnswer: string;
  isCorrect: boolean;
  xpEarned: number;
  answeredAt: Date;
}

export interface StartGameRequest {
  gameType?: QuestionType;
  difficulty?: QuestionDifficulty;
  questionCount: number;
}

export interface StartGameResponse {
  sessionId: string;
  questions: Question[];
}

export interface SubmitAnswerRequest {
  sessionId: string;
  questionId: string;
  answer: string;
}

export interface SubmitAnswerResponse {
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  xpEarned: number;
  newTotalXP: number;
  isGameComplete: boolean;
  finalScore?: number;
}

export interface GetGameStatsResponse {
  totalGamesPlayed: number;
  totalCorrectAnswers: number;
  averageScore: number;
  favoriteCategory: string;
  currentStreak: number;
}

// Starts a new game session.
export const startGame = api<StartGameRequest, StartGameResponse>(
  { expose: true, method: "POST", path: "/game/start", auth: true },
  async (req) => {
    const userInfo = getAuthData()!;

    // Handle user streak
    await auth.updateStreakAndLastPlayed();

    // Get questions from trivia service
    const questionsResponse = await trivia.getQuestions({
      type: req.gameType,
      difficulty: req.difficulty,
      limit: req.questionCount
    });

    if (questionsResponse.questions.length === 0) {
      throw APIError.notFound("No questions available for the selected criteria");
    }

    const sessionId = crypto.randomUUID();
    const questionIds = questionsResponse.questions.map(q => q.id);

    // Create game session
    await db.exec`
      INSERT INTO game_sessions (id, user_id, question_ids, current_question_index, score, total_xp, is_complete, started_at)
      VALUES (${sessionId}, ${userInfo.userID}, ${JSON.stringify(questionIds)}, 0, 0, 0, false, NOW())
    `;

    return {
      sessionId,
      questions: questionsResponse.questions
    };
  }
);

// Submits an answer for a question.
export const submitAnswer = api<SubmitAnswerRequest, SubmitAnswerResponse>(
  { expose: true, method: "POST", path: "/game/answer", auth: true },
  async (req) => {
    const userInfo = getAuthData()!;

    // Get current game session
    const session = await db.queryRow<{
      id: string;
      user_id: string;
      question_ids: string;
      current_question_index: number;
      score: number;
      total_xp: number;
      is_complete: boolean;
    }>`
      SELECT * FROM game_sessions 
      WHERE id = ${req.sessionId} AND user_id = ${userInfo.userID} AND is_complete = false
    `;

    if (!session) {
      throw APIError.notFound("Game session not found or already completed");
    }

    // Get the question details
    const { question } = await trivia.getQuestionById({ id: req.questionId });

    if (!question) {
      throw APIError.notFound("Question not found");
    }

    // Check if answer is correct
    const isCorrect = req.answer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim();
    const xpEarned = isCorrect ? question.xp : 0;
    const newScore = session.score + (isCorrect ? 1 : 0);
    const newTotalXP = session.total_xp + xpEarned;
    const newQuestionIndex = session.current_question_index + 1;

    // Parse question IDs
    const questionIds = JSON.parse(session.question_ids);
    const isGameComplete = newQuestionIndex >= questionIds.length;

    // Record the answer
    await db.exec`
      INSERT INTO game_answers (session_id, question_id, user_answer, is_correct, xp_earned, answered_at, difficulty, category, type)
      VALUES (${req.sessionId}, ${req.questionId}, ${req.answer}, ${isCorrect}, ${xpEarned}, NOW(), ${question.difficulty}, ${question.category}, ${question.type})
    `;

    // Update game session
    await db.exec`
      UPDATE game_sessions 
      SET current_question_index = ${newQuestionIndex}, 
          score = ${newScore}, 
          total_xp = ${newTotalXP},
          is_complete = ${isGameComplete},
          completed_at = ${isGameComplete ? new Date() : null}
      WHERE id = ${req.sessionId}
    `;

    // Update user XP if earned
    if (xpEarned > 0) {
      await auth.updateXP({ xpGained: xpEarned });
    }

    return {
      isCorrect,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation,
      xpEarned,
      newTotalXP,
      isGameComplete,
      finalScore: isGameComplete ? newScore : undefined
    };
  }
);

// Retrieves user's game statistics.
export const getGameStats = api<void, GetGameStatsResponse>(
  { expose: true, method: "GET", path: "/game/stats", auth: true },
  async () => {
    const userInfo = getAuthData()!;

    const gameStats = await getStatsForUser({ userId: userInfo.userID });

    const favoriteCategory = Object.entries(gameStats.questionsCompletedByCategory)
      .sort(([, a], [, b]) => b - a)[0]?.[0] || "N/A";

    const profile = await auth.getProfile();

    const averageScore = gameStats.totalQuestionsAnswered > 0 
      ? (gameStats.totalCorrectAnswers / gameStats.totalQuestionsAnswered) * 100 
      : 0;

    return {
      totalGamesPlayed: gameStats.totalGamesPlayed,
      totalCorrectAnswers: gameStats.totalCorrectAnswers,
      averageScore: averageScore,
      favoriteCategory: favoriteCategory,
      currentStreak: profile.streak
    };
  }
);

// Retrieves game history for a user.
export const getGameHistory = api<{ limit?: number }, { games: GameSession[] }>(
  { expose: true, method: "GET", path: "/game/history", auth: true },
  async (req) => {
    const userInfo = getAuthData()!;
    const limit = req.limit || 20;

    const games = await db.queryAll<GameSession>`
      SELECT id, user_id as "userId", question_ids as "questionIds", 
             current_question_index as "currentQuestionIndex", score, total_xp as "totalXP", 
             is_complete as "isComplete", started_at as "startedAt", completed_at as "completedAt"
      FROM game_sessions 
      WHERE user_id = ${userInfo.userID}
      ORDER BY started_at DESC
      LIMIT ${limit}
    `;

    // Parse question IDs from JSON
    const gamesWithParsedIds = games.map(game => ({
      ...game,
      questionIds: JSON.parse(game.questionIds as any)
    }));

    return { games: gamesWithParsedIds };
  }
);
