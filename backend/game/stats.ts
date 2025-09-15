import { api } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";
import type { QuestionDifficulty, QuestionCategory, QuestionType } from "../shared/questionTypes";

const db = SQLDatabase.named("game");

export interface UserGameStats {
  totalQuestionsAnswered: number;
  totalCorrectAnswers: number;
  correctAnswersByDifficulty: Record<QuestionDifficulty, number>;
  questionsCompletedByType: Record<QuestionType, number>;
  questionsCompletedByCategory: Record<QuestionCategory, number>;
  timedChallengesCompleted: number;
  totalGamesPlayed: number;
}

// internal endpoint for badges service
export const getStatsForUser = api<{ userId: string }, UserGameStats>(
  { expose: false, method: "POST", path: "/game/internal/stats" },
  async ({ userId }) => {
    const answersResult = await db.query`
      SELECT is_correct, difficulty, category, type 
      FROM game_answers 
      WHERE session_id IN (SELECT id FROM game_sessions WHERE user_id = ${userId})
    `;

    const stats: UserGameStats = {
      totalQuestionsAnswered: 0,
      totalCorrectAnswers: 0,
      correctAnswersByDifficulty: { beginner: 0, intermediate: 0, advanced: 0 },
      questionsCompletedByType: { multiple_choice: 0, true_false: 0, fill_blank: 0, timed_challenge: 0 },
      questionsCompletedByCategory: { people: 0, miracles: 0, salvation: 0, history: 0, prophecy: 0, wisdom: 0 },
      timedChallengesCompleted: 0,
      totalGamesPlayed: 0,
    };

    const answers = [];
    for await (const answer of answersResult) {
      answers.push(answer);
    }

    stats.totalQuestionsAnswered = answers.length;

    for (const answer of answers) {
      if (answer.type && stats.questionsCompletedByType[answer.type as QuestionType] !== undefined) {
        stats.questionsCompletedByType[answer.type as QuestionType]++;
      }
      if (answer.category && stats.questionsCompletedByCategory[answer.category as QuestionCategory] !== undefined) {
        stats.questionsCompletedByCategory[answer.category as QuestionCategory]++;
      }

      if (answer.is_correct) {
        stats.totalCorrectAnswers++;
        if (answer.difficulty && stats.correctAnswersByDifficulty[answer.difficulty as QuestionDifficulty] !== undefined) {
          stats.correctAnswersByDifficulty[answer.difficulty as QuestionDifficulty]++;
        }
      }
      if (answer.type === 'timed_challenge') {
        stats.timedChallengesCompleted++;
      }
    }

    const games = await db.queryRow<{ count: string }>`
      SELECT COUNT(*) as count FROM game_sessions WHERE user_id = ${userId} AND is_complete = true
    `;
    stats.totalGamesPlayed = games ? parseInt(games.count) : 0;

    return stats;
  }
);
