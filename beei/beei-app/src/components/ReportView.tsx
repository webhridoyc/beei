"use client";

import { useState, type ReactNode } from "react";
import {
  HiOutlineClipboardDocumentList,
  HiOutlineBeaker,
  HiOutlineRocketLaunch,
  HiOutlineFilm,
  HiOutlineLink,
  HiOutlineClipboard,
  HiOutlineCheck,
} from "react-icons/hi2";
import { SourceLink } from "@/components/ui/link-preview";

interface ReportResults {
  synthesis?: {
    executiveSummary: string[];
    detailedSections: { title: string; content: string; sources: string[] }[];
    methodology: string;
  };
  critic?: {
    insights: {
      text: string;
      confidenceScore: number;
      scoreBreakdown: {
        sources: number;
        authority: number;
        recency: number;
        consistency: number;
      };
      flags: string[];
    }[];
    overallQuality: number;
  };
  actions?: {
    actions: {
      action: string;
      timeframe: string;
      priority: string;
      expectedImpact: string;
      effort: string;
      evidenceRef: string;
    }[];
  };
  trends?: {
    trends: {
      trend: string;
      description: string;
      evidence: string[];
      sourceUrls: string[];
      magnitude: string;
    }[];
    summary: string;
  };
  sentiment?: {
    overall: string;
    distribution: { positive: number; neutral: number; negative: number };
    keyQuotes: { text: string; sentiment: string; sourceUrl: string }[];
    summary: string;
  };
  viralBlueprint?: {
    videoMeta: {
      title: string;
      platform: string;
      url: string;
      duration: number;
      views: number;
      likes: number;
      uploadDate: string;
      uploader: string;
      tags: string[];
    };
    hookAnalysis: {
      firstSentence: string;
      hookType: string;
      hookScore: number;
    };
    emotionalTriggers: string[];
    pacingAnalysis: {
      wordsPerMinute: number;
      avgSceneDuration: number;
      pacingRating: string;
    };
    viralFactors: { factor: string; evidence: string; impactScore: number }[];
    contentBlueprint: {
      structure: string[];
      targetDuration: number;
      keyKeywords: string[];
      recommendedTone: string;
      scriptOutline: string;
    };
  };
  totalTokens?: number;
  durationMs?: number;
}

type Tab = "summary" | "insights" | "actions" | "viral" | "sources";

function ScoreBadge({ score, size = "sm" }: { score: number; size?: "sm" | "lg" }) {
  const color =
    score >= 80
      ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
      : score >= 50
        ? "text-amber-400 bg-amber-500/10 border-amber-500/20"
        : "text-red-400 bg-red-500/10 border-red-500/20";
  const sizeClass = size === "lg" ? "px-3 py-1 text-sm font-semibold" : "px-2 py-0.5 text-xs";
  return (
    <span className={`inline-flex items-center gap-1 font-mono rounded-full border ${color} ${sizeClass}`}>
      {score}
    </span>
  );
}

function SentimentBar({ positive, neutral, negative }: { positive: number; neutral: number; negative: number }) {
  return (
    <div className="flex h-2 rounded-full overflow-hidden bg-zinc-800">
      {positive > 0 && (
        <div className="bg-emerald-500 transition-all duration-500" style={{ width: `${positive}%` }} />
      )}
      {neutral > 0 && (
        <div className="bg-zinc-500 transition-all duration-500" style={{ width: `${neutral}%` }} />
      )}
      {negative > 0 && (
        <div className="bg-red-500 transition-all duration-500" style={{ width: `${negative}%` }} />
      )}
    </div>
  );
}

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium rounded-md border border-zinc-800/50 text-zinc-500 hover:text-amber-400 hover:border-amber-500/25 hover:bg-amber-500/5 transition-all duration-200"
      title={label}
    >
      {copied ? (
        <>
          <HiOutlineCheck className="w-3 h-3 text-emerald-400" />
          <span className="text-emerald-400">Copied</span>
        </>
      ) : (
        <>
          <HiOutlineClipboard className="w-3 h-3" />
          {label}
        </>
      )}
    </button>
  );
}

