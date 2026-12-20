import { useState } from "react";
import { httpsCallable } from "firebase/functions";
import { functions } from "../lib/firebase";
import { feedbackReasons } from "../components/game/QuestionFeedbackFlag";

type Report = {
  id: string;
  cycle: number;
  question: string;
  correctAnswer: string;
  verseReference: string;
  count: number;
  recent: { reason: keyof typeof feedbackReasons; note: string }[];
};

const list = httpsCallable<{ action: "listFeedback" }, { reports: Report[] }>(functions, "importQuestions");
const resolve = httpsCallable<{
  action: "resolveFeedback"; questionId: string; cycle: number; count: number;
}, { resolved: boolean }>(functions, "importQuestions");

export function FirebaseQuestionFeedbackQueue() {
  const [reports, setReports] = useState<Report[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function refresh() {
    setBusy(true);
    setMessage("");
    try {
      const { data } = await list({ action: "listFeedback" });
      setReports(data.reports);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load feedback.");
    } finally {
      setBusy(false);
    }
  }

  async function markReviewed(report: Report) {
    setBusy(true);
    setMessage("");
    try {
      await resolve({ action: "resolveFeedback", questionId: report.id, cycle: report.cycle, count: report.count });
      setReports((items) => items?.filter((item) => item.id !== report.id) ?? null);
      setMessage("Question marked reviewed.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not mark the question as reviewed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="space-y-3 rounded-lg border border-slate-700 bg-slate-800 p-4">
      <summary className="cursor-pointer font-medium text-sky-300">Question feedback</summary>
      <button type="button" disabled={busy} onClick={refresh}
        className="rounded border border-sky-700 px-3 py-2 text-sky-200 disabled:opacity-50">
        {busy ? "Working…" : reports ? "Refresh feedback" : "Load feedback"}
      </button>
      {message && <p role="status">{message}</p>}
      {reports?.length === 0 && <p>No open question feedback.</p>}
      {reports && reports.length > 0 && (
        <ul className="space-y-3">
          {reports.map((report) => (
            <li key={report.id} className="space-y-2 rounded-lg bg-slate-900 p-4">
              <p className="font-semibold">{report.question}</p>
              <p>Answer: {report.correctAnswer}</p>
              {report.verseReference && <p className="text-sky-300">{report.verseReference}</p>}
              <p className="break-all text-sm text-slate-400">Question ID: {report.id}</p>
              <p className="text-sm text-slate-300">Submissions: {report.count}</p>
              {report.count > report.recent.length && <p className="text-sm">Showing the latest {report.recent.length} submissions.</p>}
              <ul className="space-y-1">
                {report.recent.map(({ reason, note }, index) => (
                  <li key={index} className="break-words text-sm">
                    <span className="font-medium">{feedbackReasons[reason]}</span>
                    {note && <span> — {note}</span>}
                  </li>
                ))}
              </ul>
              <button type="button" disabled={busy} onClick={() => markReviewed(report)}
                className="rounded border border-slate-600 px-3 py-2 text-slate-200 disabled:opacity-50">
                Mark reviewed
              </button>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
