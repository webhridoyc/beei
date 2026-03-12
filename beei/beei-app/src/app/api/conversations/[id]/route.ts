import { NextRequest, NextResponse } from "next/server";
import { getServerDatabases } from "@/lib/appwrite/server";
import { APPWRITE_CONFIG, COLLECTIONS } from "@/lib/appwrite/config";
import { Query } from "node-appwrite";

const DB = APPWRITE_CONFIG.databaseId;

// GET /api/conversations/[id]
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const db = getServerDatabases();
    const convo = await db.getDocument(DB, COLLECTIONS.CONVERSATIONS, id);
    // Also fetch messages
    const msgs = await db.listDocuments(DB, COLLECTIONS.MESSAGES, [
      Query.equal("conversationId", id),
      Query.orderAsc("orderIndex"),
      Query.limit(200),
    ]);
    return NextResponse.json({ ...convo, messages: msgs.documents });
  } catch (e: unknown) {
    const err = e as { message?: string; code?: number };
    return NextResponse.json({ error: err.message }, { status: err.code === 404 ? 404 : 500 });
  }
}

// PATCH /api/conversations/[id]  { title?, archived? }
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const body = await req.json();
    const db = getServerDatabases();
    const doc = await db.updateDocument(DB, COLLECTIONS.CONVERSATIONS, id, {
      ...body,
      updatedAt: new Date().toISOString(),
    });
    return NextResponse.json(doc);
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE /api/conversations/[id]
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const db = getServerDatabases();
    // Delete all messages first
    const msgs = await db.listDocuments(DB, COLLECTIONS.MESSAGES, [
      Query.equal("conversationId", id),
      Query.limit(500),
    ]);
    await Promise.all(msgs.documents.map((m) => db.deleteDocument(DB, COLLECTIONS.MESSAGES, m.$id)));
    await db.deleteDocument(DB, COLLECTIONS.CONVERSATIONS, id);
    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
