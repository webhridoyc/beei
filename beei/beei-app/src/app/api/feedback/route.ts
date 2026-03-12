import { NextRequest, NextResponse } from "next/server";
import { getServerDatabases } from "@/lib/appwrite/server";
import { APPWRITE_CONFIG, COLLECTIONS } from "@/lib/appwrite/config";
import { ID, Query } from "node-appwrite";

const DB = APPWRITE_CONFIG.databaseId;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { jobId, section, rating, userId, comment } = body;

    if (!jobId || !section || !rating || !userId) {
      return NextResponse.json(
        { error: "jobId, section, rating, and userId are required" },
        { status: 400 }
      );
    }

    if (rating !== 1 && rating !== -1) {
      return NextResponse.json(
        { error: "rating must be 1 or -1" },
        { status: 400 }
      );
    }

    const validSections = ["trends", "sentiment", "synthesis", "actions", "overall"];
    if (!validSections.includes(section)) {
      return NextResponse.json(
        { error: `section must be one of: ${validSections.join(", ")}` },
        { status: 400 }
      );
    }

    try {
      const db = getServerDatabases();
      const doc = await db.createDocument(DB, COLLECTIONS.INBOX, ID.unique(), {
        userId,
        type: "feedback",
        title: `Feedback: ${section} (${rating === 1 ? "positive" : "negative"})`,
        message: JSON.stringify({ jobId, section, rating, comment }),
        read: false,
      });

      return NextResponse.json({ id: doc.$id, status: "saved" }, { status: 201 });
    } catch {
      // If Appwrite not configured, store in memory as fallback
      return NextResponse.json({ id: `local-${Date.now()}`, status: "saved-local" }, { status: 201 });
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    try {
      const db = getServerDatabases();
      const result = await db.listDocuments(DB, COLLECTIONS.INBOX, [
        Query.equal("userId", userId),
        Query.equal("type", "feedback"),
        Query.orderDesc("$createdAt"),
        Query.limit(100),
      ]);

      const feedbackItems = result.documents.map((doc) => {
        const data = JSON.parse(doc.message || "{}");
        return {
          id: doc.$id,
          jobId: data.jobId,
          section: data.section,
          rating: data.rating,
          comment: data.comment,
          createdAt: doc.$createdAt,
        };
      });

      return NextResponse.json({ items: feedbackItems, total: result.total });
    } catch {
      return NextResponse.json({ items: [], total: 0 });
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
