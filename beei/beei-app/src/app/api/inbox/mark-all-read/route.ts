import { NextRequest, NextResponse } from "next/server";
import { getServerDatabases } from "@/lib/appwrite/server";
import { APPWRITE_CONFIG, COLLECTIONS } from "@/lib/appwrite/config";
import { Query } from "node-appwrite";

const DB = APPWRITE_CONFIG.databaseId;
const COL = COLLECTIONS.INBOX;

// POST /api/inbox/mark-all-read  { userId }
export async function POST(req: NextRequest) {
  try {
    const { userId } = await req.json();
    if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

    const db = getServerDatabases();
    const unread = await db.listDocuments(DB, COL, [
      Query.equal("userId", userId),
      Query.equal("read", false),
      Query.limit(200),
    ]);

    await Promise.all(
      unread.documents.map((doc) => db.updateDocument(DB, COL, doc.$id, { read: true }))
    );

    return NextResponse.json({ marked: unread.documents.length });
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
