import { NextRequest, NextResponse } from "next/server";
import { getServerDatabases } from "@/lib/appwrite/server";
import { APPWRITE_CONFIG, COLLECTIONS } from "@/lib/appwrite/config";
import { Query, ID } from "node-appwrite";

const DB = APPWRITE_CONFIG.databaseId;
const COL = COLLECTIONS.TEAM_MEMBERS;

// GET /api/team?ownerId=xxx
export async function GET(req: NextRequest) {
  const ownerId = req.nextUrl.searchParams.get("ownerId");
  if (!ownerId) return NextResponse.json({ error: "ownerId required" }, { status: 400 });

  try {
    const db = getServerDatabases();
    const res = await db.listDocuments(DB, COL, [
      Query.equal("ownerId", ownerId),
      Query.orderDesc("$createdAt"),
      Query.limit(50),
    ]);
    return NextResponse.json(res.documents);
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/team  { ownerId, name, email, role }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { ownerId, name, email, role } = body;
    if (!ownerId || !email) return NextResponse.json({ error: "ownerId, email required" }, { status: 400 });

    const db = getServerDatabases();
    const doc = await db.createDocument(DB, COL, ID.unique(), {
      ownerId,
      name: name || email.split("@")[0],
      email,
      role: role || "viewer",
      avatar: (name || email)[0]?.toUpperCase() || "?",
      status: "invited",
      lastActive: null,
    });
    return NextResponse.json(doc, { status: 201 });
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
