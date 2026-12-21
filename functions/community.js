const { connectionKey } = require("./community-social");
const { HttpsError } = require("firebase-functions/v2/https");

function cleanText(value, max) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text || text.length > max) throw new HttpsError("invalid-argument", "Enter text within the length limit.");
  if (/(?:https?:|www\.|\b\S+@\S+\.\S+|(?:\d[\s().+-]*){7,})/i.test(text)) {
    throw new HttpsError("invalid-argument", "Keep links and personal contact details out of Community.");
  }
  return text;
}

function id(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) {
    throw new HttpsError("invalid-argument", "Invalid Community item.");
  }
  return value;
}

function requireModerator(member) {
  if (member.moderator !== true) throw new HttpsError("permission-denied", "Moderator access required.");
}

async function handleCommunity(db, uid, input) {
  const data = input ?? {};
  const members = db.collection("communityMembers");
  const me = members.doc(uid);
  const posts = db.collection("communityPosts");
  const reports = db.collection("communityReports");
  const settings = db.collection("communitySettings").doc("board");
  const blocks = me.collection("blocks");

  return db.runTransaction(async (tx) => {
    const member = (await tx.get(me)).data();
    if (member?.approved !== true || member.suspended === true) {
      throw new HttpsError("permission-denied", "Community is invite-only for approved adults.");
    }

    if (data.action === "blockedMembers") {
      const blocked = (await tx.get(blocks)).docs;
      const refs = blocked.map((doc) => members.doc(doc.id));
      const accounts = refs.length ? await tx.getAll(...refs) : [];
      return {
        members: blocked.map((doc, index) => ({
          id: doc.id,
          name: accounts[index].data()?.displayName || "Unavailable member",
        })),
      };
    }

    if (data.action === "unblock") {
      tx.delete(blocks.doc(id(data.memberId)));
      return {};
    }

    if (data.action === "feed") {
      const blocked = new Set((await tx.get(blocks)).docs.map((doc) => doc.id));
      let query = posts.where("threadId", "==", data.threadId ? id(data.threadId) : "").orderBy("createdAt", "desc").orderBy("__name__", "desc");
      if (data.cursor) {
        if (!Number.isSafeInteger(data.cursor.createdAt)) throw new HttpsError("invalid-argument", "Invalid page.");
        query = query.startAfter(data.cursor.createdAt, id(data.cursor.id));
      }
      const page = (await tx.get(query.limit(25))).docs;
      const rows = page.flatMap((doc) => {
        const post = doc.data();
        return post.hidden || blocked.has(post.author) ? [] : [{
          id: doc.id, name: post.name, title: post.title, body: post.body,
          locked: post.locked, mine: post.author === uid,
        }];
      });
      const last = page.at(-1);
      const thread = data.threadId ? (await tx.get(posts.doc(data.threadId))).data() : null;
      if (data.threadId && (!thread || thread.threadId || thread.hidden || blocked.has(thread.author))) {
        throw new HttpsError("not-found", "Thread unavailable.");
      }
      return { rows, moderator: member.moderator === true, locked: thread?.locked === true,
        cursor: page.length === 25 ? { id: last.id, createdAt: last.data().createdAt } : null };
    }

    if (data.action === "post") {
      const body = cleanText(data.body, 1500);
      const threadId = data.threadId ? id(data.threadId) : "";
      const title = threadId ? "" : cleanText(data.title, 100);
      const ref = posts.doc(id(data.requestId));
      const existing = (await tx.get(ref)).data();
      if (existing) {
        if (existing.author !== uid) throw new HttpsError("already-exists", "Post already exists.");
        return {};
      }
      if ((await tx.get(settings)).data()?.paused === true) {
        throw new HttpsError("failed-precondition", "Community posting is paused.");
      }
      if (threadId) {
        const thread = (await tx.get(posts.doc(threadId))).data();
        if (!thread || thread.threadId || thread.hidden || thread.locked) {
          throw new HttpsError("failed-precondition", "Thread is closed.");
        }
        const block = await tx.get(blocks.doc(thread.author));
        const reverse = await tx.get(members.doc(thread.author).collection("blocks").doc(uid));
        if (block.exists || reverse.exists) throw new HttpsError("permission-denied", "Replies are unavailable.");
      }
      const now = Date.now();
      if (now - (member.lastPostAt ?? 0) < 20000) {
        throw new HttpsError("resource-exhausted", "Wait 20 seconds between posts or replies.");
      }
      tx.create(ref, { author: uid, name: cleanText(member.displayName, 40), title, body,
        threadId, hidden: false, locked: false, createdAt: now });
      tx.update(me, { lastPostAt: now });
      return {};
    }

    if (data.action === "block" || data.action === "report") {
      const ref = posts.doc(id(data.postId));
      const post = (await tx.get(ref)).data();
      if (!post || post.hidden || post.author === uid) throw new HttpsError("not-found", "Post unavailable.");
      if (data.action === "block") {
        const connectionRef = db.collection("communityConnections").doc(connectionKey([uid, post.author]));
        const connection = (await tx.get(connectionRef)).data();
        if (connection && connection.status !== "closed") {
          tx.update(connectionRef, {
            status: "closed", consent: [], closedAt: Date.now(), generation: connection.generation + 1,
          });
        }
        tx.set(blocks.doc(post.author), {});
        return {};
      }
      if (!["Harassment", "Spam or contact details", "Underage concern", "Other"].includes(data.reason)) {
        throw new HttpsError("invalid-argument", "Select a report reason.");
      }
      const report = reports.doc(ref.id);
      const receipt = report.collection("reporters").doc(uid);
      const previous = (await tx.get(report)).data();
      if ((await tx.get(receipt)).exists) return {};
      const now = Date.now();
      if (now - (member.lastReportAt ?? 0) < 20000) {
        throw new HttpsError("resource-exhausted", "Wait 20 seconds between reports.");
      }
      tx.create(receipt, {});
      const reasons = previous?.reasons ?? [];
      tx.set(report, { postId: ref.id, author: post.author, name: post.name, title: post.title,
        body: post.body, threadId: post.threadId, open: true, updatedAt: now,
        reasons: [...new Set([...reasons, data.reason])], count: (previous?.count ?? 0) + 1 }, { merge: true });
      tx.update(me, { lastReportAt: now });
      return {};
    }

    requireModerator(member);
    if (data.action === "queue") {
      const queue = (await tx.get(reports.where("open", "==", true).limit(25))).docs;
      return { reports: queue.map((doc) => doc.data()), paused: (await tx.get(settings)).data()?.paused === true };
    }
    if (data.action === "pause") {
      tx.set(settings, { paused: data.paused === true }, { merge: true });
      return {};
    }
    if (data.action === "moderate" && ["dismiss", "hide", "lock", "suspend"].includes(data.decision)) {
      const reportRef = reports.doc(id(data.postId));
      const report = (await tx.get(reportRef)).data();
      if (!report?.open) throw new HttpsError("not-found", "Report unavailable.");
      const isMessage = report.kind === "message";
      if (isMessage && data.decision === "lock") throw new HttpsError("invalid-argument", "Private messages do not belong to a public thread.");
      const content = isMessage ? db.doc(report.messagePath) : posts.doc(report.postId);
      if (data.decision === "hide") tx.update(content, { hidden: true });
      if (data.decision === "lock") tx.update(posts.doc(report.threadId || report.postId), { locked: true });
      if (data.decision === "suspend") {
        tx.update(members.doc(report.author), { suspended: true });
        tx.update(content, { hidden: true });
      }
      tx.update(reportRef, { open: false, decision: data.decision, reviewedBy: uid, reviewedAt: Date.now() });
      return {};
    }
    throw new HttpsError("invalid-argument", "Unknown Community action.");
  });
}

module.exports = { handleCommunity };
