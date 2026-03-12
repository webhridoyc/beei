"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../AuthProvider";
import {
  HiOutlineBolt,
  HiOutlinePlus,
  HiOutlinePlayCircle,
  HiOutlinePauseCircle,
  HiOutlineTrash,
  HiOutlinePencilSquare,
  HiOutlineClock,
  HiOutlineEllipsisHorizontal,
  HiOutlineBell,
  HiOutlineEnvelope,
  HiOutlineChartBar,
  HiOutlineGlobeAlt,
  HiOutlineExclamationTriangle,
} from "react-icons/hi2";

interface Automation {
  id: string;
  name: string;
  description: string;
  trigger: string;
  action: string;
  agent: string;
  enabled: boolean;
  lastRun: string;
  runs: number;
  icon: React.ComponentType<{ className?: string }>;
}

const INITIAL_AUTOMATIONS: Automation[] = [
  {
    id: "1", name: "Daily Competitor Check", description: "Monitor competitor pricing and feature changes every morning",
    trigger: "Schedule: Every day at 8:00 AM", action: "Run competitor analysis → Send Slack alert",
    agent: "Competitor", enabled: true, lastRun: "Today, 8:00 AM", runs: 142, icon: HiOutlineClock,
  },
  {
    id: "2", name: "Social Sentiment Alert", description: "Alert when brand sentiment drops below threshold",
    trigger: "Condition: Sentiment < 60%", action: "Run social analysis → Email report",
    agent: "Social", enabled: true, lastRun: "Yesterday, 3:14 PM", runs: 28, icon: HiOutlineExclamationTriangle,
  },
  {
    id: "3", name: "Weekly Market Report", description: "Generate comprehensive market trends report every Monday",
    trigger: "Schedule: Every Monday at 9:00 AM", action: "Run market research → Generate PDF → Email team",
    agent: "Market", enabled: true, lastRun: "Mar 10, 9:00 AM", runs: 52, icon: HiOutlineChartBar,
  },
  {
    id: "4", name: "New Mention Monitor", description: "Track brand mentions across web and social platforms",
    trigger: "Real-time: Brand mention detected", action: "Log mention → Notify inbox",
    agent: "Research", enabled: false, lastRun: "Mar 8, 11:42 AM", runs: 315, icon: HiOutlineGlobeAlt,
  },
  {
    id: "5", name: "Video Performance Digest", description: "Weekly summary of ad creative performance metrics",
    trigger: "Schedule: Every Friday at 5:00 PM", action: "Aggregate video stats → Send digest",
    agent: "Video", enabled: false, lastRun: "Mar 7, 5:00 PM", runs: 38, icon: HiOutlineBell,
  },
  {
    id: "6", name: "Lead Score Update", description: "Re-score leads based on latest engagement data",
    trigger: "Schedule: Every 6 hours", action: "Fetch CRM data → Update scores → Sync HubSpot",
    agent: "Market", enabled: true, lastRun: "2h ago", runs: 1089, icon: HiOutlineEnvelope,
  },
];

