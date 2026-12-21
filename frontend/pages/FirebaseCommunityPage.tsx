import { ConfirmAction } from "@/components/ui/confirm-action";
import { useEffect, useRef, useState } from "react";
import { httpsCallable } from "firebase/functions";
import { functions } from "../lib/firebase";

type Post = { id: string; name: string; title: string; body: string; mine: boolean };
type Report = { kind?: "message"; postId: string; name: string; title: string; body: string; reasons: string[]; count: number };
type BlockedMember = { id: string; name: string };
type Cursor = { id: string; createdAt: number };
type Feed = { rows: Post[]; cursor: Cursor | null; moderator: boolean; locked: boolean };
const requestFriend = httpsCallable<{ action: "request"; postId: string }, {
  status: "pending" | "accepted"; incoming: boolean;
}>(functions, "communitySocial");
const call = httpsCallable<Record<string, unknown>, unknown>(functions, "community");
const button = "rounded-lg bg-slate-700 px-3 py-2 hover:bg-slate-600 disabled:opacity-50";
const field = "bibleline-composer w-full rounded-lg border border-slate-700 bg-slate-900 p-3";
const reasons = ["Harassment", "Spam or contact details", "Underage concern", "Other"];

export function FirebaseCommunityPage() {
  const [thread, setThread] = useState<Post | null>(null);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [queue, setQueue] = useState<{ reports: Report[]; paused: boolean } | null>(null);
  const [blocked, setBlocked] = useState<BlockedMember[] | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [reportId, setReportId] = useState("");
  const [reason, setReason] = useState(reasons[0]);
  const requestId = useRef("");
  const inFlight = useRef(false);

  async function fetchFeed(cursor?: Cursor) {
    const { data } = await call({ action: "feed", threadId: thread?.id ?? "", ...(cursor && { cursor }) });
    const next = data as Feed;
    setFeed((previous) => cursor && previous ? { ...next, rows: [...previous.rows, ...next.rows] } : next);
  }

  async function fetchBlocked() {
    const { data } = await call({ action: "blockedMembers" });
    setBlocked((data as { members: BlockedMember[] }).members);
  }

  async function fetchQueue() {
    const { data } = await call({ action: "queue" });
    setQueue(data as { reports: Report[]; paused: boolean });
  }

  async function run(work: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try { await work(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Community request failed."); }
    finally { inFlight.current = false; setBusy(false); }
  }

  useEffect(() => { void run(() => fetchFeed()); }, [thread]);

  function openThread(next: Post | null) {
    setFeed(null);
    setThread(next);
    setBody("");
    setReportId("");
    requestId.current = "";
  }

  async function publish() {
    requestId.current ||= crypto.randomUUID();
    await call({ action: "post", title, body, threadId: thread?.id ?? "", requestId: requestId.current });
    requestId.current = "";
    setTitle("");
    setBody("");
    await fetchFeed();
  }

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-3xl font-bold text-sky-400">Community</h1>
      {error && <p role="alert" className="text-amber-200">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {busy && <p role="status" className="text-slate-400">Working…</p>}
      {thread && <button className={button} disabled={busy} onClick={() => openThread(null)}>Back to discussions</button>}
      {feed && <>
        {!thread && (
          <div className="space-y-2">
            <button type="button" className={button} disabled={busy} aria-expanded={blocked !== null}
              onClick={() => blocked === null ? void run(fetchBlocked) : setBlocked(null)}>
              Blocked members
            </button>
            {blocked?.length === 0 && <p className="text-sm text-slate-400">You haven’t blocked anyone.</p>}
            {blocked && blocked.length > 0 && (
              <ul className="space-y-2">
                {blocked.map((member) => (
                  <li key={member.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-800 p-3">
                    <span>{member.name}</span>
                    <button type="button" className={button} disabled={busy}
                      aria-label={`Unblock ${member.name}`}
                      onClick={() => void run(async () => {
                        await call({ action: "unblock", memberId: member.id });
                        await fetchBlocked();
                        await fetchFeed();
                        setNotice(`${member.name} unblocked.`);
                      })}>Unblock</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {thread && <article className="space-y-2 rounded-lg bg-slate-800 p-4">
          <h2 className="break-words text-xl font-semibold">{thread.title}</h2>
          <p className="text-sm text-slate-300">{thread.name}</p>
          <p className="whitespace-pre-wrap break-words">{thread.body}</p>
        </article>}
        {feed.locked ? <p>This thread is closed.</p> : <form className="bibleline-glass space-y-3 rounded-xl p-3" onSubmit={(event) => {
          event.preventDefault();
          void run(publish);
        }}>
          {!thread && <input aria-label="Discussion title" placeholder="Discussion title" value={title} maxLength={100} required className={field}
            onChange={(event) => { requestId.current = ""; setTitle(event.target.value); }} />}
          <textarea aria-label={thread ? "Reply" : "Discussion text"} placeholder={thread ? "Write a reply" : "What would you like to discuss?"} value={body}
            maxLength={1500} required className={field}
            onChange={(event) => { requestId.current = ""; setBody(event.target.value); }} />
          <button className={`${button} bibleline-primary`} disabled={busy}>{thread ? "Post reply" : "Start discussion"}</button>
        </form>}
        {feed.rows.length === 0 && <p className="text-slate-400">{thread ? "No visible replies." : "No visible discussions."}</p>}
        {feed.rows.map((post) => <article key={post.id} className="space-y-2 rounded-lg bg-slate-800 p-4">
          {!thread && <button className="cursor-pointer break-words text-left font-semibold text-sky-300 underline decoration-sky-400/50 underline-offset-4 hover:text-sky-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 disabled:cursor-wait" disabled={busy} onClick={() => openThread(post)}>{post.title}</button>}
          <p className="break-words text-sm text-slate-300">{post.name}</p>
          <p className="whitespace-pre-wrap break-words">{post.body}</p>
          {!thread && (
            <button
              type="button"
              className="min-h-11 cursor-pointer rounded-lg border border-sky-500/50 bg-sky-950 px-3 py-2 text-sm font-semibold text-sky-100 hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:cursor-wait disabled:opacity-50"
              disabled={busy}
              aria-label={`View discussion and reply to ${post.title}`}
              onClick={() => openThread(post)}
            >
              View discussion &amp; reply <span aria-hidden="true">→</span>
            </button>
          )}
          {!post.mine && <div className="flex flex-wrap gap-2">
            <button className={button} disabled={busy} onClick={() => void run(async () => {
              const { data } = await requestFriend({ action: "request", postId: post.id });
              setNotice(data.status === "accepted" ? "You’re already friends." :
                data.incoming ? "This member has already sent you a request. Open Friends to respond." : "Friend request sent.");
            })}>Add friend</button>
            <button className={button} disabled={busy} onClick={() => setReportId(post.id)}>Report</button>
            <ConfirmAction action="Block member" description="Block this member and hide their posts?"
              onConfirm={() => void run(async () => {
                await call({ action: "block", postId: post.id });
                if (blocked !== null) await fetchBlocked();
                await fetchFeed();
              })}>
              <button type="button" className={button} disabled={busy}>Block member</button>
            </ConfirmAction>
            {reportId === post.id && <>
              <select aria-label="Report reason" value={reason} className={button} onChange={(event) => setReason(event.target.value)}>
                {reasons.map((value) => <option key={value}>{value}</option>)}
              </select>
              <button className={button} disabled={busy} onClick={() => void run(async () => {
                await call({ action: "report", postId: post.id, reason });
                setReportId("");
                setNotice("Report sent for review.");
              })}>Send report</button>
            </>}
          </div>}
        </article>)}
        {feed.cursor && <button className={button} disabled={busy} onClick={() => void run(() => fetchFeed(feed.cursor ?? undefined))}>Load more</button>}
        {feed.moderator && <div className="space-y-3 border-t border-slate-700 pt-4">
          <button className={button} disabled={busy} onClick={() => void run(fetchQueue)}>Review reports</button>
          {queue && <>
            <button className={button} disabled={busy} onClick={() => void run(async () => {
              await call({ action: "pause", paused: !queue.paused });
              await fetchQueue();
            })}>{queue.paused ? "Resume posting" : "Pause posting"}</button>
            {queue.reports.length === 0 && <p>No open reports.</p>}
            {queue.reports.map((report) => <article key={report.postId} className="space-y-2 rounded-lg bg-slate-800 p-4">
              <p>{report.name} · {report.count} · {report.reasons.join(", ")}</p>
              {report.title && <h3>{report.title}</h3>}
              <p className="whitespace-pre-wrap break-words">{report.body}</p>
              <div className="flex flex-wrap gap-2">
                {(["dismiss", "hide", "lock", "suspend"] as const).filter((decision) => report.kind !== "message" || decision !== "lock").map((decision) =>
                  <button key={decision} className={button} disabled={busy} onClick={() => void run(async () => {
                    await call({ action: "moderate", postId: report.postId, decision });
                    await fetchQueue();
                    await fetchFeed();
                  })}>{({ dismiss: "Dismiss report", hide: "Hide content", lock: "Lock thread", suspend: "Suspend member" })[decision]}</button>)}
              </div>
            </article>)}
          </>}
        </div>}
      </>}
    </section>
  );
}
