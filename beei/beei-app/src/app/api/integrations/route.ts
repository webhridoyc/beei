import { NextRequest, NextResponse } from "next/server";
import { getServerDatabases } from "@/lib/appwrite/server";
import { APPWRITE_CONFIG, COLLECTIONS } from "@/lib/appwrite/config";
import { Query, ID } from "node-appwrite";

const DB = APPWRITE_CONFIG.databaseId;
const COL = COLLECTIONS.INTEGRATIONS;

// GET /api/integrations?userId=xxx
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get("userId");
  if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

  try {
    const db = getServerDatabases();
    const res = await db.listDocuments(DB, COL, [
      Query.equal("userId", userId),
      Query.orderDesc("$createdAt"),
      Query.limit(100),
    ]);
    return NextResponse.json(res.documents);
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/integrations  { userId, name, provider, category }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, name, provider } = body;
    if (!userId || !name) return NextResponse.json({ error: "userId, name required" }, { status: 400 });

    const db = getServerDatabases();
    const doc = await db.createDocument(DB, COL, ID.unique(), {
      userId,
      name,
      provider: provider || name.toLowerCase(),
      status: "disconnected",
      category: body.category || "other",
      config: body.config || "{}",
    });
    return NextResponse.json(doc, { status: 201 });
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
