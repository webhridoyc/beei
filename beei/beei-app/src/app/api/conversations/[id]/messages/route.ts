import { NextRequest, NextResponse } from "next/server";
import { getServerDatabases } from "@/lib/appwrite/server";
import { APPWRITE_CONFIG, COLLECTIONS } from "@/lib/appwrite/config";
import { Query, ID } from "node-appwrite";

const DB = APPWRITE_CONFIG.databaseId;

// GET /api/conversations/[id]/messages
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const db = getServerDatabases();
    const msgs = await db.listDocuments(DB, COLLECTIONS.MESSAGES, [
      Query.equal("conversationId", id),
      Query.orderAsc("orderIndex"),
      Query.limit(200),
    ]);
    return NextResponse.json(msgs.documents);
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/conversations/[id]/messages  { role, query, jobId?, ... }
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: conversationId } = await params;
  try {
    const body = await req.json();
    const db = getServerDatabases();

    // Get current message count for orderIndex
    const existing = await db.listDocuments(DB, COLLECTIONS.MESSAGES, [
      Query.equal("conversationId", conversationId),
      Query.limit(1),
      Query.orderDesc("orderIndex"),
    ]);
    const nextIndex = existing.documents.length > 0 ? (existing.documents[0] as unknown as { orderIndex: number }).orderIndex + 1 : 0;

    const doc = await db.createDocument(DB, COLLECTIONS.MESSAGES, ID.unique(), {
      conversationId,
      role: body.role,
      query: body.query,
      jobId: body.jobId || null,
      events: JSON.stringify(body.events || []),
      results: body.results ? JSON.stringify(body.results) : null,
      error: body.error || null,
      conversational: body.conversational || null,
      followUps: JSON.stringify(body.followUps || []),
      orderIndex: nextIndex,
    });

    // Update conversation title if first user message
    if (body.role === "user" && nextIndex <= 1) {
      await db.updateDocument(DB, COLLECTIONS.CONVERSATIONS, conversationId, {
        title: body.query.slice(0, 256),
        updatedAt: new Date().toISOString(),
      });
    } else {
      await db.updateDocument(DB, COLLECTIONS.CONVERSATIONS, conversationId, {
        updatedAt: new Date().toISOString(),
      });
    }

    return NextResponse.json(doc, { status: 201 });
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
