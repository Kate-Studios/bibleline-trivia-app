import {
  collection,
  getDocsFromServer,
} from "firebase/firestore";

import { db } from "./firebase";

export interface Question {
  id: string;
  question: string;
  options: string[];
  correct_answer: string;
  difficulty: "easy" | "medium" | "hard";
  category: string;
  verse_reference: string;
  explanation: string;
  game_type:
    | "multiple_choice"
    | "true_false"
    | "fill_blank"
    | "timed_challenge";
}

export interface GameOptions {
  gameType: string;
  difficulty: string;
  questionCount: number;
  category?: string;
}

export async function loadQuestions(
  options: GameOptions
): Promise<Question[]> {
  const snapshot = await getDocsFromServer(
    collection(db, "questions")
  );

  const questions: Question[] = snapshot.docs.map((document) => {
    const data = document.data();

    return {
      id: document.id,
      question: data.question,
      options: data.options,
      correct_answer: data.correctAnswer,
      difficulty: data.difficulty,
      category: data.category,
      verse_reference: data.verseReference,
      explanation: data.explanation,
      game_type: data.gameType,
    };
  });

  const filtered = questions.filter((question) => {
    return (
      (options.gameType === "all" ||
        question.game_type === options.gameType) &&
      (options.difficulty === "all" ||
        question.difficulty === options.difficulty) &&
      (!options.category ||
        options.category === "all" ||
        question.category === options.category)
    );
  });

  for (let i = filtered.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [filtered[i], filtered[j]] =
      [filtered[j], filtered[i]];
  }

  return filtered.slice(0, options.questionCount);
}