"use client";

import { useState } from "react";
import {
  HiOutlineXMark,
  HiOutlineDocumentText,
  HiOutlineClipboard,
  HiOutlineCheck,
  HiOutlineChevronDown,
  HiOutlineChevronRight,
  HiOutlineArrowsPointingOut,
  HiOutlineArrowsPointingIn,
} from "react-icons/hi2";
import { ReportView } from "./ReportView";

interface CanvasData {
  query: string;
  results: Record<string, unknown>;
  timestamp: string;
}

function CopyAll({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-zinc-800/50 text-zinc-500 hover:text-amber-400 hover:border-amber-500/25 hover:bg-amber-500/5 transition-all"
    >
      {copied ? <HiOutlineCheck className="w-3.5 h-3.5 text-emerald-400" /> : <HiOutlineClipboard className="w-3.5 h-3.5" />}
      {copied ? "Copied" : "Copy all"}
    </button>
  );
}

export default function ResearchCanvas({
  data,
  onClose,
}: {
  data: CanvasData;
  onClose: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [tocOpen, setTocOpen] = useState(true);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = data.results as any;

  // Build table of contents from available sections
  const sections: { id: string; label: string; available: boolean }[] = [
    { id: "overview", label: "Research Overview", available: true },
    { id: "summary", label: "Executive Summary", available: !!r?.synthesis },
    { id: "trends", label: "Trend Analysis", available: !!r?.trends },
    { id: "sentiment", label: "Sentiment Analysis", available: !!r?.sentiment },
    { id: "insights", label: "Detailed Insights", available: !!r?.synthesis?.detailedSections?.length },
    { id: "actions", label: "Action Plan", available: !!r?.actions },
    { id: "viral", label: "Viral Blueprint", available: !!r?.viralBlueprint },
    { id: "quality", label: "Quality & Confidence", available: !!r?.critic },
    { id: "sources", label: "Sources", available: !!r?.synthesis?.detailedSections?.length || !!r?.trends?.trends?.length },
  ];

  const availableSections = sections.filter((s) => s.available);

  const scrollToSection = (id: string) => {
    document.getElementById(`canvas-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Build full text for copy-all
  const fullText = [
    `# Research: ${data.query}`,
    `Date: ${new Date(data.timestamp).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`,
    "",
    r?.synthesis?.executiveSummary?.length
      ? `## Executive Summary\n${r.synthesis.executiveSummary.map((item: string) => `• ${item}`).join("\n")}`
      : "",
    r?.trends?.trends?.length
      ? `## Trends\n${r.trends.trends.map((t: { trend: string; magnitude: string; description: string }) => `• ${t.trend} (${t.magnitude}): ${t.description}`).join("\n")}`
      : "",
    r?.sentiment
      ? `## Sentiment\nOverall: ${r.sentiment.overall}\nPositive: ${r.sentiment.distribution.positive}% | Neutral: ${r.sentiment.distribution.neutral}% | Negative: ${r.sentiment.distribution.negative}%`
      : "",
    r?.actions?.actions?.length
      ? `## Actions\n${r.actions.actions.map((a: { priority: string; action: string }) => `[${a.priority}] ${a.action}`).join("\n")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  return (
    <div
      className={`${
        expanded ? "fixed inset-0 z-50" : "relative"
      } flex flex-col bg-zinc-950 border-l border-zinc-800/40 h-full`}
    >
      {/* Canvas Header */}
      <div className="shrink-0 border-b border-zinc-800/40 px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/15 flex items-center justify-center shrink-0">
            <HiOutlineDocumentText className="w-4 h-4 text-amber-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-zinc-200 truncate">{data.query}</h2>
            <p className="text-[10px] text-zinc-600">
              {new Date(data.timestamp).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
              {r?.totalTokens && ` · ${r.totalTokens.toLocaleString()} tokens`}
              {r?.durationMs && ` · ${(r.durationMs / 1000).toFixed(0)}s`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <CopyAll text={fullText} />
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-2 text-zinc-500 hover:text-zinc-300 rounded-lg hover:bg-zinc-800/50 transition-colors"
            title={expanded ? "Minimize" : "Expand"}
          >
            {expanded ? (
              <HiOutlineArrowsPointingIn className="w-4 h-4" />
            ) : (
              <HiOutlineArrowsPointingOut className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={onClose}
            className="p-2 text-zinc-500 hover:text-zinc-300 rounded-lg hover:bg-zinc-800/50 transition-colors"
          >
            <HiOutlineXMark className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Canvas Body — scrollable research paper */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-6 py-8 space-y-8">
          {/* ── Research Title Block ── */}
          <div id="canvas-overview" className="space-y-4">
            <div className="space-y-2">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-amber-500/60">
                Research Report
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-zinc-100 leading-tight">
                {data.query}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                <span>
                  📅{" "}
                  {new Date(data.timestamp).toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </span>
                {r?.critic?.overallQuality && (
                  <span className="flex items-center gap-1">
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-bold rounded ${
                        r.critic.overallQuality >= 80
                          ? "bg-emerald-500/10 text-emerald-400"
                          : r.critic.overallQuality >= 50
                            ? "bg-amber-500/10 text-amber-400"
                            : "bg-red-500/10 text-red-400"
                      }`}
                    >
                      Quality: {r.critic.overallQuality}/100
                    </span>
                  </span>
                )}
                {r?.totalTokens && <span>🔤 {r.totalTokens.toLocaleString()} tokens</span>}
                {r?.durationMs && <span>⏱️ {(r.durationMs / 1000).toFixed(0)}s</span>}
              </div>
            </div>
            <div className="h-px bg-zinc-800/60" />
          </div>

          {/* ── Table of Contents ── */}
          <div className="bg-zinc-900/40 rounded-xl border border-zinc-800/30 overflow-hidden">
            <button
              onClick={() => setTocOpen(!tocOpen)}
              className="w-full flex items-center gap-2 px-4 py-3 text-left hover:bg-zinc-800/20 transition-colors"
            >
              {tocOpen ? (
                <HiOutlineChevronDown className="w-4 h-4 text-zinc-500" />
              ) : (
                <HiOutlineChevronRight className="w-4 h-4 text-zinc-500" />
              )}
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                Table of Contents
              </span>
              <span className="text-[10px] text-zinc-600 ml-auto">{availableSections.length} sections</span>
            </button>
            {tocOpen && (
              <div className="px-4 pb-3 space-y-0.5">
                {availableSections.map((s, i) => (
                  <button
                    key={s.id}
                    onClick={() => scrollToSection(s.id)}
                    className="w-full flex items-center gap-3 px-3 py-1.5 text-sm text-zinc-400 hover:text-amber-400 rounded-lg hover:bg-zinc-800/30 transition-colors text-left"
                  >
                    <span className="text-[10px] text-zinc-600 font-mono w-4">{i + 1}.</span>
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Full ReportView embedded ── */}
          <div>
            <ReportView results={r} />
          </div>
        </div>
      </div>
    </div>
  );
}
