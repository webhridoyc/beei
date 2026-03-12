import { NextResponse } from "next/server";
import { getAllJobs } from "@/lib/store/jobs";

export async function GET() {
  const jobs = getAllJobs().map((job) => ({
    id: job.id,
    query: job.query,
    mode: job.mode,
    status: job.status,
    createdAt: job.createdAt,
    completedAt: job.completedAt,
    error: job.error,
    hasResults: job.results !== null,
  }));

  return NextResponse.json(jobs);
}
