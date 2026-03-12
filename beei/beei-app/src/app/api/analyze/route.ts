import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { runBeeiEngine } from "@/lib/beei/engine";
import type { AgentEvent } from "@/lib/beei/schemas";
import type { MemoryTurn } from "@/lib/beei/memory";
import {
  createJob,
  updateJobStatus,
  addJobEvent,
  setJobResults,
  setJobError,
  notifySubscribers,
} from "@/lib/store/jobs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const query = body.query?.trim();
    const mode = body.mode ?? "general";
    const conversationHistory: MemoryTurn[] = body.conversationHistory ?? [];

    if (!query || typeof query !== "string" || query.length > 2000) {
      return NextResponse.json(
        { error: "Query is required (max 2000 characters)" },
        { status: 400 }
      );
    }

    const jobId = uuidv4();
    createJob(jobId, query, mode);

    // Run engine asynchronously (fire and forget — SSE streams progress)
    runEngineAsync(jobId, query, conversationHistory);

    return NextResponse.json({ jobId, status: "queued" }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}

async function runEngineAsync(jobId: string, query: string, conversationHistory: MemoryTurn[]) {
  const emitEvent = (event: AgentEvent) => {
    addJobEvent(jobId, event);
    notifySubscribers(jobId, event);
  };

  try {
    updateJobStatus(jobId, "planning");
    const results = await runBeeiEngine(jobId, query, emitEvent, conversationHistory);
    setJobResults(jobId, results);
    updateJobStatus(jobId, "completed");
    notifySubscribers(jobId, {
      jobId,
      agent: "engine",
      status: "completed",
      detail: "Analysis complete",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown engine error";
    setJobError(jobId, message);
    updateJobStatus(jobId, "failed");
    notifySubscribers(jobId, {
      jobId,
      agent: "engine",
      status: "failed",
      detail: message,
      timestamp: new Date().toISOString(),
    });
  }
}
