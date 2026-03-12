"use client";

import { useEffect, useState } from "react";
import {
  HiOutlineClock,
  HiOutlineXMark,
  HiOutlineChatBubbleLeftRight,
} from "react-icons/hi2";

interface JobSummary {
  id: string;
  query: string;
  mode: string;
  status: string;
  createdAt: string;
  completedAt: string | null;
  error: string | null;
  hasResults: boolean;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function HistoryPanel({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (jobId: string) => void;
}) {
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/jobs")
      .then((r) => r.json())
      .then(setJobs)
      .catch(() => setJobs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="w-72 shrink-0 bg-zinc-950/95 border-r border-zinc-800/40 flex flex-col animate-slide-left relative">
      {/* Subtle gradient accent on right edge */}
      <div className="absolute top-0 right-0 bottom-0 w-px bg-gradient-to-b from-amber-500/20 via-transparent to-amber-500/10" />

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800/30">
        <div className="flex items-center gap-2">
          <HiOutlineClock className="w-4 h-4 text-zinc-600" />
          <h2 className="text-sm font-semibold text-zinc-300">History</h2>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800/50 transition-all duration-200"
        >
          <HiOutlineXMark className="w-4 h-4" />
        </button>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5">
        {loading && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-5 h-5 border-2 border-zinc-800 border-t-amber-500 rounded-full animate-spin" />
            <span className="text-[11px] text-zinc-700">Loading history...</span>
          </div>
        )}

        {!loading && jobs.length === 0 && (
          <div className="text-center py-16">
            <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800/50 flex items-center justify-center mx-auto mb-3">
              <HiOutlineChatBubbleLeftRight className="w-5 h-5 text-zinc-700" />
            </div>
            <p className="text-xs text-zinc-600">No analyses yet</p>
            <p className="text-[10px] text-zinc-700 mt-1">Start your first query above</p>
          </div>
        )}

        {jobs.map((job) => (
          <button
            key={job.id}
            onClick={() => onSelect(job.id)}
            className="w-full text-left px-3 py-3 rounded-xl hover:bg-zinc-800/30 transition-all duration-200 group border border-transparent hover:border-zinc-800/40"
          >
            <p className="text-sm text-zinc-400 line-clamp-2 leading-snug group-hover:text-zinc-200 transition-colors">
              {job.query}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <div
                className={`w-1.5 h-1.5 rounded-full ${
                  job.status === "completed"
                    ? "bg-emerald-400"
                    : job.status === "failed"
                      ? "bg-red-400"
                      : "bg-amber-400 animate-pulse"
                }`}
              />
              <span className="text-[10px] text-zinc-600 font-medium">
                {timeAgo(job.createdAt)}
              </span>
              {job.status === "completed" && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500/60 ml-auto">done</span>
              )}
              {job.status === "failed" && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/10 text-red-400/60 ml-auto">failed</span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
