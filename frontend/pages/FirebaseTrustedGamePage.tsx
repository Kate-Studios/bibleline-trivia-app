import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { GameSetup } from "../components/game/GameSetup";
import { QuestionCard } from "../components/game/QuestionCard";

import {
  startServerGame,
  submitServerAnswer,
  getNextServerQuestion,
} from "../lib/firebaseGame";

import type {
  GameOptions,
  ServerGame,
  AnswerFeedback,
} from "../lib/firebaseGame";

export function FirebaseTrustedGamePage() {
  const [game, setGame] = useState<ServerGame | null>(null);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [score, setScore] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [finished, setFinished] = useState(false);
  const [pendingAnswer, setPendingAnswer] = useState<string | null>(null);

  const locked = useRef(false);

  async function startGame(options: GameOptions) {
    if (locked.current) return;

    locked.current = true;
    setBusy(true);
    setError("");

    try {
      const result = await startServerGame(options);

      setGame(result);
      setScore(0);
      setFeedback(null);
      setPendingAnswer(null);
      setFinished(false);
    } catch {
      setError("Unable to start game. Check your settings.");
    } finally {
      setBusy(false);
      locked.current = false;
    }
  }

  async function submitAnswer(answer: string) {
    if (!game || locked.current || feedback) return;

    locked.current = true;
    setBusy(true);
    setError("");
    setPendingAnswer(answer);

    try {
      const result = await submitServerAnswer(
        game.gameId,
        game.questionIndex,
        answer
      );

      setScore(result.score);
      setFeedback(result);
      setPendingAnswer(null);
    } catch {
      setError("Answer submission failed. Please retry.");
    } finally {
      setBusy(false);
      locked.current = false;
    }
  }

  async function nextQuestion() {
    if (!game || !feedback || locked.current) return;

    if (feedback.completed) {
      setFinished(true);
      return;
    }

    locked.current = true;
    setBusy(true);
    setError("");

    try {
      const next = await getNextServerQuestion(
        game.gameId,
        game.questionIndex + 1
      );

      setGame({ ...game, ...next });
      setFeedback(null);
    } catch {
      setError("Unable to load the next question.");
    } finally {
      setBusy(false);
      locked.current = false;
    }
  }

  if (finished && feedback) {
    return (
      <div className="max-w-xl mx-auto text-center space-y-6 py-12">
        <h1 className="text-3xl font-bold text-sky-400">
          Game Complete!
        </h1>

        <p className="text-4xl font-bold">
          {feedback.score} / {feedback.totalQuestions}
        </p>

        <p className="text-yellow-400 text-xl">
          +{feedback.earnedXP} XP
        </p>

        <p>Total XP: {feedback.totalXP}</p>
        <p>Level: {feedback.level}</p>
        <p>Streak: {feedback.streak} days</p>

        <p className="text-green-400">
          Game results saved successfully.
        </p>

        <Button
          onClick={() => {
            setGame(null);
            setFeedback(null);
            setFinished(false);
            setPendingAnswer(null);
            setError("");
            setScore(0);
          }}
        >
          Play Again
        </Button>

        <Link to="/results" className="block text-sky-400 hover:underline">
          View Game History
        </Link>
      </div>
    );
  }

  if (!game) {
    return (
      <>
        {error && (
          <p className="text-red-400 text-center mb-4">
            {error}
          </p>
        )}

        <GameSetup onStartGame={startGame} isLoading={busy} />
      </>
    );
  }

  const question = game.question;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex justify-between text-slate-400">
        <span>
          Question {game.questionIndex + 1} of{" "}
          {game.totalQuestions}
        </span>

        <span>Score: {score}</span>
      </div>

      <Progress
        value={
          ((game.questionIndex + (feedback ? 1 : 0)) /
            game.totalQuestions) * 100
        }
      />

      {error && (
        <p className="text-red-400">{error}</p>
      )}

      {!feedback && pendingAnswer === null && (
        <QuestionCard
          key={question.id}
          question={{
            id: question.id,
            question: question.question,
            options: question.options,
            difficulty: question.difficulty,
            category: question.category,
            game_type: question.gameType,
            verse_reference: question.verseReference,
            correct_answer: "",
          }}
          onSubmitAnswer={submitAnswer}
          isSubmitting={busy}
        />
      )}

      {!feedback && pendingAnswer !== null && (
        <Button
          disabled={busy}
          onClick={() => submitAnswer(pendingAnswer)}
        >
          {busy ? "Submitting..." : "Retry Answer"}
        </Button>
      )}

      {feedback && (
        <div className="bg-slate-800 rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-bold">
            {feedback.correct ? "Correct!" : "Incorrect"}
          </h2>

          <p className="text-green-400">
            Correct answer: {feedback.correctAnswer}
          </p>

          <p>{feedback.explanation}</p>

          <p className="text-sky-400">
            {question.verseReference}
          </p>

          <Button disabled={busy} onClick={nextQuestion}>
            {feedback.completed ? "View Results" : "Next Question"}
          </Button>
        </div>
      )}
    </div>
  );
}