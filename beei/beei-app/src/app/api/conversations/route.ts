import { NextRequest, NextResponse } from "next/server";
import { getServerDatabases } from "@/lib/appwrite/server";
import { APPWRITE_CONFIG, COLLECTIONS } from "@/lib/appwrite/config";
import { Query } from "node-appwrite";

const DB = APPWRITE_CONFIG.databaseId;

// GET /api/conversations?userId=xxx
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get("userId");
  if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

  try {
    const db = getServerDatabases();
    const convos = await db.listDocuments(DB, COLLECTIONS.CONVERSATIONS, [
      Query.equal("userId", userId),
      Query.orderDesc("updatedAt"),
      Query.limit(50),
    ]);
    return NextResponse.json(convos.documents);
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/conversations  { userId, title }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, title } = body;
    if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

    const db = getServerDatabases();
    const { ID } = await import("node-appwrite");
    const doc = await db.createDocument(DB, COLLECTIONS.CONVERSATIONS, ID.unique(), {
      userId,
      title: title || "Untitled",
      archived: false,
      updatedAt: new Date().toISOString(),
    });
    return NextResponse.json(doc, { status: 201 });
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
