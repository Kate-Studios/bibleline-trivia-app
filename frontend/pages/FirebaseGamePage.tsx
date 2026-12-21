import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

import { GameSetup } from "../components/game/GameSetup";
import { QuestionCard } from "../components/game/QuestionCard";
import { loadQuestions } from "../lib/firebaseQuestions";

import type {
  Question,
  GameOptions,
} from "../lib/firebaseQuestions";

export function FirebaseGamePage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(false);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [feedback, setFeedback] = useState<{
    correct: boolean;
    answer: string;
  } | null>(null);

  const answerLocked = useRef(false);

  async function startGame(options: GameOptions) {
    setLoading(true);
    setError("");
    setNotice("");

    try {
      const loaded = await loadQuestions(options);

      if (loaded.length === 0) {
        setError("No questions match these settings.");
        return;
      }

      if (loaded.length < options.questionCount) {
        setNotice(
          `Found ${loaded.length} matching questions.`
        );
      }

      setQuestions(loaded);
      setIndex(0);
      setScore(0);
      setFeedback(null);
      setFinished(false);
      answerLocked.current = false;
    } catch {
      setError("Unable to load questions. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function submitAnswer(answer: string) {
    const question = questions[index];

    if (!question || answerLocked.current) return;

    answerLocked.current = true;

    const correct =
      answer.trim().toLowerCase() ===
      question.correct_answer.trim().toLowerCase();

    if (correct) {
      setScore(previous => previous + 1);
    }

    setFeedback({ correct, answer });
  }

  function nextQuestion() {
    if (index + 1 >= questions.length) {
      setFinished(true);
      return;
    }

    setIndex(previous => previous + 1);
    setFeedback(null);
    answerLocked.current = false;
  }

  function restart() {
    setQuestions([]);
    setFinished(false);
    setFeedback(null);
    setScore(0);
    setIndex(0);
    setNotice("");
    setError("");
    answerLocked.current = false;
  }

  if (finished) {
    return (
      <div className="bibleline-glass max-w-xl mx-auto text-center space-y-6 rounded-lg py-12">
        <h1 className="text-3xl font-bold text-sky-400">
          Game Complete!
        </h1>

        <p className="text-4xl font-bold">
          {score} / {questions.length}
        </p>

        <p className="text-slate-300">
          {Math.round((score / questions.length) * 100)}% accuracy
        </p>

        <p className="text-slate-400">
          Practice game — XP is not awarded yet.
        </p>

        <Button onClick={restart}>
          Play Again
        </Button>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <>
        {error && (
          <p className="text-red-400 text-center mb-4">
            {error}
          </p>
        )}

        <GameSetup
          onStartGame={startGame}
          isLoading={loading}
        />
      </>
    );
  }

  const question = questions[index];

  return (
    <div className="max-w-3xl mx-auto space-y-6">

      {notice && (
        <p className="text-slate-400">{notice}</p>
      )}

      <div className="flex justify-between text-sm text-slate-400">
        <span>
          Question {index + 1} of {questions.length}
        </span>
        <span>Score: {score}</span>
      </div>

      <Progress
        value={
          ((index + (feedback ? 1 : 0)) /
            questions.length) * 100
        }
      />

      {!feedback ? (
        <QuestionCard
          key={question.id}
          question={question}
          onSubmitAnswer={submitAnswer}
          isSubmitting={false}
        />
      ) : (
        <div className="bg-slate-800 rounded-lg p-6 space-y-4">

          <h2 className="text-xl font-bold">
            {feedback.correct ? "Correct!" : "Incorrect"}
          </h2>

          <p>{question.question}</p>

          <p>
            Your answer: {feedback.answer || "Time expired"}
          </p>

          <p className="text-green-400">
            Correct answer: {question.correct_answer}
          </p>

          <p>{question.explanation}</p>

          <p className="text-sky-400">
            {question.verse_reference}
          </p>

          <Button onClick={nextQuestion}>
            {index + 1 === questions.length
              ? "View Results"
              : "Next Question"}
          </Button>
        </div>
      )}
    </div>
  );
}