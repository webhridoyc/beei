import { NextRequest, NextResponse } from "next/server";
import { getJob } from "@/lib/store/jobs";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const job = getJob(id);

  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: job.id,
    query: job.query,
    mode: job.mode,
    status: job.status,
    events: job.events,
    results: job.results
      ? {
          synthesis: job.results.synthesis,
          critic: job.results.critic,
          actions: job.results.actions,
          trends: job.results.trends,
          sentiment: job.results.sentiment,
          viralBlueprint: job.results.viralBlueprint,
          totalTokens: job.results.totalTokens,
          durationMs: job.results.durationMs,
        }
      : null,
    error: job.error,
    createdAt: job.createdAt,
    completedAt: job.completedAt,
  });
}
