import { getDatabases } from "./client";
import { APPWRITE_CONFIG, COLLECTIONS } from "./config";
import { ID, Query, type Models } from "appwrite";

const DB = APPWRITE_CONFIG.databaseId;
const CONVO_COL = COLLECTIONS.CONVERSATIONS;
const MSG_COL = COLLECTIONS.MESSAGES;

// ── Types ──

export interface ConversationDoc {
  $id: string;
  $createdAt: string;
  userId: string;
  title: string;
  archived: boolean;
  updatedAt: string;
}

export interface MessageDoc {
  $id: string;
  $createdAt: string;
  conversationId: string;
  role: "user" | "assistant";
  query: string;
  jobId?: string;
  events: string;       // JSON array
  results: string;      // JSON object or empty
  error?: string;
  conversational?: string;
  followUps: string;    // JSON array
  orderIndex: number;
}

// ── Conversation CRUD ──

export async function listConversations(userId: string): Promise<ConversationDoc[]> {
  const db = getDatabases();
  const res = await db.listDocuments(DB, CONVO_COL, [
    Query.equal("userId", userId),
    Query.orderDesc("updatedAt"),
    Query.limit(50),
  ]);
  return res.documents as unknown as ConversationDoc[];
}

export async function getConversation(convoId: string): Promise<ConversationDoc> {
  const db = getDatabases();
  return db.getDocument(DB, CONVO_COL, convoId) as unknown as Promise<ConversationDoc>;
}

export async function createConversation(userId: string, title: string): Promise<ConversationDoc> {
  const db = getDatabases();
  const now = new Date().toISOString();
  return db.createDocument(DB, CONVO_COL, ID.unique(), {
    userId,
    title,
    archived: false,
    updatedAt: now,
  }) as unknown as Promise<ConversationDoc>;
}

export async function updateConversation(convoId: string, data: Partial<{ title: string; archived: boolean }>): Promise<ConversationDoc> {
  const db = getDatabases();
  return db.updateDocument(DB, CONVO_COL, convoId, {
    ...data,
    updatedAt: new Date().toISOString(),
  }) as unknown as Promise<ConversationDoc>;
}

export async function deleteConversation(convoId: string): Promise<void> {
  const db = getDatabases();
  // Delete all messages first
  const msgs = await listMessages(convoId);
  await Promise.all(msgs.map((m) => db.deleteDocument(DB, MSG_COL, m.$id)));
  await db.deleteDocument(DB, CONVO_COL, convoId);
}

// ── Message CRUD ──

export async function listMessages(conversationId: string): Promise<MessageDoc[]> {
  const db = getDatabases();
  const res = await db.listDocuments(DB, MSG_COL, [
    Query.equal("conversationId", conversationId),
    Query.orderAsc("orderIndex"),
    Query.limit(200),
  ]);
  return res.documents as unknown as MessageDoc[];
}

export async function createMessage(
  conversationId: string,
  data: {
    role: "user" | "assistant";
    query: string;
    jobId?: string;
    events?: unknown[];
    results?: unknown;
    error?: string;
    conversational?: string;
    followUps?: string[];
    orderIndex: number;
  }
): Promise<MessageDoc> {
  const db = getDatabases();
  return db.createDocument(DB, MSG_COL, ID.unique(), {
    conversationId,
    role: data.role,
    query: data.query,
    jobId: data.jobId || null,
    events: JSON.stringify(data.events || []),
    results: data.results ? JSON.stringify(data.results) : null,
    error: data.error || null,
    conversational: data.conversational || null,
    followUps: JSON.stringify(data.followUps || []),
    orderIndex: data.orderIndex,
  }) as unknown as Promise<MessageDoc>;
}

export async function updateMessage(
  messageId: string,
  data: Partial<{
    events: unknown[];
    results: unknown;
    error: string;
    conversational: string;
    followUps: string[];
  }>
): Promise<MessageDoc> {
  const db = getDatabases();
  const payload: Record<string, unknown> = {};
  if (data.events !== undefined) payload.events = JSON.stringify(data.events);
  if (data.results !== undefined) payload.results = JSON.stringify(data.results);
  if (data.error !== undefined) payload.error = data.error;
  if (data.conversational !== undefined) payload.conversational = data.conversational;
  if (data.followUps !== undefined) payload.followUps = JSON.stringify(data.followUps);
  return db.updateDocument(DB, MSG_COL, messageId, payload) as unknown as Promise<MessageDoc>;
}

export async function deleteMessage(messageId: string): Promise<void> {
  const db = getDatabases();
  await db.deleteDocument(DB, MSG_COL, messageId);
}

// ── Helpers to convert between Appwrite docs and frontend types ──

export function docToConversation(doc: ConversationDoc) {
  return {
    id: doc.$id,
    title: doc.title,
    archived: doc.archived,
    createdAt: doc.$createdAt,
    updatedAt: doc.updatedAt,
    messages: [] as ReturnType<typeof docToMessage>[],
  };
}

export function docToMessage(doc: MessageDoc) {
  return {
    id: doc.$id,
    role: doc.role,
    query: doc.query,
    jobId: doc.jobId,
    events: JSON.parse(doc.events || "[]"),
    results: doc.results ? JSON.parse(doc.results) : null,
    error: doc.error || null,
    isRunning: false,
    conversational: doc.conversational || undefined,
    followUps: JSON.parse(doc.followUps || "[]"),
  };
}
