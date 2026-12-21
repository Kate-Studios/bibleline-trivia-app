import { PracticeStudyList } from "./PracticeStudyList";
import { useEffect, useState } from "react";
import { httpsCallable } from "firebase/functions";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { functions } from "../lib/firebase";

export type StudySelection = { gameId: string; questionIndex: number; question: string };
type ListSummary = { id: string; name: string; count: number };
type SavedQuestion = { questionId: string; question: string; correctAnswer: string; verseReference: string; explanation: string };
type Catalog = { premium: boolean; lists: ListSummary[] };

const getLists = httpsCallable<{ action: "list" }, Catalog>(functions, "studyLists");
const getList = httpsCallable<{ action: "view"; listId: string }, { items: SavedQuestion[] }>(functions, "studyLists");
const saveQuestion = httpsCallable<{
  action: "save"; gameId: string; questionIndex: number; listId?: string; name?: string;
}, { name: string; alreadySaved: boolean }>(functions, "studyLists");

export function PersonalStudyLists({ selection, onClose }: {
  selection: StudySelection | null;
  onClose: () => void;
}) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [showLists, setShowLists] = useState(false);
  const [listId, setListId] = useState("");
  const [name, setName] = useState("");
  const [opened, setOpened] = useState<{ id: string; items: SavedQuestion[] } | null>(null);
  const [practice, setPractice] = useState<ListSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const { data } = await getLists({ action: "list" });
    setCatalog(data);
  }

  async function run(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try { await work(); }
    catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not load Study Lists.");
    } finally { setBusy(false); }
  }

  useEffect(() => {
    if (!selection) return;
    setListId("");
    setName("");
    setNotice("");
    void run(load);
  }, [selection]);

  async function save() {
    if (!selection) return;
    const { data } = await saveQuestion({
      action: "save",
      gameId: selection.gameId,
      questionIndex: selection.questionIndex,
      ...(listId ? { listId } : { name }),
    });
    onClose();
    setNotice(data.alreadySaved ? `Already saved to ${data.name}.` : `Saved to ${data.name}.`);
    setOpened(null);
    await load();
  }

  return (
    <>
      <div className="space-y-3">
        <Button type="button" variant="outline" className="bibleline-control text-sky-200"
          aria-expanded={showLists} disabled={busy}
          onClick={() => {
            setShowLists(!showLists);
            if (showLists) setPractice(null);
            if (!showLists) void run(load);
          }}>
          {showLists ? "Hide Study Lists" : "View Study Lists"}
        </Button>
        {notice && <p role="status" className="break-words text-sm text-emerald-300">{notice}</p>}
        {!selection && error && <p role="alert" className="text-sm text-amber-200">{error}</p>}
        {showLists && <section className="bibleline-glass space-y-3 rounded-xl p-4">
          <h2 className="text-lg font-semibold text-slate-50">Personal Study Lists</h2>
          {busy && <p role="status" className="text-sm text-slate-300">Loading…</p>}
          {practice && <PracticeStudyList key={practice.id} list={practice} onClose={() => setPractice(null)} />}
          {!practice && catalog?.lists.length === 0 && <p className="text-slate-300">You have no saved lists yet.</p>}
          {!practice && catalog?.lists.map((list) => (
            <div key={list.id} className="space-y-2">
              <Button type="button" variant="outline" className="bibleline-control h-auto min-h-9 max-w-full whitespace-normal break-all text-left text-sky-200"
                disabled={busy} aria-expanded={opened?.id === list.id}
                onClick={() => {
                  if (opened?.id === list.id) { setOpened(null); return; }
                  void run(async () => {
                    const { data } = await getList({ action: "view", listId: list.id });
                    setOpened({ id: list.id, items: data.items });
                  });
                }}>
                {list.name} · {list.count}
              </Button>
              {catalog.premium && list.count > 0 && (
                <Button type="button" className="ml-2 bg-sky-600 text-white hover:bg-sky-500"
                  disabled={busy} onClick={() => setPractice(list)}>
                  Practice this list
                </Button>
              )}
              {opened?.id === list.id && <ol className="space-y-2">
                {opened.items.map((item) => (
                  <li key={item.questionId} className="space-y-1 rounded-lg bg-slate-900/70 p-3">
                    <p className="break-words font-medium">{item.question}</p>
                    <p className="break-words">Correct answer: {item.correctAnswer}</p>
                    {item.verseReference && <p className="text-sky-300">{item.verseReference}</p>}
                    {item.explanation && <p className="break-words text-slate-300">{item.explanation}</p>}
                  </li>
                ))}
              </ol>}
            </div>
          ))}
        </section>}
      </div>

      <Dialog open={selection !== null} onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
        <DialogContent>
          <DialogTitle>Save to Study List</DialogTitle>
          <DialogDescription className="break-words">{selection?.question}</DialogDescription>
          {error && <p role="alert" className="text-sm text-amber-200">{error}</p>}
          {busy && <p role="status" className="text-sm text-slate-300">Working…</p>}
          {catalog?.premium === false && (
            <p className="text-slate-300">Saving questions requires <Link to="/premium" className="text-sky-300 underline">Premium</Link>.</p>
          )}
          {catalog?.premium && (
            <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void run(save); }}>
              <label className="block space-y-1">
                <span className="text-sm text-slate-300">Study List</span>
                <select className="bibleline-control block w-full rounded-lg border p-2" value={listId}
                  onChange={(event) => setListId(event.target.value)} disabled={busy}>
                  <option value="">Create a new list</option>
                  {catalog.lists.map((list) => <option key={list.id} value={list.id}>{list.name}</option>)}
                </select>
              </label>
              {!listId && (
                <label className="block space-y-1">
                  <span className="text-sm text-slate-300">List name</span>
                  <input className="bibleline-control block w-full rounded-lg border p-2" value={name}
                    onChange={(event) => setName(event.target.value)} maxLength={50} required disabled={busy} />
                </label>
              )}
              <Button type="submit" className="bg-sky-600 text-white hover:bg-sky-500" disabled={busy || (!listId && !name.trim())}>
                Save question
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
