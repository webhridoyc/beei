import { NextRequest, NextResponse } from "next/server";
import { getServerDatabases } from "@/lib/appwrite/server";
import { APPWRITE_CONFIG, COLLECTIONS } from "@/lib/appwrite/config";

const DB = APPWRITE_CONFIG.databaseId;
const COL = COLLECTIONS.INTEGRATIONS;

// PATCH /api/integrations/[id]  { name?, status?, config?, category? }
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const body = await req.json();
    const allowed = ["name", "provider", "status", "category", "config"];
    const data: Record<string, unknown> = {};
    for (const k of allowed) if (body[k] !== undefined) data[k] = body[k];

    const db = getServerDatabases();
    const doc = await db.updateDocument(DB, COL, id, data);
    return NextResponse.json(doc);
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE /api/integrations/[id]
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
