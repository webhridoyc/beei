import { NextRequest, NextResponse } from "next/server";
import { getServerDatabases } from "@/lib/appwrite/server";
import { APPWRITE_CONFIG, COLLECTIONS } from "@/lib/appwrite/config";
import { Query, ID } from "node-appwrite";

const DB = APPWRITE_CONFIG.databaseId;
const COL = COLLECTIONS.USER_SETTINGS;

// GET /api/settings?userId=xxx
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get("userId");
  if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

  try {
    const db = getServerDatabases();
    const res = await db.listDocuments(DB, COL, [
      Query.equal("userId", userId),
      Query.limit(1),
    ]);
    if (res.documents.length === 0) {
      // Return defaults
      return NextResponse.json({
        userId,
        displayName: "",
        company: "",
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        language: "en",
        theme: "dark",
        notifications: JSON.stringify({ email: true, push: true, sms: false, digest: "daily" }),
      });
    }
    return NextResponse.json(res.documents[0]);
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/settings  { userId, ...fields }  — upsert
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId } = body;
    if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

    const db = getServerDatabases();
    const existing = await db.listDocuments(DB, COL, [
      Query.equal("userId", userId),
      Query.limit(1),
    ]);

    const allowed = ["displayName", "company", "timezone", "language", "theme", "notifications"];
    const data: Record<string, unknown> = { userId };
    for (const k of allowed) if (body[k] !== undefined) data[k] = body[k];

    let doc;
    if (existing.documents.length > 0) {
      const { userId: _u, ...updateData } = data;
      doc = await db.updateDocument(DB, COL, existing.documents[0].$id, updateData);
    } else {
      // Defaults for missing fields
      if (!data.timezone) data.timezone = "UTC";
      if (!data.language) data.language = "en";
      if (!data.theme) data.theme = "dark";
      if (!data.notifications)
        data.notifications = JSON.stringify({ email: true, push: true, sms: false, digest: "daily" });
      doc = await db.createDocument(DB, COL, ID.unique(), data);
    }

    return NextResponse.json(doc);
  } catch (e: unknown) {
    const err = e as { message?: string };
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
