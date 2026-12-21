import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  collection,
  getDocsFromServer,
  limit,
  orderBy,
  query,
} from "firebase/firestore";
import type { Timestamp } from "firebase/firestore";

import { useFirebaseAuth } from "../contexts/FirebaseAuthContext";
import { db } from "../lib/firebase";
import { PersonalStudyLists, type StudySelection } from "./PersonalStudyLists";
import { StudyMissedQuestions } from "./StudyMissedQuestions";

export interface ReviewedAnswer {
  questionId: string;
  question: string;
  submittedAnswer: string;
  options?: string[];
  correctAnswer: string;
  correct: boolean;
  timedOut: boolean;
  verseReference: string;
  explanation: string;
}

interface CompletedGame {
  id: string;
  score: number;
  totalQuestions: number;
  earnedXP: number;
  completedAt?: Timestamp;
  review?: ReviewedAnswer[];
}

export function FirebaseGameHistoryPage() {
  const { user } = useFirebaseAuth();
  const uid = user?.uid;
  const [saveTarget, setSaveTarget] = useState<{ uid: string; selection: StudySelection } | null>(null);
  const [study, setStudy] = useState<{ uid: string; game: CompletedGame } | null>(null);
  const [history, setHistory] = useState<{
    uid: string;
    games: CompletedGame[];
    error?: string;
  } | null>(null);

  useEffect(() => {
    if (!uid) return;

    let cancelled = false;
    const recentGames = query(
      collection(db, "users", uid, "games"),
      orderBy("completedAt", "desc"),
      limit(20)
    );

    getDocsFromServer(recentGames)
      .then((snapshot) => {
        if (cancelled) return;

        const games = snapshot.docs.map((document) => {
          const data = document.data() as Omit<CompletedGame, "id">;
          return { ...data, id: document.id };
        });

        setHistory({ uid, games });
      })
      .catch(() => {
        if (!cancelled) {
          setHistory({
            uid,
            games: [],
            error: "Could not load your game history. Refresh the page to try again.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [uid]);

  if (!uid || history?.uid !== uid) {
    return <p role="status">Loading game history…</p>;
  }

  if (study?.uid === uid && study.game.review) {
    return (
      <StudyMissedQuestions gameId={study.game.id} review={study.game.review}
        onClose={() => setStudy(null)} />
    );
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6 py-8">
      <h1 className="text-3xl font-bold text-sky-400">Game History</h1>
      <PersonalStudyLists key={uid} selection={saveTarget?.uid === uid ? saveTarget.selection : null}
        onClose={() => setSaveTarget(null)} />

      {history.error ? (
        <p role="alert" className="text-red-400">{history.error}</p>
      ) : history.games.length === 0 ? (
        <p className="text-slate-300">You haven’t completed a game yet.</p>
      ) : (
        <ul className="space-y-3">
          {history.games.map((game) => (
            <li key={game.id} className="rounded-lg bg-slate-800 p-4">
              <p className="font-semibold">
                {game.score} / {game.totalQuestions} correct · +{game.earnedXP} XP
              </p>
              <p className="text-sm text-slate-400">
                {game.completedAt?.toDate().toLocaleString() || "Date unavailable"}
              </p>
              {game.review?.length === game.totalQuestions ? (
                <>
                  {game.review.some((answer) => !answer.correct) && (
                    <button type="button" className="mt-3 rounded-md bg-sky-600 px-3 py-2 font-medium text-white hover:bg-sky-500"
                      onClick={() => setStudy({ uid, game })}>
                      Study Missed Questions
                    </button>
                  )}
                  <details className="mt-3">
                    <summary className="cursor-pointer font-medium text-sky-300">
                      Review round
                    </summary>
                    <ol className="mt-3 space-y-3">
                      {game.review.map((answer, index) => (
                        <li key={index} className="space-y-2 rounded-lg bg-slate-900/70 p-4">
                          <p className="font-semibold break-words">{index + 1}. {answer.question}</p>
                          <p className={answer.correct ? "text-emerald-300" : "text-amber-300"}>
                            {answer.timedOut ? "Time ran out" : answer.correct ? "Correct" : "Incorrect"}
                          </p>
                          {!answer.correct && (
                            <p className="break-words">
                              Your answer: {answer.submittedAnswer || "No answer submitted"}
                            </p>
                          )}
                          <p className="break-words">Correct answer: {answer.correctAnswer}</p>
                          {answer.verseReference && <p className="text-sky-300">{answer.verseReference}</p>}
                          {answer.explanation && <p className="text-slate-300">{answer.explanation}</p>}
                          {answer.questionId && (
                            <button type="button" className="bibleline-control rounded-lg border px-3 py-2 text-sm text-sky-200"
                              onClick={() => setSaveTarget({ uid, selection: { gameId: game.id, questionIndex: index, question: answer.question } })}>
                              Save to Study List
                            </button>
                          )}
                        </li>
                      ))}
                    </ol>
                  </details>
                </>
              ) : (
                <p className="mt-2 text-sm text-slate-400">Question details are unavailable for this round.</p>
              )}
            </li>
          ))}
        </ul>
      )}

      <Link to="/game" className="text-sky-400 hover:underline">
        Play a Game
      </Link>
    </section>
  );
}