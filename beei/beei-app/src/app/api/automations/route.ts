import { NextRequest, NextResponse } from "next/server";
import { getServerDatabases } from "@/lib/appwrite/server";
import { APPWRITE_CONFIG, COLLECTIONS } from "@/lib/appwrite/config";
import { Query, ID } from "node-appwrite";

const DB = APPWRITE_CONFIG.databaseId;
const COL = COLLECTIONS.AUTOMATIONS;

// GET /api/automations?userId=xxx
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

// POST /api/automations  { userId, name, trigger, action, agent }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, name, trigger, action, agent } = body;
    if (!userId || !name) return NextResponse.json({ error: "userId, name required" }, { status: 400 });

    const db = getServerDatabases();
    const doc = await db.createDocument(DB, COL, ID.unique(), {
      userId,
      name,
      description: body.description || "",
      trigger: trigger || "manual",
      action: action || "",
      agent: agent || "",
      enabled: true,
      lastRun: null,
      runs: 0,
    });
    return NextResponse.json(doc, { status: 201 });
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