export function ReportView({ results }: { results: ReportResults }) {
  const [tab, setTab] = useState<Tab>("summary");

  const tabs: { key: Tab; label: string; icon: ReactNode }[] = [
    { key: "summary", label: "Summary", icon: <HiOutlineClipboardDocumentList className="w-4 h-4" /> },
    { key: "insights", label: "Insights", icon: <HiOutlineBeaker className="w-4 h-4" /> },
    { key: "actions", label: "Actions", icon: <HiOutlineRocketLaunch className="w-4 h-4" /> },
    ...(results.viralBlueprint ? [{ key: "viral" as Tab, label: "Viral", icon: <HiOutlineFilm className="w-4 h-4" /> }] : []),
    { key: "sources", label: "Sources", icon: <HiOutlineLink className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Quality + Meta Bar */}
      {results.critic && (
        <div className="flex items-center gap-3 px-4 py-3 glass rounded-2xl border border-zinc-800/30">
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-600">Quality</span>
            <ScoreBadge score={results.critic.overallQuality} size="lg" />
          </div>
          <div className="flex-1" />
          {results.totalTokens && (
            <div className="flex items-center gap-2 text-[11px] text-zinc-600">
              <span className="font-mono">{results.totalTokens.toLocaleString()} tokens</span>
              {results.durationMs && (
                <>
                  <span className="text-zinc-800">·</span>
                  <span className="font-mono">{(results.durationMs / 1000).toFixed(0)}s</span>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-0.5 glass p-1 rounded-xl border border-zinc-800/25">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg transition-all duration-200 ${
              tab === t.key
                ? "bg-amber-500/12 text-amber-400 border border-amber-500/15 shadow-sm shadow-amber-500/5"
                : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/20 border border-transparent"
            }`}
          >
            <span className="text-sm hidden sm:inline">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: Summary */}
      {tab === "summary" && (
        <div className="space-y-4">
          {/* Executive Summary */}
          {results.synthesis && (
            <div className="p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/30">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
                  Executive Summary
                </h3>
                <CopyButton text={results.synthesis.executiveSummary.join("\n\n")} label="Copy" />
              </div>
              <div className="space-y-2.5">
                {results.synthesis.executiveSummary.map((item, i) => (
                  <div key={i} className="flex gap-2.5 text-sm text-zinc-300 leading-relaxed">
                    <span className="text-amber-500/60 mt-1 shrink-0">&#9656;</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Trends */}
          {results.trends && (
            <div className="p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/30">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
                  Trends
                </h3>
                <CopyButton
                  text={results.trends.trends.map((t) => `${t.trend} (${t.magnitude}): ${t.description}`).join("\n")}
                  label="Copy"
                />
              </div>
              {results.trends.summary && (
                <p className="text-sm text-zinc-500 mb-3">{results.trends.summary}</p>
              )}
              <div className="grid gap-2">
                {results.trends.trends.map((t, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 bg-zinc-800/30 rounded-lg">
                    <div
                      className={`shrink-0 mt-0.5 w-2 h-2 rounded-full ${
                        t.magnitude === "rising"
                          ? "bg-emerald-400"
                          : t.magnitude === "declining"
                            ? "bg-red-400"
                            : "bg-zinc-500"
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-zinc-200">{t.trend}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                            t.magnitude === "rising"
                              ? "bg-emerald-500/10 text-emerald-400"
                              : t.magnitude === "declining"
                                ? "bg-red-500/10 text-red-400"
                                : "bg-zinc-800 text-zinc-500"
                          }`}
                        >
                          {t.magnitude}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 mt-1">{t.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sentiment */}
          {results.sentiment && (
            <div className="p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/30">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
                  Sentiment
                </h3>
                <CopyButton
                  text={`Overall: ${results.sentiment.overall}\nPositive: ${results.sentiment.distribution.positive}% | Neutral: ${results.sentiment.distribution.neutral}% | Negative: ${results.sentiment.distribution.negative}%\n${results.sentiment.summary || ""}`}
                  label="Copy"
                />
              </div>
              <SentimentBar {...results.sentiment.distribution} />
              <div className="flex gap-4 mt-3">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-xs text-zinc-400">
                    Positive {results.sentiment.distribution.positive}%
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-zinc-500" />
                  <span className="text-xs text-zinc-400">
                    Neutral {results.sentiment.distribution.neutral}%
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="text-xs text-zinc-400">
                    Negative {results.sentiment.distribution.negative}%
                  </span>
                </div>
              </div>
              {results.sentiment.summary && (
                <p className="text-sm text-zinc-400 mt-3">{results.sentiment.summary}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB: Insights */}
      {tab === "insights" && (
        <div className="space-y-3">
          {results.synthesis?.detailedSections.map((section, i) => (
            <div key={i} className="p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/30">
              <h3 className="text-sm font-semibold text-zinc-200 mb-2">{section.title}</h3>
              <div className="text-sm text-zinc-400 whitespace-pre-wrap leading-relaxed">
                {section.content}
              </div>
              {section.sources.length > 0 && (
                <div className="mt-3 pt-2 border-t border-zinc-800/40 flex flex-wrap gap-1.5">
                  {section.sources.map((src, j) => (
                    <SourceLink key={j} url={src} index={j} variant="badge" />
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Confidence Scores */}
          {results.critic && results.critic.insights.length > 0 && (
            <div className="p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/30">
              <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-3">
                Confidence Scores
              </h3>
              <div className="space-y-2">
                {results.critic.insights.map((insight, i) => (
                  <div key={i} className="flex items-start gap-3 p-2.5 bg-zinc-800/20 rounded-lg">
                    <ScoreBadge score={insight.confidenceScore} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-zinc-300 leading-relaxed">{insight.text}</p>
                      {insight.flags.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {insight.flags.map((f, j) => (
                            <span key={j} className="text-[10px] text-red-400/70 bg-red-500/10 px-1.5 py-0.5 rounded">
                              {f}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {results.synthesis?.methodology && (
            <div className="p-3 bg-zinc-900/20 rounded-lg border border-zinc-800/20">
              <p className="text-xs text-zinc-600 italic">{results.synthesis.methodology}</p>
            </div>
          )}
        </div>
      )}

      {/* TAB: Actions */}
      {tab === "actions" && results.actions && (
        <div className="space-y-2.5">
          <div className="flex justify-end">
            <CopyButton
              text={results.actions.actions.map((a) => `[${a.priority.toUpperCase()}] ${a.action} — ${a.timeframe === "7d" ? "Next 7 days" : "Next 30 days"} (Effort: ${a.effort})`).join("\n")}
              label="Copy All"
            />
          </div>
          {results.actions.actions.map((action, i) => {
            const priorityConfig = {
              high: { bg: "bg-red-500/10 border-red-500/20", text: "text-red-400", dot: "bg-red-400" },
              medium: { bg: "bg-amber-500/10 border-amber-500/20", text: "text-amber-400", dot: "bg-amber-400" },
              low: { bg: "bg-zinc-800/50 border-zinc-700", text: "text-zinc-400", dot: "bg-zinc-500" },
            }[action.priority] ?? { bg: "bg-zinc-800/50 border-zinc-700", text: "text-zinc-400", dot: "bg-zinc-500" };

            return (
              <div key={i} className={`p-4 rounded-xl border ${priorityConfig.bg}`}>
                <div className="flex items-start gap-3">
                  <div className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${priorityConfig.dot}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-200 leading-relaxed">{action.action}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className={`text-[10px] font-medium uppercase tracking-wide ${priorityConfig.text}`}>
                        {action.priority}
                      </span>
                      <span className="text-zinc-700">·</span>
                      <span className="text-[11px] text-zinc-500">
                        {action.timeframe === "7d" ? "Next 7 days" : "Next 30 days"}
                      </span>
                      <span className="text-zinc-700">·</span>
                      <span className="text-[11px] text-zinc-500">Effort: {action.effort}</span>
                    </div>
                    {action.expectedImpact && (
                      <p className="text-xs text-emerald-400/60 mt-2">
                        Impact: {action.expectedImpact}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB: Viral Blueprint */}
      {tab === "viral" && results.viralBlueprint && (
        <div className="space-y-4">
          {/* Video Meta */}
          <div className="p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/30">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                <HiOutlineFilm className="w-5 h-5 text-amber-400" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-zinc-200 leading-snug">
                  {results.viralBlueprint.videoMeta.title}
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {results.viralBlueprint.videoMeta.uploader} · {results.viralBlueprint.videoMeta.platform}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: "Views", value: results.viralBlueprint.videoMeta.views >= 1_000_000 ? `${(results.viralBlueprint.videoMeta.views / 1_000_000).toFixed(1)}M` : results.viralBlueprint.videoMeta.views >= 1_000 ? `${(results.viralBlueprint.videoMeta.views / 1_000).toFixed(1)}K` : String(results.viralBlueprint.videoMeta.views) },
                { label: "Likes", value: results.viralBlueprint.videoMeta.likes >= 1_000 ? `${(results.viralBlueprint.videoMeta.likes / 1_000).toFixed(1)}K` : String(results.viralBlueprint.videoMeta.likes) },
                { label: "Duration", value: `${Math.floor(results.viralBlueprint.videoMeta.duration / 60)}:${String(results.viralBlueprint.videoMeta.duration % 60).padStart(2, "0")}` },
                { label: "Published", value: results.viralBlueprint.videoMeta.uploadDate },
              ].map((stat, i) => (
                <div key={i} className="text-center p-2 bg-zinc-800/30 rounded-lg">
                  <div className="text-sm font-bold text-zinc-200">{stat.value}</div>
                  <div className="text-[10px] text-zinc-600">{stat.label}</div>
                </div>
              ))}
            </div>
            {results.viralBlueprint.videoMeta.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-3">
                {results.viralBlueprint.videoMeta.tags.slice(0, 8).map((tag, i) => (
                  <span key={i} className="text-[10px] px-2 py-0.5 bg-zinc-800/50 text-zinc-500 rounded-full">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Hook Analysis */}
          <div className="p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/30">
            <div className="flex items-center gap-2 mb-3">
              <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Hook Analysis</h3>
              <ScoreBadge score={results.viralBlueprint.hookAnalysis.hookScore} />
              <span className="text-[10px] px-1.5 py-0.5 bg-amber-500/10 text-amber-400/70 rounded-full">
                {results.viralBlueprint.hookAnalysis.hookType}
              </span>
            </div>
            <p className="text-sm text-zinc-300 italic bg-zinc-800/20 p-3 rounded-lg border-l-2 border-amber-500/30">
              &ldquo;{results.viralBlueprint.hookAnalysis.firstSentence}&rdquo;
            </p>
          </div>

          {/* Emotional Triggers + Pacing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/30">
              <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-3">Emotional Triggers</h3>
              <div className="flex flex-wrap gap-1.5">
                {results.viralBlueprint.emotionalTriggers.map((trigger, i) => (
                  <span key={i} className="text-xs px-2.5 py-1 bg-amber-500/8 text-amber-300/80 rounded-full border border-amber-500/15">
                    {trigger}
                  </span>
                ))}
              </div>
            </div>
            <div className="p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/30">
              <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-3">Pacing</h3>
              <div className="space-y-2">
                {[
                  { label: "Words/min", value: String(results.viralBlueprint.pacingAnalysis.wordsPerMinute) },
                  { label: "Avg scene", value: `${results.viralBlueprint.pacingAnalysis.avgSceneDuration}s` },
                  { label: "Rating", value: results.viralBlueprint.pacingAnalysis.pacingRating },
                ].map((row, i) => (
                  <div key={i} className="flex justify-between text-xs">
                    <span className="text-zinc-500">{row.label}</span>
                    <span className="text-zinc-300 font-mono">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Viral Factors */}
          <div className="p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/30">
            <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-3">Viral Factors</h3>
            <div className="space-y-2">
              {results.viralBlueprint.viralFactors.map((factor, i) => (
                <div key={i} className="flex items-start gap-3 p-2.5 bg-zinc-800/20 rounded-lg">
                  <ScoreBadge score={factor.impactScore} />
                  <div>
                    <p className="text-sm font-medium text-zinc-200">{factor.factor}</p>
                    <p className="text-xs text-zinc-500 mt-0.5">{factor.evidence}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Content Blueprint */}
          <div className="p-4 bg-zinc-900/40 rounded-xl border border-amber-500/20">
            <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-4">
              Content Blueprint — How to Recreate
            </h3>
            <div className="space-y-4">
              {/* Structure flow */}
              <div>
                <h4 className="text-[10px] font-semibold text-zinc-600 uppercase tracking-wide mb-2">Structure</h4>
                <div className="flex flex-wrap items-center gap-1">
                  {results.viralBlueprint.contentBlueprint.structure.map((step, i) => (
                    <div key={i} className="flex items-center gap-1">
                      <span className="text-xs px-2 py-1 bg-amber-500/10 text-amber-300/80 rounded-md">
                        {step}
                      </span>
                      {i < results.viralBlueprint!.contentBlueprint.structure.length - 1 && (
                        <span className="text-zinc-700 text-xs">→</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Meta */}
              <div className="flex gap-4 text-xs">
                <div>
                  <span className="text-zinc-600">Duration: </span>
                  <span className="text-zinc-300">
                    {Math.floor(results.viralBlueprint.contentBlueprint.targetDuration / 60)}:{String(results.viralBlueprint.contentBlueprint.targetDuration % 60).padStart(2, "0")}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-600">Tone: </span>
                  <span className="text-zinc-300">{results.viralBlueprint.contentBlueprint.recommendedTone}</span>
                </div>
              </div>

              {/* Keywords */}
              <div>
                <h4 className="text-[10px] font-semibold text-zinc-600 uppercase tracking-wide mb-1.5">Keywords</h4>
                <div className="flex flex-wrap gap-1">
                  {results.viralBlueprint.contentBlueprint.keyKeywords.map((kw, i) => (
                    <span key={i} className="text-[11px] px-2 py-0.5 bg-zinc-800/50 text-zinc-400 rounded-full">
                      {kw}
                    </span>
                  ))}
                </div>
              </div>

              {/* Script */}
              <div>
                <h4 className="text-[10px] font-semibold text-zinc-600 uppercase tracking-wide mb-1.5">Script Outline</h4>
                <div className="p-3 bg-zinc-800/30 rounded-lg text-sm text-zinc-400 whitespace-pre-wrap leading-relaxed">
                  {results.viralBlueprint.contentBlueprint.scriptOutline}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: Sources */}
      {tab === "sources" && (
        <div className="space-y-3">
          {results.sentiment?.keyQuotes && results.sentiment.keyQuotes.length > 0 && (
            <div className="p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/30">
              <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-3">Key Quotes</h3>
              <div className="space-y-2">
                {results.sentiment.keyQuotes.map((q, i) => (
                  <div key={i} className="p-3 bg-zinc-800/20 rounded-lg border-l-2 border-zinc-700">
                    <p className="text-sm text-zinc-300 italic leading-relaxed">&ldquo;{q.text}&rdquo;</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span
                        className={`text-[10px] font-medium ${
                          q.sentiment === "positive" ? "text-emerald-400" : q.sentiment === "negative" ? "text-red-400" : "text-zinc-500"
                        }`}
                      >
                        {q.sentiment}
                      </span>
                      <SourceLink url={q.sourceUrl} variant="inline" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {results.synthesis?.detailedSections && (
            <div className="p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/30">
              <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-3">All Sources</h3>
              <div className="space-y-1.5">
                {Array.from(
                  new Set(results.synthesis.detailedSections.flatMap((s) => s.sources))
                ).map((url, i) => (
                  <SourceLink key={i} url={url} index={i} variant="full" />
                ))}
              </div>
            </div>
          )}

          {results.trends?.trends && (
            <div className="p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/30">
              <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-3">Trend Sources</h3>
              <div className="space-y-1.5">
                {Array.from(
                  new Set(results.trends.trends.flatMap((t) => t.sourceUrls))
                ).map((url, i) => (
                  <SourceLink key={i} url={url} index={i} variant="full" />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
