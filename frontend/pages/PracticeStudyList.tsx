import { useEffect, useRef, useState } from "react";
import { httpsCallable } from "firebase/functions";
import { Button } from "@/components/ui/button";
import { functions } from "../lib/firebase";

type Question = { question: string; options: string[] };
type Feedback = { correct: boolean; correctAnswer: string; verseReference: string; explanation: string };
const start = httpsCallable<{ action: "startPractice"; listId: string }, { questions: Question[] }>(functions, "studyLists");
const check = httpsCallable<{
  action: "checkPractice"; listId: string; questionIndex: number; answer: string;
}, Feedback>(functions, "studyLists");

export function PracticeStudyList({ list, onClose }: {
  list: { id: string; name: string };
  onClose: () => void;
}) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [position, setPosition] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [score, setScore] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const item = questions[position];
  const finished = questions.length > 0 && position === questions.length;

  useEffect(() => {
    let active = true;
    start({ action: "startPractice", listId: list.id }).then(({ data }) => {
      if (active) setQuestions(data.questions);
    }, (failure: unknown) => {
      if (active) setError(failure instanceof Error ? failure.message : "Could not start practice.");
    });
    return () => { active = false; };
  }, [list.id]);

  async function submit() {
    if (!item || feedback || !answer.trim() || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const { data } = await check({ action: "checkPractice", listId: list.id, questionIndex: position, answer });
      setFeedback(data);
      if (data.correct) setScore((previous) => previous + 1);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not check your answer.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <section aria-label="List practice" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="break-words text-lg font-semibold">{list.name}</h3>
        <Button type="button" variant="outline" className="bibleline-control text-sky-200" onClick={onClose}>Back to lists</Button>
      </div>
      {error && <p role="alert" className="text-amber-200">{error}</p>}
      {!questions.length && !error && <p role="status">Loading practice…</p>}
      {finished && <p role="status" className="font-semibold text-sky-200">Practice complete · {score} / {questions.length} correct</p>}
      {item && (
        <>
          <p className="text-sm text-slate-300">Question {position + 1} of {questions.length}</p>
          <p className="break-words font-semibold">{item.question}</p>
          {feedback ? (
            <div className="bibleline-glass space-y-2 rounded-xl p-4">
              <p role="status" className={feedback.correct ? "font-medium text-emerald-300" : "font-medium text-amber-300"}>
                {feedback.correct ? "Correct" : "Incorrect"}
              </p>
              <p className="break-words">Correct answer: {feedback.correctAnswer}</p>
              {feedback.verseReference && <p className="text-sky-300">{feedback.verseReference}</p>}
              {feedback.explanation && <p className="break-words text-slate-300">{feedback.explanation}</p>}
              <Button type="button" className="bg-sky-600 text-white hover:bg-sky-500" onClick={() => {
                setPosition(position + 1);
                setAnswer("");
                setFeedback(null);
              }}>{position + 1 === questions.length ? "Finish practice" : "Next question"}</Button>
            </div>
          ) : (
            <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
              {item.options.length ? (
                <fieldset className="space-y-2" disabled={busy}>
                  <legend className="mb-2 text-sm text-slate-300">Choose an answer</legend>
                  {item.options.map((option, index) => (
                    <label key={index} className="bibleline-control flex gap-3 rounded-lg border p-3">
                      <input type="radio" name="list-practice-answer" checked={answer === option} onChange={() => setAnswer(option)} />
                      <span className="break-words">{option}</span>
                    </label>
                  ))}
                </fieldset>
              ) : (
                <label className="block space-y-1">
                  <span className="text-sm text-slate-300">Your answer</span>
                  <input className="bibleline-control block w-full rounded-lg border p-2" value={answer}
                    onChange={(event) => setAnswer(event.target.value)} maxLength={2000} required disabled={busy} />
                </label>
              )}
              <Button type="submit" className="bg-sky-600 text-white hover:bg-sky-500" disabled={busy || !answer.trim()}>
                {busy ? "Checking…" : "Check answer"}
              </Button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
