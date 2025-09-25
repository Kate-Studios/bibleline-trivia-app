import { api, APIError, StreamOut } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";
import { Subscription, Topic } from "encore.dev/pubsub";
import log from "encore.dev/log";
import { getAuthData } from "~encore/auth";

// Use the 'auth' database since chat is now part of the auth service.
const db = SQLDatabase.named("auth");

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  senderUsername: string;
  content: string;
  sentAt: Date;
}

export interface Chat {
  id: string;
  name?: string;
  isGroupChat: boolean;
  createdAt: Date;
  participants: ChatParticipant[];
  lastMessage?: Message;
}

export interface ChatParticipant {
  userId: string;
  username: string;
  joinedAt: Date;
}

export interface CreateChatRequest {
  participantIds: string[];
  isGroupChat: boolean;
  name?: string;
}

export interface SendMessageRequest {
  chatId: string;
  content: string;
}

export interface GetChatsResponse {
  chats: Chat[];
}

export interface GetMessagesRequest {
  chatId: string;
  limit?: number;
  offset?: number;
}

export interface GetMessagesResponse {
  messages: Message[];
}

// Creates a new chat (1:1 or group).
export const createChat = api<CreateChatRequest, { chatId: string }>(
  { expose: true, method: "POST", path: "/auth/chat/create", auth: true },
  async (req) => {
    const currentUser = getAuthData()!;

    // Validate group chat constraints
    if (req.isGroupChat) {
      if (req.participantIds.length > 4) { // 4 + creator = 5 max
        throw APIError.invalidArgument("Group chats are limited to 5 users");
      }
      
      if (!currentUser.isPremium) {
        throw APIError.permissionDenied("Group chats require premium membership");
      }
    } else {
      if (req.participantIds.length !== 1) {
        throw APIError.invalidArgument("1:1 chats must have exactly one other participant");
      }
    }

    const chatId = crypto.randomUUID();

    await db.exec`
      INSERT INTO chats (id, name, is_group_chat, created_at)
      VALUES (${chatId}, ${req.name || null}, ${req.isGroupChat}, NOW())
    `;

    // Add creator as participant
    await db.exec`
      INSERT INTO chat_participants (chat_id, user_id, joined_at)
      VALUES (${chatId}, ${currentUser.userID}, NOW())
    `;

    // Add other participants
    for (const participantId of req.participantIds) {
      // For 1:1 chats, verify friendship
      if (!req.isGroupChat) {
        const friendship = await db.queryRow`
          SELECT id FROM friends 
          WHERE ((user_id = ${currentUser.userID} AND friend_id = ${participantId})
          OR (user_id = ${participantId} AND friend_id = ${currentUser.userID}))
          AND status = 'accepted'
        `;
        
        if (!friendship) {
          throw APIError.permissionDenied("You can only chat with friends");
        }
      }
      
      await db.exec`
        INSERT INTO chat_participants (chat_id, user_id, joined_at)
        VALUES (${chatId}, ${participantId}, NOW())
      `;
    }

    return { chatId };
  }
);

// Sends a message to a chat.
export const sendMessage = api<SendMessageRequest, { messageId: string }>(
  { expose: true, method: "POST", path: "/auth/chat/send", auth: true },
  async (req) => {
    const currentUser = getAuthData()!;

    // Verify user is participant in the chat
    const participant = await db.queryRow`
      SELECT id FROM chat_participants 
      WHERE chat_id = ${req.chatId} AND user_id = ${currentUser.userID}
    `;

    if (!participant) {
      throw APIError.permissionDenied("You are not a participant in this chat");
    }

    const messageId = crypto.randomUUID();
    const sentAt = new Date();

    await db.exec`
      INSERT INTO messages (id, chat_id, sender_id, content, sent_at)
      VALUES (${messageId}, ${req.chatId}, ${currentUser.userID}, ${req.content}, ${sentAt})
    `;

    // Publish message to topic
    await messageTopic.publish({
      id: messageId,
      chatId: req.chatId,
      senderId: currentUser.userID,
      senderUsername: currentUser.username,
      content: req.content,
      sentAt: sentAt,
    });

    return { messageId };
  }
);

