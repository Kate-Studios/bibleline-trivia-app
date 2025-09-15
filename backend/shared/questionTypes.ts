// Shared question types that can be used across backend services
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
