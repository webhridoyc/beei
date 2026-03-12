import { getDatabases } from "./client";
import { APPWRITE_CONFIG, COLLECTIONS } from "./config";
import { ID, Query } from "appwrite";

const DB = APPWRITE_CONFIG.databaseId;
const COL = COLLECTIONS.INBOX;

export interface InboxDoc {
  $id: string;
  $createdAt: string;
  userId: string;
  type: "alert" | "report" | "info" | "success";
  title: string;
  preview: string;
  read: boolean;
  agent?: string;
}

export async function listInboxItems(userId: string, filter?: { unreadOnly?: boolean; type?: InboxDoc["type"] }): Promise<InboxDoc[]> {
  const db = getDatabases();
  const queries = [
    Query.equal("userId", userId),
    Query.orderDesc("$createdAt"),
    Query.limit(50),
  ];
  if (filter?.unreadOnly) queries.push(Query.equal("read", false));
  if (filter?.type) queries.push(Query.equal("type", filter.type));
  const res = await db.listDocuments(DB, COL, queries);
  return res.documents as unknown as InboxDoc[];
}

export async function createInboxItem(
  userId: string,
  data: { type: InboxDoc["type"]; title: string; preview: string; agent?: string }
): Promise<InboxDoc> {
  const db = getDatabases();
  return db.createDocument(DB, COL, ID.unique(), {
    userId,
    type: data.type,
    title: data.title,
    preview: data.preview,
    read: false,
    agent: data.agent || null,
  }) as unknown as Promise<InboxDoc>;
}

export async function markInboxRead(itemId: string): Promise<InboxDoc> {
  const db = getDatabases();
  return db.updateDocument(DB, COL, itemId, { read: true }) as unknown as Promise<InboxDoc>;
}

export async function markAllInboxRead(userId: string): Promise<void> {
  const db = getDatabases();
  const unread = await db.listDocuments(DB, COL, [
    Query.equal("userId", userId),
    Query.equal("read", false),
    Query.limit(100),
  ]);
  await Promise.all(
    unread.documents.map((doc) => db.updateDocument(DB, COL, doc.$id, { read: true }))
  );
}

export async function deleteInboxItem(itemId: string): Promise<void> {
  const db = getDatabases();
  await db.deleteDocument(DB, COL, itemId);
}

export async function getUnreadCount(userId: string): Promise<number> {
  const db = getDatabases();
  const res = await db.listDocuments(DB, COL, [
    Query.equal("userId", userId),
    Query.equal("read", false),
    Query.limit(1),
  ]);
  return res.total;
}
