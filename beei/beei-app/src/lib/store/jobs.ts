import type { AgentEvent, JobStatus } from "../beei/schemas";
import type { EngineResult } from "../beei/engine";

/** In-memory job store for MVP (replaces Supabase until configured) */

export interface StoredJob {
  id: string;
  query: string;
  mode: string;
  status: JobStatus;
  events: AgentEvent[];
  results: EngineResult | null;
  error: string | null;
  createdAt: string;
  completedAt: string | null;
}

// Use globalThis to ensure singleton across Turbopack route workers
const globalStore = globalThis as unknown as {
  __beei_jobs?: Map<string, StoredJob>;
  __beei_subscribers?: Map<string, Set<Subscriber>>;
};

if (!globalStore.__beei_jobs) {
  globalStore.__beei_jobs = new Map<string, StoredJob>();
}
if (!globalStore.__beei_subscribers) {
  globalStore.__beei_subscribers = new Map<string, Set<Subscriber>>();
}

const jobs = globalStore.__beei_jobs;
type Subscriber = (event: AgentEvent) => void;
const subscribers = globalStore.__beei_subscribers;

export function createJob(id: string, query: string, mode: string): StoredJob {
  const job: StoredJob = {
    id,
    query,
    mode,
    status: "queued",
    events: [],
    results: null,
    error: null,
    createdAt: new Date().toISOString(),
    completedAt: null,
  };
  jobs.set(id, job);
  return job;
}

export function getJob(id: string): StoredJob | undefined {
  return jobs.get(id);
}

export function updateJobStatus(id: string, status: JobStatus): void {
  const job = jobs.get(id);
  if (job) {
    job.status = status;
    if (status === "completed" || status === "failed" || status === "cancelled") {
      job.completedAt = new Date().toISOString();
    }
  }
}

export function addJobEvent(id: string, event: AgentEvent): void {
  const job = jobs.get(id);
  if (job) {
    job.events.push(event);
  }
}

export function setJobResults(id: string, results: EngineResult): void {
  const job = jobs.get(id);
  if (job) {
    job.results = results;
  }
}

export function setJobError(id: string, error: string): void {
  const job = jobs.get(id);
  if (job) {
    job.error = error;
  }
}

export function getAllJobs(): StoredJob[] {
  return Array.from(jobs.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function deleteJob(id: string): boolean {
  return jobs.delete(id);
}

// ── SSE Subscriber Registry ─────────────────────────

export function subscribeToJob(jobId: string, callback: Subscriber): () => void {
  if (!subscribers.has(jobId)) {
    subscribers.set(jobId, new Set());
  }
  subscribers.get(jobId)!.add(callback);

  return () => {
    subscribers.get(jobId)?.delete(callback);
    if (subscribers.get(jobId)?.size === 0) {
      subscribers.delete(jobId);
    }
  };
}

export function notifySubscribers(jobId: string, event: AgentEvent): void {
  subscribers.get(jobId)?.forEach((cb) => cb(event));
}
