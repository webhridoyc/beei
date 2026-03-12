"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  HiOutlineMap,
  HiOutlineMagnifyingGlass,
  HiOutlineBeaker,
  HiOutlineBolt,
  HiOutlineShieldCheck,
  HiOutlineRocketLaunch,
  HiOutlineCheck,
  HiOutlineXMark,
} from "react-icons/hi2";

interface AgentEvent {
  jobId: string;
  agent: string;
  status: string;
  detail: string;
  timestamp: string;
}

const PIPELINE_STEPS: { id: string; label: string; icon: ReactNode; agents: readonly string[] }[] = [
  { id: "plan", label: "Planning analysis", icon: <HiOutlineMap className="w-3.5 h-3.5" />, agents: ["commander"] },
  { id: "gather", label: "Gathering data", icon: <HiOutlineMagnifyingGlass className="w-3.5 h-3.5" />, agents: ["scouts", "scout-search", "scout-web", "scout-social", "scout-competitor", "scout-video", "normalizer"] },
  { id: "analyze", label: "Analyzing findings", icon: <HiOutlineBeaker className="w-3.5 h-3.5" />, agents: ["analysts", "trend-analyst", "sentiment-analyst", "video-analyst"] },
  { id: "synthesize", label: "Synthesizing insights", icon: <HiOutlineBolt className="w-3.5 h-3.5" />, agents: ["synthesizer"] },
  { id: "verify", label: "Verifying quality", icon: <HiOutlineShieldCheck className="w-3.5 h-3.5" />, agents: ["critic"] },
  { id: "strategy", label: "Building strategy", icon: <HiOutlineRocketLaunch className="w-3.5 h-3.5" />, agents: ["strategist"] },
];

function getStepStatus(step: typeof PIPELINE_STEPS[number], events: AgentEvent[]): "pending" | "active" | "done" | "error" {
  const relevant = events.filter((e) =>
    step.agents.some((a) => e.agent === a || e.agent.startsWith(a))
  );
  if (relevant.length === 0) return "pending";
  if (relevant.some((e) => e.status === "failed")) return "error";
  if (relevant.some((e) => e.status === "done" || e.status === "completed")) return "done";
  if (relevant.some((e) => e.status === "running")) return "active";
  return "pending";
}

export function AnalysisProgress({ events }: { events: AgentEvent[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to latest step
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events]);

  // Build the visible step list — only show completed + current active (one at a time)
  const visibleSteps: { step: typeof PIPELINE_STEPS[number]; status: "done" | "active" | "error" }[] = [];
  for (const step of PIPELINE_STEPS) {
    const status = getStepStatus(step, events);
    if (status === "done") {
      visibleSteps.push({ step, status: "done" });
    } else if (status === "active") {
      visibleSteps.push({ step, status: "active" });
      break; // Only show up to the current active step
    } else if (status === "error") {
      visibleSteps.push({ step, status: "error" });
      break;
    } else {
      break; // Don't show pending steps
    }
  }

  if (visibleSteps.length === 0) {
    return (
      <div className="flex items-center gap-2.5 py-1">
        <div className="w-4 h-4 border-2 border-zinc-700 border-t-amber-500 rounded-full animate-spin" />
        <span className="text-sm text-zinc-400">Starting analysis...</span>
      </div>
    );
  }

  return (
    <div ref={scrollRef} className="space-y-0">
      {visibleSteps.map(({ step, status }, i) => (
        <div
          key={step.id}
          className="flex items-center gap-2.5 py-1.5 animate-fade-in"
          style={{ animationDelay: `${i * 0.1}s`, animationFillMode: "both" }}
        >
          {status === "done" ? (
            <HiOutlineCheck className="w-3.5 h-3.5 text-emerald-500/60 shrink-0" />
          ) : status === "error" ? (
            <HiOutlineXMark className="w-3.5 h-3.5 text-red-400 shrink-0" />
          ) : (
            <div className="w-3.5 h-3.5 border-2 border-zinc-700 border-t-amber-500 rounded-full animate-spin shrink-0" />
          )}
          <span className={`text-sm ${
            status === "done" ? "text-zinc-500" :
            status === "error" ? "text-red-400" :
            "text-zinc-200"
          }`}>
            {step.label}
          </span>
          {status === "done" && (
            <span className="text-zinc-700 text-sm shrink-0">{step.icon}</span>
          )}
        </div>
      ))}
    </div>
  );
}
