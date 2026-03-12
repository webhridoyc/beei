"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../AuthProvider";
import {
  HiOutlinePuzzlePiece,
  HiOutlineCheckCircle,
  HiOutlineExclamationCircle,
  HiOutlinePlus,
  HiOutlineMagnifyingGlass,
  HiOutlineArrowPath,
} from "react-icons/hi2";
import {
  FaGoogle,
  FaSlack,
  FaHubspot,
  FaFigma,
  FaGithub,
  FaTwitter,
  FaLinkedinIn,
  FaRedditAlien,
  FaYoutube,
  FaFacebookF,
  FaTiktok,
  FaShopify,
  FaStripe,
  FaWordpress,
  FaTelegramPlane,
  FaInstagram,
} from "react-icons/fa";

type IntegrationStatus = "connected" | "disconnected" | "error";

interface Integration {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  status: IntegrationStatus;
  category: "analytics" | "social" | "commerce" | "productivity" | "ads";
  color: string;
}

const INTEGRATIONS: Integration[] = [
  { id: "google-analytics", name: "Google Analytics", description: "Track website traffic and user behavior", icon: FaGoogle, status: "connected", category: "analytics", color: "text-blue-400" },
  { id: "slack", name: "Slack", description: "Send alerts and reports to channels", icon: FaSlack, status: "connected", category: "productivity", color: "text-purple-400" },
  { id: "hubspot", name: "HubSpot", description: "CRM data and contact analytics", icon: FaHubspot, status: "connected", category: "analytics", color: "text-orange-400" },
  { id: "github", name: "GitHub", description: "Repository insights and code analytics", icon: FaGithub, status: "disconnected", category: "productivity", color: "text-zinc-300" },
  { id: "figma", name: "Figma", description: "Design file analytics and usage", icon: FaFigma, status: "disconnected", category: "productivity", color: "text-pink-400" },
  { id: "twitter", name: "X (Twitter)", description: "Social listening and sentiment tracking", icon: FaTwitter, status: "connected", category: "social", color: "text-zinc-300" },
  { id: "linkedin", name: "LinkedIn", description: "Professional network analytics", icon: FaLinkedinIn, status: "disconnected", category: "social", color: "text-blue-500" },
  { id: "reddit", name: "Reddit", description: "Subreddit monitoring and trends", icon: FaRedditAlien, status: "connected", category: "social", color: "text-orange-500" },
  { id: "youtube", name: "YouTube", description: "Video performance and engagement data", icon: FaYoutube, status: "disconnected", category: "social", color: "text-red-500" },
  { id: "facebook", name: "Facebook", description: "Page insights and ad performance", icon: FaFacebookF, status: "disconnected", category: "ads", color: "text-blue-500" },
  { id: "tiktok", name: "TikTok", description: "Short-form video analytics", icon: FaTiktok, status: "disconnected", category: "social", color: "text-zinc-200" },
  { id: "shopify", name: "Shopify", description: "E-commerce and store analytics", icon: FaShopify, status: "disconnected", category: "commerce", color: "text-green-400" },
  { id: "stripe", name: "Stripe", description: "Payment and revenue analytics", icon: FaStripe, status: "connected", category: "commerce", color: "text-indigo-400" },
  { id: "wordpress", name: "WordPress", description: "Content management and traffic", icon: FaWordpress, status: "disconnected", category: "productivity", color: "text-blue-300" },
  { id: "telegram", name: "Telegram", description: "Bot notifications and alerts", icon: FaTelegramPlane, status: "disconnected", category: "productivity", color: "text-sky-400" },
  { id: "instagram", name: "Instagram", description: "Visual content analytics", icon: FaInstagram, status: "disconnected", category: "social", color: "text-pink-500" },
];

const CATEGORIES = ["all", "analytics", "social", "commerce", "productivity", "ads"] as const;

