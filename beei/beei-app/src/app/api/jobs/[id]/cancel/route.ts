import { NextRequest, NextResponse } from "next/server";
import { getJob, updateJobStatus, notifySubscribers } from "@/lib/store/jobs";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const job = getJob(id);

  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  if (job.status === "completed" || job.status === "failed" || job.status === "cancelled") {
    return NextResponse.json(
      { error: `Job already ${job.status}` },
      { status: 400 }
    );
  }

  updateJobStatus(id, "cancelled");
  notifySubscribers(id, {
    jobId: id,
    agent: "engine",
    status: "cancelled",
    detail: "Job cancelled by user",
    timestamp: new Date().toISOString(),
  });

  return NextResponse.json({ id, status: "cancelled" });
}
