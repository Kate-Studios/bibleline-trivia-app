const { createHash } = require("node:crypto");
const { HttpsError } = require("firebase-functions/v2/https");

const fail = (code, message) => { throw new HttpsError(code, message); };
const eligible = (member) => member?.approved === true && member.suspended !== true;

function validateId(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) {
    fail("invalid-argument", "Invalid item.");
  }
  return value;
}

function connectionKey(participants) {
  return createHash("sha256").update(JSON.stringify([...participants].sort())).digest("hex");
}

function asConnection(id, connection, uid, name) {
  const accepted = connection.status === "accepted";
  const ownConsent = accepted && connection.consent?.includes(uid);
  const otherConsent = accepted && connection.consent?.some((person) => person !== uid);
  return { id, name, status: connection.status, incoming: connection.requestedBy !== uid,
    ownConsent: !!ownConsent, otherConsent: !!otherConsent };
}

async function communitySocial(db, getMembershipPlan, uid, input) {
  const data = input ?? {};
  const members = db.collection("communityMembers");
  const connections = db.collection("communityConnections");
  const me = members.doc(uid);

  return db.runTransaction(async (tx) => {
    const myMember = (await tx.get(me)).data();
    if (!eligible(myMember)) fail("permission-denied", "Community is invite-only for approved adults.");

    async function available(other) {
      const partner = members.doc(other);
      const [account, outgoing, incoming] = await tx.getAll(
        partner, me.collection("blocks").doc(other), partner.collection("blocks").doc(uid)
      );
      const member = account.data();
      return eligible(member) && !outgoing.exists && !incoming.exists ? member : null;
    }

    if (data.action === "list") {
      let query = connections.where("participants", "array-contains", uid).orderBy("__name__");
      if (data.cursor) query = query.startAfter(validateId(data.cursor));
      const { docs } = await tx.get(query.limit(20));
      const items = await Promise.all(docs.map(async (doc) => {
        const connection = doc.data();
        if (!["pending", "accepted"].includes(connection.status)) return null;
        const other = connection.participants.find((person) => person !== uid);
        const partner = await available(other);
        return partner ? asConnection(doc.id, connection, uid, partner.displayName) : null;
      }));
      return { connections: items.filter(Boolean), cursor: docs.length === 20 ? docs.at(-1).id : null };
    }

    if (data.action === "request") {
      const post = (await tx.get(db.collection("communityPosts").doc(validateId(data.postId)))).data();
      if (!post || post.hidden || post.author === uid || !(await available(post.author))) {
        fail("not-found", "Friend request unavailable.");
      }
      const participants = [uid, post.author].sort();
      const key = connectionKey(participants);
      const ref = connections.doc(key);
      const previous = (await tx.get(ref)).data();
      if (previous?.status === "pending" || previous?.status === "accepted") {
        return { status: previous.status, incoming: previous.requestedBy !== uid };
      }
      const now = Date.now();
      if (previous?.closedAt && now - previous.closedAt < 86400000) {
        fail("resource-exhausted", "Wait a day before sending another request to this member.");
      }
      if (now - (myMember.lastFriendRequestAt ?? 0) < 30000) {
        fail("resource-exhausted", "Wait 30 seconds between friend requests.");
      }
      tx.set(ref, { participants, requestedBy: uid, status: "pending",
        consent: [], generation: previous?.generation ?? 0, closedAt: null });
      tx.update(me, { lastFriendRequestAt: now });
      return { status: "pending", incoming: false };
    }

    const ref = connections.doc(validateId(data.connectionId));
    const connection = (await tx.get(ref)).data();
    if (!connection?.participants?.includes(uid)) fail("not-found", "Connection unavailable.");
    const other = connection.participants.find((person) => person !== uid);
    const partner = await available(other);
    if (!partner) fail("not-found", "Connection unavailable.");

    if (["accept", "decline", "withdraw"].includes(data.action)) {
      const sender = connection.requestedBy === uid;
      if (connection.status !== "pending" || sender !== (data.action === "withdraw")) {
        fail("failed-precondition", "This request can’t be changed.");
      }
      if (data.action === "accept") tx.update(ref, { status: "accepted" });
      else tx.update(ref, { status: "closed", closedAt: Date.now() });
      return {};
    }

    if (connection.status !== "accepted") fail("failed-precondition", "Accept the friendship first.");
    if (data.action === "end" || data.action === "remove") {
      const fields = { consent: [] };
      if (data.action === "remove") Object.assign(fields, {
        status: "closed", closedAt: Date.now(), generation: connection.generation + 1,
      });
      tx.update(ref, fields);
      return {};
    }

    if (data.action === "block") {
      tx.set(me.collection("blocks").doc(other), {});
      tx.update(ref, { status: "closed", closedAt: Date.now(), consent: [], generation: connection.generation + 1 });
      return {};
    }

    const messages = ref.collection("conversations").doc(String(connection.generation)).collection("messages");
    const [myPlan, theirPlan] = await Promise.all([getMembershipPlan(uid), getMembershipPlan(other)]);
    const bothPremium = myPlan === "premium" && theirPlan === "premium";
    const mutual = connection.consent?.includes(uid) && connection.consent?.includes(other);

    if (data.action === "messages") {
      let query = messages.orderBy("createdAt", "desc").orderBy("__name__", "desc");
      if (data.cursor) {
        if (!Number.isSafeInteger(data.cursor.createdAt)) fail("invalid-argument", "Invalid message page.");
        query = query.startAfter(data.cursor.createdAt, validateId(data.cursor.id));
      }
      const { docs } = await tx.get(query.limit(30));
      const last = docs.at(-1);
      return {
        ...asConnection(ref.id, connection, uid, partner.displayName), bothPremium,
        messages: docs.map((doc) => {
          const message = doc.data();
          return { id: doc.id, mine: message.author === uid, body: message.hidden ? "Message removed by moderation." : message.body, createdAt: message.createdAt };
        }),
        cursor: docs.length === 30 ? { id: last.id, createdAt: last.data().createdAt } : null,
      };
    }

    if (data.action === "consent") {
      if (!bothPremium) fail("permission-denied", "Both friends need active Premium.");
      tx.update(ref, { consent: [...new Set([...(connection.consent ?? []), uid])] });
      return {};
    }

    if (data.action === "send") {
      if (!bothPremium || !mutual) fail("permission-denied", "Both friends need Premium and must agree to chat.");
      const body = typeof data.body === "string" ? data.body.trim() : "";
      if (!body || body.length > 1000 || /(?:https?:|www\.|\b\S+@\S+\.\S+|(?:\d[\s().+-]*){7,})/i.test(body)) {
        fail("invalid-argument", "Use 1–1,000 characters without links or contact details.");
      }
      const message = messages.doc(validateId(data.requestId));
      const previous = (await tx.get(message)).data();
      if (previous) {
        if (previous.author !== uid) fail("already-exists", "Message already exists.");
        return {};
      }
      const now = Date.now();
      if (now - (myMember.lastChatMessageAt ?? 0) < 1500) {
        fail("resource-exhausted", "Wait a moment before sending again.");
      }
      tx.create(message, { author: uid, body, createdAt: now });
      tx.update(me, { lastChatMessageAt: now });
      return {};
    }

    if (data.action === "reportMessage") {
      const messageRef = messages.doc(validateId(data.messageId));
      const message = (await tx.get(messageRef)).data();
      if (!message || message.hidden || message.author === uid) fail("not-found", "Message unavailable.");
      if (!["Harassment", "Spam or contact details", "Underage concern", "Other"].includes(data.reason)) {
        fail("invalid-argument", "Select a report reason.");
      }
      const key = createHash("sha256").update(messageRef.path).digest("hex");
      const report = db.collection("communityReports").doc(key);
      if ((await tx.get(report)).exists) return {};
      const now = Date.now();
      if (now - (myMember.lastReportAt ?? 0) < 20000) fail("resource-exhausted", "Wait 20 seconds between reports.");
      tx.create(report, {
        postId: key, kind: "message", messagePath: messageRef.path, author: other,
        name: partner.displayName, title: "Private message", body: message.body, threadId: "",
        reasons: [data.reason], count: 1, open: true, updatedAt: now,
      });
      tx.update(me, { lastReportAt: now });
      return {};
    }
    fail("invalid-argument", "Unknown social action.");
  });
}

module.exports = { communitySocial, connectionKey };
