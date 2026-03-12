import { NextRequest, NextResponse } from "next/server";
import { getServerDatabases } from "@/lib/appwrite/server";
import { APPWRITE_CONFIG, COLLECTIONS } from "@/lib/appwrite/config";
import { Query, ID } from "node-appwrite";

const DB = APPWRITE_CONFIG.databaseId;
const COL = COLLECTIONS.INBOX;

// GET /api/inbox?userId=xxx&unreadOnly=true
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get("userId");
  if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

  const unreadOnly = req.nextUrl.searchParams.get("unreadOnly") === "true";

  try {
    const db = getServerDatabases();
    const queries = [
      Query.equal("userId", userId),
      Query.orderDesc("$createdAt"),
      Query.limit(100),
    ];
    if (unreadOnly) queries.push(Query.equal("read", false));

    const res = await db.listDocuments(DB, COL, queries);
    return NextResponse.json(res.documents);
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/inbox  { userId, type, title, preview, agent? }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, type, title } = body;
    if (!userId || !title) return NextResponse.json({ error: "userId, title required" }, { status: 400 });

    const db = getServerDatabases();
    const doc = await db.createDocument(DB, COL, ID.unique(), {
      userId,
      type: type || "info",
      title,
      preview: body.preview || "",
      read: false,
      agent: body.agent || null,
    });
    return NextResponse.json(doc, { status: 201 });
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