export default function AutomationPage() {
  const { userId } = useAuth();
  const [automations, setAutomations] = useState(INITIAL_AUTOMATIONS);
  const [menuId, setMenuId] = useState<string | null>(null);

  // Load from Appwrite
  useEffect(() => {
    fetch(`/api/automations?userId=${encodeURIComponent(userId)}`)
      .then((r) => r.ok ? r.json() : null)
      .then((docs) => {
        if (docs && docs.length > 0) {
          setAutomations(docs.map((d: Record<string, unknown>, i: number) => ({
            id: d.$id as string,
            name: d.name as string,
            description: (d.description as string) || "",
            trigger: (d.trigger as string) || "",
            action: (d.action as string) || "",
            agent: (d.agent as string) || "",
            enabled: d.enabled !== false,
            lastRun: d.lastRun ? new Date(d.lastRun as string).toLocaleString() : "Never",
            runs: (d.runs as number) || 0,
            icon: INITIAL_AUTOMATIONS[i % INITIAL_AUTOMATIONS.length]?.icon || HiOutlineBolt,
          })));
        }
      })
      .catch(() => {});
  }, [userId]);

  const activeCount = automations.filter((a) => a.enabled).length;
  const totalRuns = automations.reduce((sum, a) => sum + a.runs, 0);

  function toggle(id: string) {
    setAutomations((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
    const auto = automations.find((a) => a.id === id);
    if (auto) fetch(`/api/automations/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: !auto.enabled }) }).catch(() => {});
  }

  function remove(id: string) {
    setAutomations((prev) => prev.filter((a) => a.id !== id));
    setMenuId(null);
    fetch(`/api/automations/${id}`, { method: "DELETE" }).catch(() => {});
  }

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-zinc-100 flex items-center gap-2.5">
              <HiOutlineBolt className="w-5 h-5 text-amber-400" />
              Automation
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              {activeCount} active rules · {totalRuns.toLocaleString()} total runs
            </p>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/20 hover:bg-amber-500/25 transition-colors">
            <HiOutlinePlus className="w-4 h-4" />
            New Rule
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl p-4">
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Active Rules</p>
            <p className="text-2xl font-bold text-zinc-100 mt-1">{activeCount}</p>
          </div>
          <div className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl p-4">
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Total Runs</p>
            <p className="text-2xl font-bold text-zinc-100 mt-1">{totalRuns.toLocaleString()}</p>
          </div>
          <div className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl p-4">
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Success Rate</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">99.2%</p>
          </div>
        </div>

        {/* Automation list */}
        <div className="space-y-3">
          {automations.map((auto) => {
            const Icon = auto.icon;
            return (
              <div
                key={auto.id}
                className={`bg-zinc-900/60 border rounded-xl p-5 transition-colors ${
                  auto.enabled ? "border-zinc-800/50 hover:border-zinc-700/50" : "border-zinc-800/30 opacity-60"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className={`p-2.5 rounded-xl border ${auto.enabled ? "bg-amber-500/10 border-amber-500/20" : "bg-zinc-800/40 border-zinc-700/30"}`}>
                    <Icon className={`w-5 h-5 ${auto.enabled ? "text-amber-400" : "text-zinc-500"}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-semibold text-zinc-200">{auto.name}</h3>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded-full border font-medium ${
                        auto.enabled
                          ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                          : "text-zinc-500 bg-zinc-800/50 border-zinc-700/40"
                      }`}>
                        {auto.enabled ? "Active" : "Paused"}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-800/60 text-zinc-400 border border-zinc-700/40 font-medium">{auto.agent}</span>
                    </div>
                    <p className="text-xs text-zinc-500 mb-2">{auto.description}</p>
                    <div className="flex items-center gap-4 text-[11px]">
                      <span className="text-zinc-600"><span className="text-zinc-400 font-medium">Trigger:</span> {auto.trigger}</span>
                    </div>
                    <div className="flex items-center gap-4 text-[11px] mt-0.5">
                      <span className="text-zinc-600"><span className="text-zinc-400 font-medium">Action:</span> {auto.action}</span>
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-[11px] text-zinc-600">
                      <span>Last run: {auto.lastRun}</span>
                      <span>·</span>
                      <span>{auto.runs} runs</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => toggle(auto.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        auto.enabled
                          ? "text-amber-400 hover:bg-amber-500/10"
                          : "text-zinc-600 hover:text-emerald-400 hover:bg-emerald-500/10"
                      }`}
                      title={auto.enabled ? "Pause" : "Enable"}
                    >
                      {auto.enabled ? <HiOutlinePauseCircle className="w-5 h-5" /> : <HiOutlinePlayCircle className="w-5 h-5" />}
                    </button>
                    <div className="relative">
                      <button
                        onClick={() => setMenuId(menuId === auto.id ? null : auto.id)}
                        className="p-2 text-zinc-600 hover:text-zinc-300 rounded-lg hover:bg-zinc-800/50 transition-colors"
                      >
                        <HiOutlineEllipsisHorizontal className="w-4 h-4" />
                      </button>
                      {menuId === auto.id && (
                        <div className="absolute right-0 top-full mt-1 z-50 w-36 bg-zinc-900 border border-zinc-700/60 rounded-xl shadow-xl shadow-black/30 py-1 animate-fade-in">
                          <button className="w-full flex items-center gap-2 px-3 py-2 text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 transition-colors">
                            <HiOutlinePencilSquare className="w-3.5 h-3.5" />
                            Edit Rule
                          </button>
                          <div className="mx-2 my-1 h-px bg-zinc-800" />
                          <button
                            onClick={() => remove(auto.id)}
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                          >
                            <HiOutlineTrash className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
