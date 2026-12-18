import React, { useState } from "react";
import { httpsCallable } from "firebase/functions";
import { functions } from "../lib/firebase";

type Row = {
  row: number;
  question: string;
  status: "ready" | "review" | "duplicate" | "invalid";
  detail: string;
  moreMatches?: boolean;
};
type Preview = { review: Row[]; reviewId: string };
type Request = { csv: string } & (
  { action: "preview" } |
  { action: "import"; reviewId: string; selected: number[] }
);
const send = httpsCallable<Request, Preview | { imported: number }>(functions, "importQuestions");
const labels = {
  ready: "Ready",
  review: "Possible duplicate",
  duplicate: "Exact duplicate",
  invalid: "Needs correction",
};

export function FirebaseQuestionImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [csv, setCsv] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function previewFile() {
    if (!file) return;
    setBusy(true);
    setMessage("");
    setPreview(null);
    try {
      if (file.size > 300000) throw new Error("Choose a CSV smaller than 300 KB.");
      const contents = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      const { data } = await send({ action: "preview", csv: contents });
      if ("review" in data) {
        setCsv(contents);
        setPreview(data);
        setSelected(data.review.filter((row) => row.status === "ready").map((row) => row.row));
      }
    } catch (error) {
      setMessage(error instanceof TypeError ? "Save the file as CSV UTF-8 and try again." :
        error instanceof Error ? error.message : "Could not preview the file.");
    } finally {
      setBusy(false);
    }
  }

  async function importSelected() {
    if (!preview || !selected.length) return;
    setBusy(true);
    setMessage("");
    try {
      const { data } = await send({ action: "import", csv, selected, reviewId: preview.reviewId });
      if ("imported" in data) {
        setMessage(`Added ${data.imported} question(s).`);
        setPreview(null);
        setSelected([]);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not import the questions.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-3xl font-bold text-sky-400">Import questions</h1>
      <p className="text-slate-300">Upload up to 100 questions from the question review spreadsheet, saved as CSV UTF-8.</p>
      <label className="block">
        <span className="block font-medium">Question CSV</span>
        <input type="file" accept=".csv,text/csv" disabled={busy} onChange={(event) => {
          setFile(event.target.files?.[0] ?? null);
          setPreview(null);
          setSelected([]);
          setMessage("");
        }} />
      </label>
      <button type="button" disabled={!file || busy} onClick={previewFile}
        className="rounded bg-sky-600 px-4 py-2 font-medium disabled:opacity-50">
        Preview CSV
      </button>
      {busy && <p role="status">Working…</p>}
      {message && <p role="status">{message}</p>}
      {preview && (
        <div className="space-y-4">
          <p>Review possible duplicates before selecting them.</p>
          <ul className="space-y-2">
            {preview.review.map((row) => (
              <li key={row.row} className="rounded border border-slate-700 bg-slate-800 p-3">
                <label className="flex items-start gap-3">
                  <input type="checkbox"
                    disabled={busy || row.status === "duplicate" || row.status === "invalid"}
                    checked={selected.includes(row.row)}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setSelected((current) => checked ? [...current, row.row] :
                        current.filter((number) => number !== row.row));
                    }}
                  />
                  <span>
                    <span className="block font-medium">{row.question || "Question is blank"}</span>
                    <span className="block text-sm text-slate-300">Question {row.row} · {labels[row.status]}</span>
                    {row.detail && <span className="block text-sm text-slate-300">{row.detail}</span>}
                    {row.moreMatches && <span className="block text-sm">More matches exist in the question bank.</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <button type="button" disabled={busy || !selected.length} onClick={importSelected}
            className="rounded bg-sky-600 px-4 py-2 font-medium disabled:opacity-50">
            Import selected ({selected.length})
          </button>
        </div>
      )}
    </section>
  );
}
