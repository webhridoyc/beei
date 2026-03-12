import { NextRequest, NextResponse } from "next/server";
import { getServerDatabases } from "@/lib/appwrite/server";
import { APPWRITE_CONFIG, COLLECTIONS } from "@/lib/appwrite/config";

const DB = APPWRITE_CONFIG.databaseId;
const COL = COLLECTIONS.INBOX;

// PATCH /api/inbox/[id]  { read: true }
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const body = await req.json();
    const data: Record<string, unknown> = {};
    if (body.read !== undefined) data.read = body.read;
    if (body.title !== undefined) data.title = body.title;
    if (body.preview !== undefined) data.preview = body.preview;

    const db = getServerDatabases();
    const doc = await db.updateDocument(DB, COL, id, data);
    return NextResponse.json(doc);
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE /api/inbox/[id]
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const db = getServerDatabases();
    await db.deleteDocument(DB, COL, id);
    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
