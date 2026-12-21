import { ConfirmAction } from "@/components/ui/confirm-action";
import { useEffect, useRef, useState } from "react";
import { httpsCallable } from "firebase/functions";
import { functions } from "../lib/firebase";

type Connection = {
  id: string;
  name: string;
  status: "pending" | "accepted";
  incoming: boolean;
  ownConsent: boolean;
  otherConsent: boolean;
};
type Message = { id: string; body: string; mine: boolean; createdAt: number };
type MessageCursor = { id: string; createdAt: number };
type Conversation = Connection & { bothPremium: boolean; messages: Message[]; cursor: MessageCursor | null };
type FriendsPage = { connections: Connection[]; cursor: string | null };

const call = httpsCallable<Record<string, unknown>, unknown>(functions, "communitySocial");
const button = "min-h-11 rounded-lg bg-slate-700 px-3 py-2 hover:bg-slate-600 focus-visible:outline-2 focus-visible:outline-sky-400 disabled:opacity-50";
const reasons = ["Harassment", "Spam or contact details", "Underage concern", "Other"];

export function FirebaseFriendsPage() {
  const [page, setPage] = useState<FriendsPage | null>(null);
  const [chat, setChat] = useState<Conversation | null>(null);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reportId, setReportId] = useState("");
  const [reason, setReason] = useState(reasons[0]);
  const requestId = useRef("");
  const inFlight = useRef(false);

  async function list(cursor?: string) {
    const { data } = await call({ action: "list", ...(cursor && { cursor }) });
    const next = data as FriendsPage;
    setPage((previous) => cursor && previous
      ? { ...next, connections: [...previous.connections, ...next.connections] }
      : next);
  }

  async function loadChat(connectionId: string, cursor?: MessageCursor) {
    try {
      const { data } = await call({ action: "messages", connectionId, ...(cursor && { cursor }) });
      const next = data as Conversation;
      setChat((previous) => cursor && previous?.id === connectionId
        ? { ...next, messages: [...previous.messages, ...next.messages] }
        : next);
    } catch (failure) {
      setChat(null);
      throw failure;
    }
  }

  async function run(work: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try { await work(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Request failed."); }
    finally { setBusy(false); inFlight.current = false; }
  }

  useEffect(() => { void run(list); }, []);

  function respond(action: "accept" | "decline" | "withdraw", id: string) {
    void run(async () => { await call({ action, connectionId: id }); await list(); });
  }

  async function changeChat(action: "consent" | "end" | "block" | "remove", current: Conversation) {
    await call({ action, connectionId: current.id });
    if (action === "block" || action === "remove") {
      setChat(null);
      await list();
    } else {
      await loadChat(current.id);
    }
  }

  async function send(current: Conversation) {
    requestId.current ||= crypto.randomUUID();
    await call({ action: "send", connectionId: current.id, requestId: requestId.current, body });
    setBody("");
    requestId.current = "";
    await loadChat(current.id);
  }

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-3xl font-bold text-sky-400">{chat ? `Messages with ${chat.name}` : "Friends"}</h1>
      {error && <p role="alert" className="text-amber-200">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {busy && <p role="status" className="text-slate-400">Working…</p>}
      {!chat && page && <>
        <p className="text-slate-300">Add friends from Community discussions. Both friends need active Premium and must agree before either can send a message.</p>
        <button className={button} disabled={busy} onClick={() => void run(list)}>Refresh friends</button>
        {page.connections.length === 0 && <p>No friends or pending requests on this page.</p>}
        <ul className="space-y-3">
          {page.connections.map((friend) => (
            <li key={friend.id} className="space-y-2 rounded-lg bg-slate-800 p-4">
              <h2 className="font-semibold">{friend.name}</h2>
              {friend.status === "accepted" ? (
                <button className={button} disabled={busy} onClick={() => void run(() => loadChat(friend.id))}>Open messages</button>
              ) : friend.incoming ? (
                <div className="flex flex-wrap gap-2">
                  <button className={button} disabled={busy} onClick={() => respond("accept", friend.id)}>Accept friend request</button>
                  <button className={button} disabled={busy} onClick={() => respond("decline", friend.id)}>Decline</button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span>Request sent</span>
                  <button className={button} disabled={busy} onClick={() => respond("withdraw", friend.id)}>Withdraw</button>
                </div>
              )}
            </li>
          ))}
        </ul>
        {page.cursor && <button className={button} disabled={busy} onClick={() => void run(() => list(page.cursor ?? undefined))}>Load more</button>}
      </>}
      {chat && <>
        <div className="bibleline-glass flex flex-wrap gap-2 rounded-xl p-3">
          <button className={button} disabled={busy} onClick={() => void run(async () => {
            setChat(null); setBody(""); setReportId(""); requestId.current = ""; await list();
          })}>Back to friends</button>
          <button className={button} disabled={busy} onClick={() => void run(() => loadChat(chat.id))}>Refresh messages</button>
          <ConfirmAction action="Remove friend" description={`Remove ${chat.name} as a friend? This closes this conversation.`}
            onConfirm={() => void run(() => changeChat("remove", chat))}>
            <button type="button" className={button} disabled={busy}>Remove friend</button>
          </ConfirmAction>
          <ConfirmAction action="Block member" description={`Block ${chat.name}? This closes the conversation and hides their Community posts.`}
            onConfirm={() => void run(() => changeChat("block", chat))}>
            <button type="button" className={button} disabled={busy}>Block member</button>
          </ConfirmAction>
        </div>
        {!chat.bothPremium && <p>Sending is paused. Both friends need active Premium.</p>}
        {chat.bothPremium && !chat.ownConsent && (
          <button className={button} disabled={busy} onClick={() => void run(() => changeChat("consent", chat))}>Agree to chat</button>
        )}
        {chat.bothPremium && chat.ownConsent && !chat.otherConsent && <p>Waiting for your friend to agree to chat.</p>}
        {(chat.ownConsent || chat.otherConsent) && (
          <button className={button} disabled={busy} onClick={() => void run(() => changeChat("end", chat))}>End chat consent</button>
        )}
        {chat.cursor && <button className={button} disabled={busy} onClick={() => void run(() => loadChat(chat.id, chat.cursor ?? undefined))}>Load older messages</button>}
        <ul className="space-y-2">
          {[...chat.messages].reverse().map((message) => <li key={message.id} data-own-message={message.mine} className="bibleline-message space-y-2 rounded-xl border p-3">
            <p className="text-sm text-slate-300">{message.mine ? "You" : chat.name}</p>
            <p className="whitespace-pre-wrap break-words">{message.body}</p>
            {!message.mine && (reportId === message.id ? <div className="flex flex-wrap gap-2">
              <select className={button} aria-label="Message report reason" value={reason} onChange={(event) => setReason(event.target.value)}>
                {reasons.map((value) => <option key={value}>{value}</option>)}
              </select>
              <button className={button} disabled={busy} onClick={() => void run(async () => {
                await call({ action: "reportMessage", connectionId: chat.id, messageId: message.id, reason });
                setReportId(""); setNotice("Message reported for review.");
              })}>Send report</button>
            </div> : <button className={button} disabled={busy} onClick={() => setReportId(message.id)}>Report message</button>)}
          </li>)}
        </ul>
        {chat.bothPremium && chat.ownConsent && chat.otherConsent && (
          <form className="bibleline-glass space-y-2 rounded-xl p-3" onSubmit={(event) => { event.preventDefault(); void run(() => send(chat)); }}>
            <textarea aria-label="Message" placeholder="Write a message" value={body} required maxLength={1000}
              className="bibleline-composer w-full rounded-lg border border-slate-700 bg-slate-900 p-3"
              onChange={(event) => { requestId.current = ""; setBody(event.target.value); }} />
            <button className={`${button} bibleline-primary`} disabled={busy || !body.trim()}>Send message</button>
          </form>
        )}
      </>}
    </section>
  );
}
