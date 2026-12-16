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

interface CompletedGame {
  id: string;
  score: number;
  totalQuestions: number;
  earnedXP: number;
  completedAt?: Timestamp;
}

export function FirebaseGameHistoryPage() {
  const { user } = useFirebaseAuth();
  const uid = user?.uid;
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

  return (
    <section className="mx-auto max-w-2xl space-y-6 py-8">
      <h1 className="text-3xl font-bold text-sky-400">Game History</h1>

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