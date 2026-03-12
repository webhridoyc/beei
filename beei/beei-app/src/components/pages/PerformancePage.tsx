"use client";

import { useState } from "react";
import {
  HiOutlineChartBar,
  HiOutlineArrowTrendingUp,
  HiOutlineArrowTrendingDown,
  HiOutlineClock,
  HiOutlineChatBubbleLeftRight,
  HiOutlineBolt,
  HiOutlineSparkles,
  HiOutlineCalendarDays,
} from "react-icons/hi2";

const METRICS = [
  { label: "Total Queries", value: "1,284", change: "+12.3%", up: true, icon: HiOutlineChatBubbleLeftRight },
  { label: "Avg Response Time", value: "2.4s", change: "-18%", up: true, icon: HiOutlineClock },
  { label: "Agent Accuracy", value: "94.7%", change: "+3.1%", up: true, icon: HiOutlineSparkles },
  { label: "Active Sessions", value: "38", change: "+5", up: true, icon: HiOutlineBolt },
];

const AGENT_STATS = [
  { name: "Research Agent", queries: 412, accuracy: 96.2, avgTime: "3.1s", bar: 96 },
  { name: "Social Agent", queries: 289, accuracy: 91.5, avgTime: "2.8s", bar: 91 },
  { name: "Video Agent", queries: 178, accuracy: 93.8, avgTime: "4.2s", bar: 93 },
  { name: "Competitor Agent", queries: 156, accuracy: 95.1, avgTime: "3.5s", bar: 95 },
  { name: "Market Agent", queries: 134, accuracy: 92.4, avgTime: "2.9s", bar: 92 },
  { name: "Auto Agent", queries: 115, accuracy: 97.0, avgTime: "2.1s", bar: 97 },
];

const RECENT_ACTIVITY = [
  { query: "Analyze competitor pricing strategy", agent: "Competitor", time: "2m ago", status: "completed" },
  { query: "Social media sentiment for Q4 launch", agent: "Social", time: "8m ago", status: "completed" },
  { query: "Video ad performance breakdown", agent: "Video", time: "15m ago", status: "completed" },
  { query: "Market trends in SaaS B2B", agent: "Market", time: "32m ago", status: "completed" },
  { query: "Research latest AI papers on RAG", agent: "Research", time: "1h ago", status: "completed" },
];

const PERIODS = ["24h", "7d", "30d", "90d"] as const;

export default function PerformancePage() {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("7d");

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-xl font-bold text-zinc-100 flex items-center gap-2.5">
              <HiOutlineChartBar className="w-5 h-5 text-amber-400" />
              Performance
            </h1>
            <p className="text-sm text-zinc-500 mt-1">Monitor your swarm agents&apos; efficiency and usage analytics.</p>
          </div>
          <div className="flex items-center gap-1 p-0.5 bg-zinc-800/60 rounded-lg border border-zinc-700/40">
            {PERIODS.map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                  period === p
                    ? "bg-amber-500/15 text-amber-400 border border-amber-500/20"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Metric cards */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          {METRICS.map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.label} className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl p-4 hover:border-zinc-700/60 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <div className="p-2 rounded-lg bg-zinc-800/60">
                    <Icon className="w-4 h-4 text-zinc-400" />
                  </div>
                  <span className={`text-xs font-medium flex items-center gap-1 ${m.up ? "text-emerald-400" : "text-red-400"}`}>
                    {m.up ? <HiOutlineArrowTrendingUp className="w-3.5 h-3.5" /> : <HiOutlineArrowTrendingDown className="w-3.5 h-3.5" />}
                    {m.change}
                  </span>
                </div>
                <p className="text-2xl font-bold text-zinc-100">{m.value}</p>
                <p className="text-xs text-zinc-500 mt-1">{m.label}</p>
              </div>
            );
          })}
        </div>

        {/* Two column layout */}
        <div className="grid grid-cols-5 gap-6">
          {/* Agent Performance Table */}
          <div className="col-span-3 bg-zinc-900/60 border border-zinc-800/50 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-800/40">
              <h2 className="text-sm font-semibold text-zinc-200">Agent Performance</h2>
              <p className="text-xs text-zinc-600 mt-0.5">Accuracy & throughput per agent</p>
            </div>
            <div className="divide-y divide-zinc-800/30">
              {AGENT_STATS.map((agent) => (
                <div key={agent.name} className="flex items-center gap-4 px-5 py-3.5 hover:bg-zinc-800/20 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-200">{agent.name}</p>
                    <p className="text-[11px] text-zinc-600">{agent.queries} queries · {agent.avgTime} avg</p>
                  </div>
                  <div className="w-[120px]">
                    <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-amber-500/70 to-amber-400" style={{ width: `${agent.bar}%` }} />
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-zinc-200 w-[52px] text-right">{agent.accuracy}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="col-span-2 bg-zinc-900/60 border border-zinc-800/50 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-800/40">
              <h2 className="text-sm font-semibold text-zinc-200">Recent Activity</h2>
              <p className="text-xs text-zinc-600 mt-0.5">Latest completed queries</p>
            </div>
            <div className="divide-y divide-zinc-800/30">
              {RECENT_ACTIVITY.map((a, i) => (
                <div key={i} className="px-5 py-3.5 hover:bg-zinc-800/20 transition-colors">
                  <p className="text-sm text-zinc-300 truncate">{a.query}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/15 font-medium">{a.agent}</span>
                    <span className="text-[11px] text-zinc-600">{a.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Activity chart placeholder */}
        <div className="mt-6 bg-zinc-900/60 border border-zinc-800/50 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-zinc-200">Query Volume</h2>
              <p className="text-xs text-zinc-600 mt-0.5">Queries over time</p>
            </div>
            <HiOutlineCalendarDays className="w-4 h-4 text-zinc-600" />
          </div>
          <div className="h-[160px] flex items-end gap-1.5">
            {Array.from({ length: 28 }, (_, i) => {
              const h = 20 + Math.random() * 80;
              return (
                <div key={i} className="flex-1 group relative">
                  <div
                    className="w-full rounded-t bg-gradient-to-t from-amber-500/30 to-amber-400/50 group-hover:from-amber-500/50 group-hover:to-amber-400/70 transition-colors"
                    style={{ height: `${h}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between mt-3 px-1">
            <span className="text-[10px] text-zinc-600">Mar 1</span>
            <span className="text-[10px] text-zinc-600">Mar 7</span>
            <span className="text-[10px] text-zinc-600">Mar 14</span>
            <span className="text-[10px] text-zinc-600">Mar 21</span>
            <span className="text-[10px] text-zinc-600">Mar 28</span>
          </div>
        </div>
      </div>
    </div>
  );
}