// Retrieves user's chats.
export const getChats = api<void, GetChatsResponse>(
  { expose: true, method: "GET", path: "/auth/chats", auth: true },
  async () => {
    const currentUser = getAuthData()!;

    const chatRows = await db.query`
      SELECT 
        c.id, 
        c.name, 
        c.is_group_chat as "isGroupChat", 
        c.created_at as "createdAt",
        (
          SELECT json_agg(json_build_object('userId', u.id, 'username', u.username, 'joinedAt', cp.joined_at))
          FROM chat_participants cp
          JOIN users u ON cp.user_id = u.id
          WHERE cp.chat_id = c.id
        ) as participants,
        (
          SELECT json_build_object(
            'id', m.id, 
            'chatId', m.chat_id, 
            'senderId', m.sender_id, 
            'senderUsername', u.username, 
            'content', m.content, 
            'sentAt', m.sent_at
          )
          FROM messages m
          JOIN users u ON m.sender_id = u.id
          WHERE m.chat_id = c.id
          ORDER BY m.sent_at DESC
          LIMIT 1
        ) as "lastMessage"
      FROM chats c
      JOIN chat_participants cp_user ON c.id = cp_user.chat_id
      WHERE cp_user.user_id = ${currentUser.userID}
      ORDER BY (SELECT MAX(sent_at) FROM messages WHERE chat_id = c.id) DESC NULLS LAST, c.created_at DESC
    `;

    const chats: Chat[] = [];
    for await (const row of chatRows) {
      chats.push({
        id: row.id,
        name: row.name,
        isGroupChat: row.isGroupChat,
        createdAt: row.createdAt,
        participants: row.participants || [],
        lastMessage: row.lastMessage || undefined,
      });
    }

    return { chats };
  }
);

// Retrieves messages from a chat.
export const getMessages = api<GetMessagesRequest, GetMessagesResponse>(
  { expose: true, method: "GET", path: "/auth/chat/:chatId/messages", auth: true },
  async (req) => {
    const currentUser = getAuthData()!;

    // Verify user is participant in the chat
    const participant = await db.queryRow`
      SELECT id FROM chat_participants 
      WHERE chat_id = ${req.chatId} AND user_id = ${currentUser.userID}
    `;

    if (!participant) {
      throw APIError.permissionDenied("You are not a participant in this chat");
    }

    const limit = req.limit || 50;
    const offset = req.offset || 0;

    const messageRows = await db.query`
      SELECT m.id, m.chat_id as "chatId", m.sender_id as "senderId", 
             u.username as "senderUsername", m.content, m.sent_at as "sentAt"
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.chat_id = ${req.chatId}
      ORDER BY m.sent_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    const messages: Message[] = [];
    for await (const row of messageRows) {
      messages.push({
        id: row.id,
        chatId: row.chatId,
        senderId: row.senderId,
        senderUsername: row.senderUsername,
        content: row.content,
        sentAt: row.sentAt,
      });
    }

    return { messages: messages.reverse() }; // Return in chronological order
  }
);

// =================================================================
// Real-time Chat with WebSockets
// =================================================================

const messageTopic = new Topic<Message>("messages", {
  deliveryGuarantee: "at-least-once",
});

// connections maps: chatId -> userId -> stream
const connections = new Map<string, Map<string, StreamOut<Message>>>();

// chatStream is a unidirectional stream for receiving messages in a chat.
export const chatStream = api.streamOut<{ chatId: string }, Message>(
  { expose: true, path: "/auth/chat/:chatId/stream", auth: true },
  async ({ chatId }, stream) => {
    const user = getAuthData()!;
    const userId = user.userID;

    // Verify user is a participant
    const participant = await db.queryRow`
      SELECT id FROM chat_participants 
      WHERE chat_id = ${chatId} AND user_id = ${userId}
    `;
    if (!participant) {
      log.error("user not participant of chat", { userId, chatId });
      await stream.close();
      return;
    }

    log.info("user connected to chat stream", { userId, chatId });

    if (!connections.has(chatId)) {
      connections.set(chatId, new Map());
    }
    connections.get(chatId)!.set(userId, stream);

    try {
      // Keep the stream open by waiting on a promise that never resolves.
      // The stream will be closed automatically when the client disconnects.
      await new Promise(() => {});
    } catch (err) {
      log.error("stream error", { err, userId, chatId });
    } finally {
      log.info("user disconnected from chat stream", { userId, chatId });
      const chatConnections = connections.get(chatId);
      if (chatConnections) {
        chatConnections.delete(userId);
        if (chatConnections.size === 0) {
          connections.delete(chatId);
        }
      }
    }
  }
);

// Subscribe to the message topic and broadcast to connected clients.
new Subscription(messageTopic, "broadcast-message", {
  handler: async (message) => {
    log.info("broadcasting message", { chatId: message.chatId });
    const chatConnections = connections.get(message.chatId);
    if (chatConnections) {
      for (const [userId, stream] of chatConnections.entries()) {
        try {
          await stream.send(message);
        } catch (err) {
          log.error("failed to send message to user", { userId, err });
          // Remove stream if sending fails (client disconnected)
          chatConnections.delete(userId);
        }
      }
    }
  },
});
