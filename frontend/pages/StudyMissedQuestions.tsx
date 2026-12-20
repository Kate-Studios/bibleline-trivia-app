import { useRef, useState } from "react";
import { httpsCallable } from "firebase/functions";
import { functions } from "../lib/firebase";
import type { ReviewedAnswer } from "./FirebaseGameHistoryPage";

type StudyResult = { correct: boolean; newlyMastered: boolean };
const submitStudyAnswer = httpsCallable<{
  gameId: string;
  questionIndex: number;
  answer: string;
}, StudyResult>(functions, "submitStudyAnswer");

export function StudyMissedQuestions({ gameId, review, onClose }: {
  gameId: string;
  review: ReviewedAnswer[];
  onClose: () => void;
}) {
  const missed = review.map((question, index) => ({ question, index }))
    .filter(({ question }) => !question.correct);
  const [position, setPosition] = useState(0);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<StudyResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [newlyMastered, setNewlyMastered] = useState(0);
  const pending = useRef(false);
  const item = missed[position];

  async function checkAnswer() {
    if (!item || pending.current || result || !answer.trim()) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const { data } = await submitStudyAnswer({
        gameId, questionIndex: item.index, answer,
      });
      setResult(data);
      if (data.newlyMastered) setNewlyMastered((count) => count + 1);
    } catch {
      setError("Could not check your answer. Please try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function advance() {
    setPosition((current) => current + 1);
    setAnswer("");
    setResult(null);
    setError("");
  }

  return (
    <section className="mx-auto max-w-2xl space-y-5 py-8">
      <h1 className="text-3xl font-bold text-sky-400">Study Missed Questions</h1>
      {item ? (
        <>
          <p className="text-slate-300">Question {position + 1} of {missed.length}</p>
          <h2 className="text-xl font-semibold">{item.question.question}</h2>
          {!result ? (
            <form className="space-y-4" onSubmit={(event) => {
              event.preventDefault();
              void checkAnswer();
            }}>
              {item.question.options?.length ? (
                <fieldset disabled={busy} className="space-y-2">
                  <legend className="mb-2 text-sm text-slate-300">Choose an answer</legend>
                  {item.question.options.map((option, index) => (
                    <label key={index} className="flex gap-3 rounded-md bg-slate-800 p-3">
                      <input type="radio" name="study-answer" checked={answer === option}
                        onChange={() => setAnswer(option)} />
                      <span>{option}</span>
                    </label>
                  ))}
                </fieldset>
              ) : (
                <label className="block">
                  <span className="block text-slate-300">Your answer</span>
                  <input value={answer} onChange={(event) => setAnswer(event.target.value)}
                    maxLength={300} disabled={busy}
                    className="mt-2 w-full rounded-md border border-slate-600 bg-slate-800 p-2" />
                </label>
              )}
              <button type="submit" disabled={busy || !answer.trim()}
                className="rounded-md bg-sky-600 px-4 py-2 font-medium text-white disabled:opacity-50">
                {busy ? "Checking…" : "Check Answer"}
              </button>
              {error && <p role="alert" className="text-red-300">{error}</p>}
            </form>
          ) : (
            <div className="space-y-3 rounded-lg bg-slate-800 p-4">
              <p role="status" className={result.correct ? "text-emerald-300" : "text-amber-300"}>
                {result.correct ? "Correct!" : "Incorrect"}
              </p>
              {!result.correct && <p className="break-words">Correct answer: {item.question.correctAnswer}</p>}
              {item.question.verseReference && <p className="text-sky-300">{item.question.verseReference}</p>}
              {item.question.explanation && <p>{item.question.explanation}</p>}
              <button type="button" onClick={advance} className="rounded-md bg-sky-600 px-4 py-2 font-medium text-white">
                {position + 1 === missed.length ? "Finish Study" : "Next Question"}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-2">
          <h2 className="text-xl font-semibold">Study complete</h2>
          <p>New questions counted toward study progress: {newlyMastered}</p>
        </div>
      )}
      <button type="button" onClick={onClose} disabled={busy} className="text-sky-300 underline disabled:opacity-50">
        Back to Game History
      </button>
    </section>
  );
}