const STATUS_BADGE = {
  connected: { label: "Connected", className: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
  disconnected: { label: "Not Connected", className: "text-zinc-500 bg-zinc-800/50 border-zinc-700/40" },
  error: { label: "Error", className: "text-red-400 bg-red-500/10 border-red-500/20" },
};

export default function IntegrationPage() {
  const { userId } = useAuth();
  const [integrations, setIntegrations] = useState(INTEGRATIONS);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("all");
  const [search, setSearch] = useState("");

  // Load from Appwrite (merge with defaults)
  useEffect(() => {
    fetch(`/api/integrations?userId=${encodeURIComponent(userId)}`)
      .then((r) => r.ok ? r.json() : null)
      .then((docs) => {
        if (docs && docs.length > 0) {
          const remoteMap = new Map<string, Record<string, unknown>>();
          docs.forEach((d: Record<string, unknown>) => remoteMap.set(d.provider as string, d));
          setIntegrations((prev) =>
            prev.map((i) => {
              const remote = remoteMap.get(i.id);
              if (remote) return { ...i, id: (remote.$id as string) || i.id, status: (remote.status as IntegrationStatus) || i.status };
              return i;
            })
          );
        }
      })
      .catch(() => {});
  }, [userId]);

  const filtered = integrations.filter((i) => {
    const matchCat = category === "all" || i.category === category;
    const matchSearch = !search || i.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const connectedCount = integrations.filter((i) => i.status === "connected").length;

  function toggleConnection(id: string) {
    const item = integrations.find((i) => i.id === id);
    const newStatus = item?.status === "connected" ? "disconnected" : "connected";
    setIntegrations((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, status: newStatus as IntegrationStatus } : i
      )
    );
    // Sync to Appwrite
    fetch(`/api/integrations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    }).catch(() => {
      // If the doc doesn't exist yet (it's a default), create it
      if (item) {
        fetch("/api/integrations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId, name: item.name, provider: id, category: item.category }),
        }).then((r) => r.ok ? r.json() : null).then((doc) => {
          if (doc?.$id) setIntegrations((prev) => prev.map((i) => i.id === id ? { ...i, id: doc.$id } : i));
        }).catch(() => {});
      }
    });
  }

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-zinc-100 flex items-center gap-2.5">
              <HiOutlinePuzzlePiece className="w-5 h-5 text-amber-400" />
              Integrations
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              Connect your tools to feed real-time data into the swarm.
              <span className="ml-2 text-emerald-400 font-medium">{connectedCount} active</span>
            </p>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/20 hover:bg-amber-500/25 transition-colors">
            <HiOutlinePlus className="w-4 h-4" />
            Request Integration
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 mb-6">
          <div className="relative flex-1 max-w-xs">
            <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search integrations..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-zinc-900/60 border border-zinc-800/50 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
            />
          </div>
          <div className="flex items-center gap-1 p-0.5 bg-zinc-800/40 rounded-lg">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-3 py-1.5 text-[11px] font-medium rounded-md capitalize transition-all ${
                  category === c ? "bg-zinc-700/60 text-zinc-200" : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-2 gap-4">
          {filtered.map((intg) => {
            const Icon = intg.icon;
            const badge = STATUS_BADGE[intg.status];
            return (
              <div key={intg.id} className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl p-4 hover:border-zinc-700/50 transition-colors group">
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-xl bg-zinc-800/60 border border-zinc-700/30">
                    <Icon className={`w-5 h-5 ${intg.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-zinc-200">{intg.name}</h3>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded-full border font-medium ${badge.className}`}>{badge.label}</span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">{intg.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <button
                    onClick={() => toggleConnection(intg.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-all ${
                      intg.status === "connected"
                        ? "text-red-400 border-red-500/20 bg-red-500/5 hover:bg-red-500/15"
                        : "text-emerald-400 border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/15"
                    }`}
                  >
                    {intg.status === "connected" ? (
                      <><HiOutlineExclamationCircle className="w-3.5 h-3.5" /> Disconnect</>
                    ) : (
                      <><HiOutlineCheckCircle className="w-3.5 h-3.5" /> Connect</>
                    )}
                  </button>
                  {intg.status === "connected" && (
                    <button className="p-1.5 text-zinc-600 hover:text-zinc-300 rounded-lg hover:bg-zinc-800/50 transition-colors" title="Sync now">
                      <HiOutlineArrowPath className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
