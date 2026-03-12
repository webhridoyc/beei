"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../AuthProvider";
import {
  HiOutlineInbox,
  HiOutlineBell,
  HiOutlineCheckCircle,
  HiOutlineExclamationCircle,
  HiOutlineInformationCircle,
  HiOutlineSparkles,
  HiOutlineTrash,
  HiOutlineArchiveBox,
  HiOutlineEllipsisHorizontal,
} from "react-icons/hi2";

type Filter = "all" | "unread" | "alerts" | "reports";

interface InboxItem {
  id: string;
  type: "alert" | "report" | "info" | "success";
  title: string;
  preview: string;
  time: string;
  read: boolean;
  agent?: string;
}

const INITIAL_ITEMS: InboxItem[] = [
  { id: "1", type: "alert", title: "Competitor pricing change detected", preview: "Major competitor reduced SaaS tier pricing by 15% across all plans. Immediate analysis recommended.", time: "5m ago", read: false, agent: "Competitor" },
  { id: "2", type: "report", title: "Weekly social sentiment report ready", preview: "Your Q4 brand sentiment analysis across 6 platforms has been compiled. Overall sentiment: 78% positive.", time: "22m ago", read: false, agent: "Social" },
  { id: "3", type: "success", title: "Market research completed", preview: "B2B SaaS market trend analysis for 2026 is ready with 12 actionable insights and 3 opportunity areas.", time: "1h ago", read: false, agent: "Market" },
  { id: "4", type: "info", title: "New data source available", preview: "Reddit API integration is now active. Social agent can now analyze subreddit sentiment and trending topics.", time: "2h ago", read: true },
  { id: "5", type: "alert", title: "Video ad underperforming", preview: "Campaign 'Spring Launch 2026' CTR dropped below threshold (0.8%). Review creative assets.", time: "3h ago", read: true, agent: "Video" },
  { id: "6", type: "report", title: "Monthly performance digest", preview: "Your swarm processed 4,821 queries this month with 94.3% accuracy. Top agent: Research (96.2%).", time: "6h ago", read: true },
  { id: "7", type: "success", title: "Automation rule triggered", preview: "Price monitoring alert sent for 3 products based on your configured threshold rules.", time: "8h ago", read: true, agent: "Market" },
  { id: "8", type: "info", title: "System update complete", preview: "Beei Swarm v1.0.4 deployed — improved response latency by 22% and added LinkedIn Ads connector.", time: "1d ago", read: true },
];

const ICON_MAP = {
  alert: HiOutlineExclamationCircle,
  report: HiOutlineSparkles,
  info: HiOutlineInformationCircle,
  success: HiOutlineCheckCircle,
};

const COLOR_MAP = {
  alert: "text-red-400 bg-red-500/10 border-red-500/20",
  report: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  info: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  success: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
};

