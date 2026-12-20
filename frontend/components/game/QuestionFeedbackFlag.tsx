import { useRef, useState } from "react";
import { Flag } from "lucide-react";
import { httpsCallable } from "firebase/functions";
import { functions } from "../../lib/firebase";

export const feedbackReasons = {
  answer: "Answer seems wrong",
  verse: "Verse reference",
  wording: "Wording",
  other: "Other",
};

const send = httpsCallable<{
  gameId: string;
  questionIndex: number;
  reason: string;
  note: string;
}, { duplicate: boolean }>(functions, "reportQuestion");

export function QuestionFeedbackFlag({ gameId, questionIndex }: {
  gameId: string;
  questionIndex: number;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  async function submit() {
    if (!reason || pending.current || sent) return;
    pending.current = true;
    setBusy(true);
    setStatus("");
    try {
      const { data } = await send({ gameId, questionIndex, reason, note });
      setSent(true);
      setStatus(data.duplicate ? "You’ve already sent feedback on this question." : "Thanks. Your feedback was sent.");
    } catch {
      setStatus("Could not send feedback. Please try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" aria-label="Question feedback" title="Question feedback"
        aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex h-11 w-11 items-center justify-center rounded-md text-sky-300 hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400">
        <Flag size={16} aria-hidden="true" />
      </button>
      {open && (
        <form className="col-span-2 space-y-3 rounded-lg border border-slate-700 bg-slate-900 p-4"
          onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <p className="font-semibold text-slate-100">Question feedback</p>
          {!sent && (
            <>
              <label className="block">
                <span className="block text-sm">Reason</span>
                <select required value={reason} onChange={(event) => setReason(event.target.value)}
                  disabled={busy} className="w-full rounded border border-slate-600 bg-slate-800 p-2">
                  <option value="">Choose a reason</option>
                  {Object.entries(feedbackReasons).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-sm">Note (optional)</span>
                <textarea maxLength={500} rows={2} value={note} disabled={busy}
                  onChange={(event) => setNote(event.target.value)}
                  className="w-full rounded border border-slate-600 bg-slate-800 p-2" />
              </label>
              <button type="submit" disabled={!reason || busy}
                className="rounded-md bg-sky-600 px-3 py-2 font-medium text-white disabled:opacity-50">
                {busy ? "Sending…" : "Send feedback"}
              </button>
            </>
          )}
          {status && <p role="status" className="text-sm text-slate-200">{status}</p>}
        </form>
      )}
    </>
  );
}