export default function InboxPage() {
  const { userId } = useAuth();
  const [items, setItems] = useState<InboxItem[]>(INITIAL_ITEMS);
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Load from Appwrite
  useEffect(() => {
    fetch(`/api/inbox?userId=${encodeURIComponent(userId)}`)
      .then((r) => r.ok ? r.json() : null)
      .then((docs) => {
        if (docs && docs.length > 0) {
          setItems(docs.map((d: Record<string, unknown>) => ({
            id: d.$id as string,
            type: (d.type as string) || "info",
            title: d.title as string,
            preview: (d.preview as string) || "",
            time: new Date(d.$createdAt as string).toLocaleDateString(),
            read: d.read === true,
            agent: (d.agent as string) || undefined,
          })));
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [userId]);

  const filtered = items.filter((item) => {
    if (filter === "unread") return !item.read;
    if (filter === "alerts") return item.type === "alert";
    if (filter === "reports") return item.type === "report";
    return true;
  });

  const unreadCount = items.filter((i) => !i.read).length;

  function markRead(id: string) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, read: true } : i)));
    setSelected(id);
    fetch(`/api/inbox/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ read: true }) }).catch(() => {});
  }

  function markAllRead() {
    setItems((prev) => prev.map((i) => ({ ...i, read: true })));
    fetch("/api/inbox/mark-all-read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId }) }).catch(() => {});
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
    if (selected === id) setSelected(null);
    fetch(`/api/inbox/${id}`, { method: "DELETE" }).catch(() => {});
  }

  const selectedItem = items.find((i) => i.id === selected);

  return (
    <div className="flex-1 flex min-h-0 overflow-hidden">
      {/* List panel */}
      <div className="w-[380px] shrink-0 border-r border-zinc-800/40 flex flex-col">
        {/* Header */}
        <div className="px-5 pt-6 pb-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-zinc-100 flex items-center gap-2.5">
              <HiOutlineInbox className="w-5 h-5 text-amber-400" />
              Inbox
              {unreadCount > 0 && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/20 font-semibold">{unreadCount}</span>
              )}
            </h1>
            <button onClick={markAllRead} className="text-[11px] text-zinc-500 hover:text-zinc-300 transition-colors">
              Mark all read
            </button>
          </div>
          <div className="flex items-center gap-1 p-0.5 bg-zinc-800/40 rounded-lg">
            {(["all", "unread", "alerts", "reports"] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 px-2 py-1.5 text-[11px] font-medium rounded-md capitalize transition-all ${
                  filter === f ? "bg-zinc-700/60 text-zinc-200" : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        {/* List */}
        <div className="flex-1 overflow-y-auto scrollbar-thin divide-y divide-zinc-800/30">
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-zinc-600">
              <HiOutlineInbox className="w-8 h-8 mb-2 opacity-40" />
              <p className="text-sm">No messages</p>
            </div>
          )}
          {filtered.map((item) => {
            const Icon = ICON_MAP[item.type];
            return (
              <button
                key={item.id}
                onClick={() => markRead(item.id)}
                className={`w-full text-left px-5 py-3.5 hover:bg-zinc-800/30 transition-colors ${
                  selected === item.id ? "bg-zinc-800/40" : ""
                } ${!item.read ? "border-l-2 border-l-amber-500/60" : ""}`}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-1.5 rounded-lg border ${COLOR_MAP[item.type]} shrink-0 mt-0.5`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={`text-sm truncate ${!item.read ? "font-semibold text-zinc-100" : "text-zinc-300"}`}>{item.title}</p>
                      {!item.read && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />}
                    </div>
                    <p className="text-xs text-zinc-500 truncate mt-0.5">{item.preview}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      {item.agent && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-800/60 text-zinc-400 border border-zinc-700/40 font-medium">{item.agent}</span>
                      )}
                      <span className="text-[10px] text-zinc-600">{item.time}</span>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Detail panel */}
      <div className="flex-1 flex flex-col">
        {selectedItem ? (
          <>
            <div className="px-6 py-5 border-b border-zinc-800/40 flex items-start justify-between">
              <div className="flex items-start gap-3 min-w-0">
                <div className={`p-2 rounded-xl border ${COLOR_MAP[selectedItem.type]} shrink-0`}>
                  {(() => { const Icon = ICON_MAP[selectedItem.type]; return <Icon className="w-5 h-5" />; })()}
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-zinc-100">{selectedItem.title}</h2>
                  <div className="flex items-center gap-2 mt-1">
                    {selectedItem.agent && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-medium">{selectedItem.agent} Agent</span>
                    )}
                    <span className="text-xs text-zinc-600">{selectedItem.time}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => removeItem(selectedItem.id)} className="p-2 text-zinc-600 hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-colors" title="Delete">
                  <HiOutlineTrash className="w-4 h-4" />
                </button>
                <button className="p-2 text-zinc-600 hover:text-zinc-300 rounded-lg hover:bg-zinc-800/50 transition-colors" title="Archive">
                  <HiOutlineArchiveBox className="w-4 h-4" />
                </button>
                <button className="p-2 text-zinc-600 hover:text-zinc-300 rounded-lg hover:bg-zinc-800/50 transition-colors">
                  <HiOutlineEllipsisHorizontal className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-6">
              <p className="text-sm text-zinc-300 leading-relaxed">{selectedItem.preview}</p>
              <div className="mt-6 p-4 bg-zinc-800/30 border border-zinc-700/30 rounded-xl">
                <p className="text-xs text-zinc-500">This notification was generated by the Beei Swarm intelligence system. You can configure notification rules in <span className="text-amber-400">Automation</span> settings.</p>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <HiOutlineBell className="w-10 h-10 text-zinc-800 mx-auto mb-3" />
              <p className="text-sm text-zinc-600">Select a message to view details</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
