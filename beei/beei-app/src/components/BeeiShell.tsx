"use client";

import { useState, useRef, useEffect, useCallback, type ReactNode } from "react";
import { useAuth } from "./AuthProvider";
import { AnalysisProgress } from "./ActivityFeed";
import { ReportView } from "./ReportView";
import ResearchCanvas from "./ResearchCanvas";
import PerformancePage from "./pages/PerformancePage";
import InboxPage from "./pages/InboxPage";
import IntegrationPage from "./pages/IntegrationPage";
import TeamPage from "./pages/TeamPage";
import AutomationPage from "./pages/AutomationPage";
import SettingsPage from "./pages/SettingsPage";
import type { MemoryTurn } from "@/lib/beei/memory";
import { compressResultsForMemory } from "@/lib/beei/memory";

type DashboardPage = "home" | "performance" | "inbox" | "integration" | "team" | "automation" | "settings";
import {
  HiOutlineBars3,
  HiOutlinePlus,
  HiOutlineArrowUp,
  HiOutlineXMark,
  HiOutlineHome,
  HiOutlineCog6Tooth,
  HiOutlineInbox,
  HiOutlineChartBar,
  HiOutlinePuzzlePiece,
  HiOutlineUserGroup,
  HiOutlineBolt,
  HiOutlineChevronUpDown,
  HiOutlineMagnifyingGlass,
  HiOutlineBookmarkSquare,
  HiOutlineDocumentText,
  HiOutlineSparkles,
  HiOutlineArchiveBox,
  HiOutlineShare,
  HiOutlineTrash,
  HiOutlineClipboardDocumentCheck,
  HiOutlineEllipsisHorizontal,
  HiOutlineChatBubbleLeftRight,
  HiOutlineClipboard,
  HiOutlinePencilSquare,
  HiOutlineArrowPath,
  HiOutlineAdjustmentsHorizontal,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineGlobeAlt,
  HiOutlinePlayCircle,
  HiOutlineScale,
  HiOutlineBuildingStorefront,
  HiOutlineChatBubbleBottomCenterText,
  HiOutlinePaperClip,
  HiOutlineMicrophone,
  HiOutlineLink,
  HiOutlineExclamationTriangle,
  HiOutlinePhoto,
} from "react-icons/hi2";
import Link from "next/link";
import StarBorder from "./landing/StarBorder";
import {
  FaFacebookF,
  FaBullhorn,
  FaComments,
  FaUsers,
  FaYoutube,
  FaChartLine,
  FaFilm,
  FaMoneyBillWave,
  FaShoppingCart,
  FaStore,
  FaTags,
  FaBoxOpen,
  FaChartBar,
  FaSearch,
  FaTrophy,
  FaNewspaper,
  FaFire,
  FaRobot,
  FaRocket,
  FaGlobe,
  FaWhatsapp,
  FaTwitter,
  FaTelegramPlane,
  FaLinkedinIn,
  FaRedditAlien,
} from "react-icons/fa";

interface AgentEvent {
  jobId: string;
  agent: string;
  status: string;
  detail: string;
  timestamp: string;
}

// ── Agent Skill Modes ───────────────────────────────
type AgentMode = "auto" | "research" | "social" | "video" | "competitor" | "market";

interface ModeConfig {
  id: AgentMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  desc: string;
  agents: string;
  color: string;
  activeBg: string;
  activeBorder: string;
  activeGlow: string;
}

const AGENT_MODES: ModeConfig[] = [
  { id: "auto",       label: "Auto",       icon: HiOutlineSparkles,                   desc: "Let Beei decide the best approach", agents: "All agents · Smart routing",                   color: "text-amber-400",   activeBg: "bg-amber-500/12",   activeBorder: "border-amber-500/25", activeGlow: "shadow-amber-500/8" },
  { id: "research",   label: "Research",   icon: HiOutlineMagnifyingGlass,             desc: "Deep web crawl & trend analysis",   agents: "SearchScout · WebScout · TrendAnalyst",       color: "text-blue-400",    activeBg: "bg-blue-500/12",    activeBorder: "border-blue-500/25",  activeGlow: "shadow-blue-500/8" },
  { id: "social",     label: "Social",     icon: HiOutlineChatBubbleBottomCenterText,  desc: "Social platforms & sentiment",      agents: "SocialScout · SentimentAnalyst",              color: "text-pink-400",    activeBg: "bg-pink-500/12",    activeBorder: "border-pink-500/25",  activeGlow: "shadow-pink-500/8" },
  { id: "video",      label: "Video",      icon: HiOutlinePlayCircle,                  desc: "YouTube & video content breakdown", agents: "VideoScout · VideoAnalyst · ViralBlueprint",  color: "text-red-400",     activeBg: "bg-red-500/12",     activeBorder: "border-red-500/25",   activeGlow: "shadow-red-500/8" },
  { id: "competitor", label: "Competitor", icon: HiOutlineScale,                       desc: "Head-to-head competitive intel",    agents: "CompetitorScout · WebScout · Critic",        color: "text-purple-400",  activeBg: "bg-purple-500/12",  activeBorder: "border-purple-500/25", activeGlow: "shadow-purple-500/8" },
  { id: "market",     label: "Market",     icon: HiOutlineBuildingStorefront,           desc: "Industry & market deep-dive",       agents: "SearchScout · TrendAnalyst · Strategist",    color: "text-emerald-400", activeBg: "bg-emerald-500/12", activeBorder: "border-emerald-500/25", activeGlow: "shadow-emerald-500/8" },
];

// ── Smart Query Classification ──────────────────────
const GREETING_PATTERNS = /^(h(ello|i|ey|owdy|ola)|yo|sup|what'?s\s*up|good\s*(morning|afternoon|evening|night)|greetings|salutations|namaste|bonjour)[\s!?.]*$/i;
const THANKS_PATTERNS = /^(thanks?|thank\s*you|thx|ty|appreciate\s*it|cheers|great|awesome|perfect|cool|nice|ok(ay)?|got\s*it|understood|noted|sure|alright|yep|yeah|yea|yes|no|nope|nah)[\s!?.]*$/i;
const FAREWELL_PATTERNS = /^(bye|goodbye|see\s*ya|later|cya|gn|good\s*night|peace|take\s*care)[\s!?.]*$/i;
const IDENTITY_PATTERNS = /^(who\s*are\s*you|what\s*are\s*you|what\s*can\s*you\s*do|what('?s| is)\s*your\s*name|help|how\s*do(es)?\s*(this|it|you)\s*work)[\s?!.]*$/i;
const CASUAL_PATTERNS = /^(how\s*are\s*you|how('?s| is)\s*it\s*going|what('?s| is)\s*good|how('?s| is)\s*your\s*day|lol|lmao|haha|nice\s*one|bruh|🤣|😂|😊|👋)[\s!?.]*$/i;

type ConversationalType = "greeting" | "thanks" | "farewell" | "identity" | "casual" | null;

function classifyConversational(q: string): ConversationalType {
  const trimmed = q.trim();
  if (GREETING_PATTERNS.test(trimmed)) return "greeting";
  if (THANKS_PATTERNS.test(trimmed)) return "thanks";
  if (FAREWELL_PATTERNS.test(trimmed)) return "farewell";
  if (IDENTITY_PATTERNS.test(trimmed)) return "identity";
  if (CASUAL_PATTERNS.test(trimmed)) return "casual";
  return null;
}

function getConversationalResponse(type: ConversationalType): string {
  const responses: Record<string, string[]> = {
    greeting: [
      "Hey! 👋 What would you like me to research today?",
      "Hello! Ready to dive into some analysis. What's on your mind?",
      "Hi there! Drop me a topic, brand, or URL and I'll get to work.",
    ],
    thanks: [
      "Glad that helped! Need anything else?",
      "Anytime! Want to dig deeper or explore something new?",
      "You're welcome! I'm here if you need more analysis.",
    ],
    farewell: [
      "See you! Your research history will be saved. 👋",
      "Take care! Come back anytime.",
    ],
    identity: [
      "I'm **Beei** — a multi-agent AI research swarm. 🐝\n\nI can help you with:\n\n• **Brand Analysis** — Analyze any brand's presence & reputation\n• **Competitor Comparison** — Compare brands head-to-head\n• **Video Breakdown** — Decode why videos go viral (paste a YouTube URL)\n• **Trend Analysis** — Spot what's trending in any niche\n• **Sentiment Analysis** — Gauge public opinion on any topic\n• **Market Research** — Deep-dive into industries & markets\n\nJust type a question or paste a URL to get started!",
    ],
    casual: [
      "Doing great! 😊 What can I research for you?",
      "All good here! What would you like to explore?",
    ],
  };
  const options = responses[type!] || responses.greeting;
  return options[Math.floor(Math.random() * options.length)];
}

// ── Query Validation ──────────────────────────────
function validateAnalysisQuery(q: string): string | null {
  const words = q.trim().split(/\s+/);
  if (words.length < 3 && !q.includes("http") && !q.includes(".com")) {
    return `Your query "${q}" is a bit short for analysis. Try being more specific, like:\n• "Analyze Nike's social media engagement"\n• "What are the trending AI tools in 2026?"\n• Paste a YouTube URL to break down a video`;
  }
  return null;
}

// ── Follow-up Suggestion Generator ──────────────────
function generateFollowUps(query: string): string[] {
  const q = query.toLowerCase();
  const followUps: string[] = [];

  if (q.includes("youtube") || q.includes("video") || q.includes("viral")) {
    followUps.push(
      `Compare this with another trending video in the same niche`,
      `What content strategy can replicate this success?`,
      `Analyze the top comments and audience sentiment`,
    );
  } else if (q.includes("brand") || q.includes("nike") || q.includes("adidas") || q.includes("apple") || q.includes("samsung") || q.includes("tesla")) {
    followUps.push(
      `Compare with their biggest competitor`,
      `Analyze their social media engagement trends`,
      `What's the public sentiment around this brand?`,
    );
  } else if (q.includes("trend") || q.includes("trending")) {
    followUps.push(
      `Deep dive into the #1 trending topic`,
      `How do these trends compare to last month?`,
      `Which brands are capitalizing on these trends?`,
    );
  } else if (q.includes("sentiment") || q.includes("opinion")) {
    followUps.push(
      `What are the main negative concerns?`,
      `Compare sentiment across different platforms`,
      `How has sentiment changed over time?`,
    );
  } else if (q.includes("facebook") || q.includes("instagram") || q.includes("tiktok") || q.includes("social")) {
    followUps.push(
      `Which content format performs best?`,
      `Analyze the top-performing posts this week`,
      `Compare engagement rates across platforms`,
    );
  } else {
    followUps.push(
      `Dig deeper into the key findings`,
      `What are the actionable takeaways?`,
      `Analyze a competitor in this space`,
    );
  }
  return followUps.slice(0, 3);
}

// ── Conversation Storage Types ──────────────────
interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
  archived: boolean;
}

// ── Appwrite-backed helpers (async, fallback to localStorage) ──
async function fetchConversations(userId: string): Promise<Conversation[]> {
  try {
    const res = await fetch(`/api/conversations?userId=${encodeURIComponent(userId)}`);
    if (!res.ok) throw new Error("API error");
    const docs = await res.json();
    // Each doc has messages loaded separately; return with empty messages array
    return docs.map((d: Record<string, unknown>) => ({
      id: d.$id as string,
      title: (d.title as string) || "Untitled",
      messages: [],
      createdAt: d.$createdAt as string,
      updatedAt: (d.updatedAt as string) || (d.$createdAt as string),
      archived: d.archived === true,
    }));
  } catch {
    // Fallback: localStorage
    try {
      const raw = localStorage.getItem("beei_conversations");
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }
}

async function fetchConversationMessages(convoId: string): Promise<ChatMessage[]> {
  try {
    const res = await fetch(`/api/conversations/${convoId}/messages`);
    if (!res.ok) return [];
    const docs = await res.json();
    return docs.map((d: Record<string, unknown>) => ({
      id: d.$id as string,
      role: d.role as "user" | "assistant",
      query: d.query as string,
      jobId: (d.jobId as string) || undefined,
      events: safeJsonParse(d.events as string, []),
      results: safeJsonParse(d.results as string, null),
      error: (d.error as string) || null,
      isRunning: false,
      conversational: (d.conversational as string) || undefined,
      followUps: safeJsonParse(d.followUps as string, undefined),
    }));
  } catch { return []; }
}

function safeJsonParse<T>(val: string | null | undefined, fallback: T): T {
  if (!val) return fallback;
  try { return JSON.parse(val); } catch { return fallback; }
}

async function createConversationRemote(userId: string, title: string): Promise<string | null> {
  try {
    const res = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, title }),
    });
    if (!res.ok) return null;
    const doc = await res.json();
    return doc.$id;
  } catch { return null; }
}

async function saveMessagesToRemote(convoId: string, msgs: ChatMessage[]) {
  try {
    for (const m of msgs) {
      await fetch(`/api/conversations/${convoId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: m.role,
          query: m.query || "",
          jobId: m.jobId || null,
          events: JSON.stringify(m.events || []),
          results: m.results ? JSON.stringify(m.results) : null,
          error: m.error || null,
          conversational: m.conversational || null,
          followUps: JSON.stringify(m.followUps || []),
        }),
      });
    }
  } catch { /* best-effort */ }
}

async function updateConversationRemote(convoId: string, data: Record<string, unknown>) {
  try {
    await fetch(`/api/conversations/${convoId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  } catch { /* best-effort */ }
}

async function deleteConversationRemote(convoId: string) {
  try {
    await fetch(`/api/conversations/${convoId}`, { method: "DELETE" });
  } catch { /* best-effort */ }
}

function migrateOldMessages(): Conversation | null {
  try {
    const old = localStorage.getItem("beei_messages");
    if (!old) return null;
    const msgs: ChatMessage[] = JSON.parse(old);
    if (msgs.length === 0) return null;
    const firstUserMsg = msgs.find((m) => m.role === "user");
    const convo: Conversation = {
      id: `conv-migrated-${Date.now()}`,
      title: firstUserMsg?.query || "Untitled",
      messages: msgs.filter((m) => !m.isRunning),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      archived: false,
    };
    localStorage.removeItem("beei_messages");
    return convo;
  } catch {
    return null;
  }
}

interface JobResult {
  synthesis?: {
    executiveSummary: string[];
    detailedSections: { title: string; content: string; sources: string[] }[];
    methodology: string;
  };
  critic?: {
    insights: {
      text: string;
      confidenceScore: number;
      scoreBreakdown: { sources: number; authority: number; recency: number; consistency: number };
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
  /** Smart Router metadata */
  routerConfidence?: number;
  routerReasoning?: string;
  /** Self-healing metadata */
  healingApplied?: boolean;
  healingNotes?: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  query: string;
  jobId?: string;
  events: AgentEvent[];
  results: JobResult | null;
  error: string | null;
  isRunning: boolean;
  /** Inline conversational reply — no analysis pipeline */
  conversational?: string;
  /** Follow-up suggestion queries */
  followUps?: string[];
}

export default function BeeiShell({ initialQuery = "", withTransition = false }: { initialQuery?: string; withTransition?: boolean }) {
  const { userId } = useAuth();
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeMode, setActiveMode] = useState<AgentMode>("auto");
  const [modeExpanded, setModeExpanded] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceCaption, setVoiceCaption] = useState("");
  const [shareMenuId, setShareMenuId] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<{ file: File; preview: string | null; kind: "image" | "text" | "doc" }[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; title: string } | null>(null);
  const [currentPage, setCurrentPage] = useState<DashboardPage>("home");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const shareMenuRef = useRef<HTMLDivElement>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const [transitionPhase, setTransitionPhase] = useState<"overlay" | "revealing" | "done">(
    withTransition ? "overlay" : "done"
  );
  const autoSubmitted = useRef(false);
  const shouldAutoSubmit = useRef(false);

  // Canvas state — opens when a research result is clicked/completed
  const [canvasData, setCanvasData] = useState<{ query: string; results: Record<string, unknown>; timestamp: string } | null>(null);

  // ── Conversation management state ──
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvoId, setActiveConvoId] = useState<string | null>(null);
  const [convoMenuId, setConvoMenuId] = useState<string | null>(null);

  const isAnyRunning = messages.some((m) => m.isRunning);

  // ── Load conversations from Appwrite (with localStorage migration) ──
  useEffect(() => {
    let cancelled = false;
    async function load() {
      // Migrate old localStorage messages if present
      const migrated = migrateOldMessages();

      const convos = await fetchConversations(userId);
      if (cancelled) return;

      if (migrated) {
        // Push migrated conversation to Appwrite
        const remoteId = await createConversationRemote(userId, migrated.title);
        if (remoteId) {
          migrated.id = remoteId;
          await saveMessagesToRemote(remoteId, migrated.messages);
        }
        setConversations([migrated, ...convos]);
      } else {
        setConversations(convos);
      }

      // Load the most recent non-archived conversation's messages
      const all = migrated ? [migrated, ...convos] : convos;
      const recent = all.filter((c) => !c.archived)[0];
      if (recent) {
        const msgs = recent.messages.length > 0 ? recent.messages : await fetchConversationMessages(recent.id);
        if (!cancelled && msgs.length > 0) {
          setActiveConvoId(recent.id);
          setMessages(msgs);
          // Cache messages locally
          setConversations((prev) => prev.map((c) => c.id === recent.id ? { ...c, messages: msgs } : c));
        }
      }
    }
    load();
    return () => { cancelled = true; };
  }, [userId]);

  // Sync current messages to Appwrite (debounced)
  const savedMsgsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (messages.length === 0 || !activeConvoId) return;
    const timeout = setTimeout(() => {
      const toSave = messages.filter((m) => !m.isRunning);
      const firstUserMsg = toSave.find((m) => m.role === "user");
      const title = firstUserMsg?.query || "Untitled";

      // Update local state
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConvoId
            ? { ...c, messages: toSave, title, updatedAt: new Date().toISOString() }
            : c
        )
      );

      // Sync title to Appwrite
      updateConversationRemote(activeConvoId, { title });

      // Save only new messages to Appwrite
      const newMsgs = toSave.filter((m) => !savedMsgsRef.current.has(m.id));
      if (newMsgs.length > 0) {
        saveMessagesToRemote(activeConvoId, newMsgs);
        newMsgs.forEach((m) => savedMsgsRef.current.add(m.id));
      }
    }, 800);
    return () => clearTimeout(timeout);
  }, [messages, activeConvoId]);

  // ── Conversation actions ──
  function startNewConversation() {
    cleanup();
    savedMsgsRef.current = new Set();
    setMessages([]);
    setActiveConvoId(null);
    setCanvasData(null);
  }

  async function loadConversation(convoId: string) {
    const convo = conversations.find((c) => c.id === convoId);
    if (!convo) return;
    cleanup();
    savedMsgsRef.current = new Set();
    // Fetch messages from Appwrite if not cached locally
    let msgs = convo.messages;
    if (msgs.length === 0) {
      msgs = await fetchConversationMessages(convoId);
      setConversations((prev) => prev.map((c) => c.id === convoId ? { ...c, messages: msgs } : c));
    }
    // Mark all loaded messages as already saved
    msgs.forEach((m) => savedMsgsRef.current.add(m.id));
    setMessages(msgs);
    setActiveConvoId(convo.id);
    setCanvasData(null);
    setConvoMenuId(null);
  }

  function archiveConversation(convoId: string) {
    setConversations((prev) => prev.map((c) => c.id === convoId ? { ...c, archived: true } : c));
    updateConversationRemote(convoId, { archived: true });
    if (activeConvoId === convoId) {
      setMessages([]);
      setActiveConvoId(null);
      setCanvasData(null);
    }
    setConvoMenuId(null);
  }

  function deleteConversation(convoId: string) {
    setConversations((prev) => prev.filter((c) => c.id !== convoId));
    deleteConversationRemote(convoId);
    if (activeConvoId === convoId) {
      setMessages([]);
      setActiveConvoId(null);
      setCanvasData(null);
    }
    setConvoMenuId(null);
    setDeleteConfirm(null);
  }

  function confirmDelete(convoId: string) {
    const convo = conversations.find((c) => c.id === convoId);
    setDeleteConfirm({ id: convoId, title: convo?.title || "this conversation" });
    setConvoMenuId(null);
  }

  function handleFiles(files: FileList | File[]) {
    const arr = Array.from(files).slice(0, 5 - attachments.length);
    arr.forEach((file) => {
      const isImage = file.type.startsWith("image/");
      const isText = /\.(txt|csv|json|md|log|xml|html|css|js|ts|tsx|jsx)$/i.test(file.name) || file.type.startsWith("text/");
      if (isImage) {
        const url = URL.createObjectURL(file);
        setAttachments((prev) => [...prev, { file, preview: url, kind: "image" as const }].slice(0, 5));
      } else if (isText) {
        const reader = new FileReader();
        reader.onload = () => {
          const text = (reader.result as string).slice(0, 300);
          setAttachments((prev) => [...prev, { file, preview: text, kind: "text" as const }].slice(0, 5));
        };
        reader.readAsText(file);
      } else {
        setAttachments((prev) => [...prev, { file, preview: null, kind: "doc" as const }].slice(0, 5));
      }
    });
  }

  function removeAttachment(index: number) {
    setAttachments((prev) => {
      const item = prev[index];
      if (item?.kind === "image" && item.preview) URL.revokeObjectURL(item.preview);
      return prev.filter((_, i) => i !== index);
    });
  }

  function formatFileSize(bytes: number) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) handleFiles(e.dataTransfer.files);
  }

  // Close share menu on click outside
  useEffect(() => {
    if (!shareMenuId) return;
    function onClickOutside(e: MouseEvent) {
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target as Node)) {
        setShareMenuId(null);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [shareMenuId]);

  function getShareText(convoId: string) {
    const convo = conversations.find((c) => c.id === convoId);
    if (!convo) return "";
    return convo.messages
      .map((m) => `${m.role === "user" ? "You" : "Beei"}: ${m.conversational || m.query}`)
      .join("\n\n");
  }

  function shareConversation(convoId: string) {
    setShareMenuId((prev) => (prev === convoId ? null : convoId));
    setConvoMenuId(null);
  }

  function handleCopyLink(convoId: string) {
    const text = getShareText(convoId);
    navigator.clipboard.writeText(text);
    setShareMenuId(null);
  }

  function handleSocialShare(platform: string, convoId: string) {
    const text = encodeURIComponent(getShareText(convoId).slice(0, 500));
    const title = encodeURIComponent(conversations.find((c) => c.id === convoId)?.title || "Beei Analysis");
    const url = encodeURIComponent(typeof window !== "undefined" ? window.location.href : "");
    const urls: Record<string, string> = {
      twitter: `https://x.com/intent/tweet?text=${title}&url=${url}`,
      whatsapp: `https://wa.me/?text=${title}%0A%0A${text}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
      telegram: `https://t.me/share/url?url=${url}&text=${title}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}&quote=${title}`,
      reddit: `https://www.reddit.com/submit?url=${url}&title=${title}`,
    };
    if (urls[platform]) {
      window.open(urls[platform], "_blank", "noopener,noreferrer,width=600,height=500");
    }
    setShareMenuId(null);
  }

  function viewConvoReport(convoId: string) {
    const convo = conversations.find((c) => c.id === convoId);
    if (!convo) return;
    const resultMsg = convo.messages.find((m) => m.results);
    if (resultMsg?.results) {
      setCanvasData({
        query: convo.title,
        results: resultMsg.results as unknown as Record<string, unknown>,
        timestamp: convo.updatedAt,
      });
    }
    loadConversation(convoId);
  }

  const cleanup = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Transition phases
  useEffect(() => {
    if (!withTransition) return;
    const t1 = setTimeout(() => setTransitionPhase("revealing"), 1000);
    const t2 = setTimeout(() => setTransitionPhase("done"), 2200);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [withTransition]);

  // Auto-submit: set query when transition reveals
  useEffect(() => {
    if (!initialQuery || autoSubmitted.current) return;
    if (transitionPhase !== "overlay") {
      autoSubmitted.current = true;
      shouldAutoSubmit.current = true;
      setQuery(initialQuery);
    }
  }, [transitionPhase, initialQuery]);

  // Auto-submit: fire form when query is set
  useEffect(() => {
    if (shouldAutoSubmit.current && query === initialQuery && query.trim()) {
      shouldAutoSubmit.current = false;
      setTimeout(() => {
        const form = document.querySelector("form") as HTMLFormElement | null;
        form?.requestSubmit();
      }, 0);
    }
  }, [query, initialQuery]);

  const isRevealed = transitionPhase !== "overlay";

  function updateAssistantMessage(id: string, patch: Partial<ChatMessage>) {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...patch } : m))
    );
  }

  async function submitQuery(q: string) {
    if (!q || isAnyRunning) return;

    const userMsgId = `user-${Date.now()}`;
    const asstMsgId = `asst-${Date.now()}`;

    const userMsg: ChatMessage = {
      id: userMsgId,
      role: "user",
      query: q,
      events: [],
      results: null,
      error: null,
      isRunning: false,
    };

    // ── Check for conversational messages ──
    const convoType = classifyConversational(q);
    if (convoType) {
      const reply = getConversationalResponse(convoType);
      const asstMsg: ChatMessage = {
        id: asstMsgId,
        role: "assistant",
        query: q,
        events: [],
        results: null,
        error: null,
        isRunning: false,
        conversational: reply,
      };
      // Create new conversation if none active
      if (!activeConvoId) {
        const remoteId = await createConversationRemote(userId, q);
        const newConvoId = remoteId || `conv-${Date.now()}`;
        const newConvo: Conversation = {
          id: newConvoId,
          title: q,
          messages: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          archived: false,
        };
        setConversations((prev) => [newConvo, ...prev]);
        setActiveConvoId(newConvoId);
      }
      setMessages((prev) => [...prev, userMsg, asstMsg]);
      return;
    }

    // ── Validate query depth ──
    const validationMsg = validateAnalysisQuery(q);
    if (validationMsg) {
      const asstMsg: ChatMessage = {
        id: asstMsgId,
        role: "assistant",
        query: q,
        events: [],
        results: null,
        error: null,
        isRunning: false,
        conversational: validationMsg,
      };
      if (!activeConvoId) {
        const remoteId = await createConversationRemote(userId, q);
        const newConvoId = remoteId || `conv-${Date.now()}`;
        const newConvo: Conversation = {
          id: newConvoId,
          title: q,
          messages: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          archived: false,
        };
        setConversations((prev) => [newConvo, ...prev]);
        setActiveConvoId(newConvoId);
      }
      setMessages((prev) => [...prev, userMsg, asstMsg]);
      return;
    }

    const asstMsg: ChatMessage = {
      id: asstMsgId,
      role: "assistant",
      query: q,
      events: [],
      results: null,
      error: null,
      isRunning: true,
    };

    // Create a new conversation if none is active
    if (!activeConvoId) {
      const remoteId = await createConversationRemote(userId, q);
      const newConvoId = remoteId || `conv-${Date.now()}`;
      const newConvo: Conversation = {
        id: newConvoId,
        title: q,
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        archived: false,
      };
      setConversations((prev) => [newConvo, ...prev]);
      setActiveConvoId(newConvoId);
    }

    setMessages((prev) => [...prev, userMsg, asstMsg]);
    cleanup();

    try {
      // Build conversation memory from prior messages in this conversation
      const conversationHistory: MemoryTurn[] = messages
        .filter((m) => !m.isRunning)
        .map((m) => ({
          role: m.role,
          query: m.query,
          resultSummary: m.results ? compressResultsForMemory(m.results) : m.conversational || undefined,
        }));

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q,
          mode: activeMode === "auto" ? "general" : activeMode,
          conversationHistory,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to start analysis");
      }

      const { jobId } = await res.json();
      updateAssistantMessage(asstMsgId, { jobId });

      const es = new EventSource(`/api/jobs/${jobId}/stream`);
      eventSourceRef.current = es;

      es.onmessage = (ev) => {
        try {
          const event: AgentEvent = JSON.parse(ev.data);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === asstMsgId
                ? { ...m, events: [...m.events, event] }
                : m
            )
          );

          if (
            event.agent === "engine" &&
            (event.status === "completed" || event.status === "failed")
          ) {
            es.close();
            if (event.status === "completed") {
              fetchResults(jobId, asstMsgId);
            } else {
              updateAssistantMessage(asstMsgId, {
                error: event.detail,
                isRunning: false,
              });
            }
          }
        } catch {
          // skip malformed
        }
      };

      es.onerror = () => {
        es.close();
        // Retry polling — the job may still be running
        pollForResults(jobId, asstMsgId);
      };
    } catch (err) {
      updateAssistantMessage(asstMsgId, {
        error: err instanceof Error ? err.message : "Unknown error",
        isRunning: false,
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setQuery("");
    await submitQuery(q);
  }

  async function fetchResults(jobId: string, msgId: string) {
    try {
      const res = await fetch(`/api/jobs/${jobId}`);
      if (res.ok) {
        const data = await res.json();
        const originalQuery = messages.find((m) => m.id === msgId)?.query || "";
        updateAssistantMessage(msgId, {
          results: data.results || null,
          error: data.error || null,
          isRunning: false,
          followUps: data.results ? generateFollowUps(originalQuery) : undefined,
        });
        // Auto-open canvas with results
        if (data.results) {
          setCanvasData({
            query: originalQuery,
            results: data.results,
            timestamp: new Date().toISOString(),
          });
        }
        return;
      }
    } catch {
      // silently fail
    }
    updateAssistantMessage(msgId, {
      error: "Connection lost. The analysis may still be processing — try checking History.",
      isRunning: false,
    });
  }

  async function pollForResults(jobId: string, msgId: string, attempts = 0) {
    if (attempts >= 30) {
      updateAssistantMessage(msgId, {
        error: "Analysis is taking longer than expected. Check History for results.",
        isRunning: false,
      });
      return;
    }
    try {
      const res = await fetch(`/api/jobs/${jobId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.results) {
          updateAssistantMessage(msgId, {
            results: data.results,
            error: data.error || null,
            isRunning: false,
          });
          return;
        }
        if (data.status === "failed") {
          updateAssistantMessage(msgId, {
            error: data.error || "Analysis failed",
            isRunning: false,
          });
          return;
        }
      }
    } catch {
      // continue polling
    }
    setTimeout(() => pollForResults(jobId, msgId, attempts + 1), 10000);
  }

  const hasMessages = messages.length > 0;

  const SUGGESTION_CATEGORIES: { id: string; name: string; color: string; borderHover: string; accent: string; iconBg: string; suggestions: { icon: ReactNode; label: string; text: string }[] }[] = [
    {
      id: "facebook",
      name: "Facebook & Social",
      color: "from-blue-500/15 to-blue-600/5",
      borderHover: "hover:border-blue-500/25",
      accent: "text-blue-400",
      iconBg: "group-hover:border-blue-500/20 group-hover:bg-blue-500/[0.06]",
      suggestions: [
        { icon: <FaFacebookF className="w-4 h-4" />, label: "Page Analytics", text: "Analyze top-performing Facebook pages in fitness niche" },
        { icon: <FaBullhorn className="w-4 h-4" />, label: "Ad Insights", text: "What Facebook ad strategies work for e-commerce in 2026?" },
        { icon: <FaComments className="w-4 h-4" />, label: "Engagement", text: "Compare engagement rates: carousel vs reels vs static posts" },
        { icon: <FaUsers className="w-4 h-4" />, label: "Audience", text: "Audience sentiment analysis for brand pages in tech" },
      ],
    },
    {
      id: "youtube",
      name: "YouTube & Video",
      color: "from-red-500/15 to-red-600/5",
      borderHover: "hover:border-red-500/25",
      accent: "text-red-400",
      iconBg: "group-hover:border-red-500/20 group-hover:bg-red-500/[0.06]",
      suggestions: [
        { icon: <FaYoutube className="w-4 h-4" />, label: "Viral Analysis", text: "Why did MrBeast's latest video go viral? Break it down" },
        { icon: <FaChartLine className="w-4 h-4" />, label: "Growth", text: "Best YouTube growth strategies for tech channels in 2026" },
        { icon: <FaFilm className="w-4 h-4" />, label: "Content", text: "Analyze top 10 trending YouTube shorts in gaming" },
        { icon: <FaMoneyBillWave className="w-4 h-4" />, label: "Monetization", text: "Compare YouTube vs TikTok creator earnings and strategy" },
      ],
    },
    {
      id: "shopping",
      name: "Shopping & E-commerce",
      color: "from-emerald-500/15 to-emerald-600/5",
      borderHover: "hover:border-emerald-500/25",
      accent: "text-emerald-400",
      iconBg: "group-hover:border-emerald-500/20 group-hover:bg-emerald-500/[0.06]",
      suggestions: [
        { icon: <FaShoppingCart className="w-4 h-4" />, label: "Market Trends", text: "What products are trending on Amazon right now?" },
        { icon: <FaStore className="w-4 h-4" />, label: "Platform", text: "Compare Shopify vs WooCommerce vs Etsy for small brands" },
        { icon: <FaTags className="w-4 h-4" />, label: "Pricing", text: "Analyze pricing strategies of top DTC brands in skincare" },
        { icon: <FaBoxOpen className="w-4 h-4" />, label: "Dropshipping", text: "Best dropshipping niches and supplier sentiment analysis" },
      ],
    },
    {
      id: "brand",
      name: "Brand & Competitors",
      color: "from-purple-500/15 to-purple-600/5",
      borderHover: "hover:border-purple-500/25",
      accent: "text-purple-400",
      iconBg: "group-hover:border-purple-500/20 group-hover:bg-purple-500/[0.06]",
      suggestions: [
        { icon: <FaChartBar className="w-4 h-4" />, label: "Competitive", text: "Analyze Nike vs Adidas social media engagement" },
        { icon: <FaSearch className="w-4 h-4" />, label: "Research", text: "Brand perception analysis for Tesla across platforms" },
        { icon: <FaTrophy className="w-4 h-4" />, label: "Benchmark", text: "Benchmark Apple's marketing strategy vs Samsung" },
        { icon: <FaNewspaper className="w-4 h-4" />, label: "PR & News", text: "Media sentiment analysis for OpenAI in the last month" },
      ],
    },
    {
      id: "trending",
      name: "Trending & AI",
      color: "from-amber-500/15 to-amber-600/5",
      borderHover: "hover:border-amber-500/25",
      accent: "text-amber-400",
      iconBg: "group-hover:border-amber-500/20 group-hover:bg-amber-500/[0.06]",
      suggestions: [
        { icon: <FaFire className="w-4 h-4" />, label: "Hot Topics", text: "What are the top trending topics in AI SaaS right now?" },
        { icon: <FaRobot className="w-4 h-4" />, label: "AI Tools", text: "Compare ChatGPT vs Claude vs Gemini user sentiment" },
        { icon: <FaRocket className="w-4 h-4" />, label: "Startups", text: "Analyze the hottest AI startups and their positioning" },
        { icon: <FaGlobe className="w-4 h-4" />, label: "Tech Trends", text: "What tech trends are dominating Twitter/X this week?" },
      ],
    },
  ];

  const [activeCatIndex, setActiveCatIndex] = useState(0);
  const [catFading, setCatFading] = useState(false);

  // Auto-rotate categories every 5 seconds
  useEffect(() => {
    if (hasMessages) return;
    const timer = setInterval(() => {
      setCatFading(true);
      setTimeout(() => {
        setActiveCatIndex((prev) => (prev + 1) % SUGGESTION_CATEGORIES.length);
        setCatFading(false);
      }, 300);
    }, 5000);
    return () => clearInterval(timer);
  }, [hasMessages, SUGGESTION_CATEGORIES.length]);

  const activeCat = SUGGESTION_CATEGORIES[activeCatIndex];

  return (
    <>
    {/* Transition overlay — centered chatbox matching Hero */}
    {transitionPhase === "overlay" && (
      <div className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center px-6">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-amber-500/[0.06] rounded-full blur-[120px] pointer-events-none" />
        <div className="max-w-2xl w-full relative z-10 animate-fade-in">
          <StarBorder className="w-full block" color="#f59e0b" speed="3s" thickness={2}>
            <div className="bg-card border border-line rounded-2xl p-3 shadow-xl shadow-black/20">
              <div className="flex items-center gap-2 px-3 py-2">
                <input
                  value={initialQuery}
                  readOnly
                  className="flex-1 bg-transparent text-foreground placeholder:text-muted/60 text-sm py-3 px-1 outline-none"
                  placeholder="What would you like to analyze?"
                />
                <div className="shrink-0 w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center">
                  <HiOutlineArrowUp className="w-5 h-5 text-black animate-pulse" />
                </div>
              </div>
            </div>
          </StarBorder>
        </div>
      </div>
    )}

    <div className={`h-screen bg-zinc-950 text-zinc-100 flex overflow-hidden transition-opacity duration-700 ${transitionPhase === "overlay" ? "opacity-0" : "opacity-100"}`} onClick={() => convoMenuId && setConvoMenuId(null)}>
      {/* ═══ Full Sidebar ═══ */}
      <aside
        className={`${sidebarOpen ? "w-[240px]" : "w-[60px]"} shrink-0 bg-zinc-950 border-r border-zinc-800/40 flex flex-col transition-all duration-300 ${isRevealed ? "translate-x-0 opacity-100" : "-translate-x-full opacity-0"}`}
        style={{ transitionDelay: isRevealed && withTransition ? "0.3s" : "0s" }}
      >
        {/* Brand + collapse toggle */}
        <div className="px-3 pt-5 pb-3 flex items-center justify-between">
          <div className={`flex items-center gap-2.5 ${sidebarOpen ? "" : "justify-center w-full"}`}>
            <svg width="32" height="32" viewBox="0 0 48 48" className="shrink-0">
              <polygon points="24,3 42,14 42,34 24,45 6,34 6,14" fill="#f59e0b" opacity="0.9" />
              <polygon points="24,8 37,16.5 37,31.5 24,40 11,31.5 11,16.5" fill="#0a0a0a" opacity="0.3" />
              <text x="24" y="29" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold" fontFamily="Space Grotesk, sans-serif">B</text>
            </svg>
            {sidebarOpen && <span className="text-base font-bold tracking-tight text-zinc-100">Beei</span>}
          </div>
          {sidebarOpen && (
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800/50 transition-colors"
              title="Collapse sidebar"
            >
              <HiOutlineChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Collapsed state — icon-only */}
        {!sidebarOpen ? (
          <div className="flex flex-col items-center gap-2 px-2 py-3 flex-1">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 transition-colors"
              title="Expand sidebar"
            >
              <HiOutlineChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => { setCurrentPage("home"); startNewConversation(); }}
              className="p-2 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 transition-colors border border-zinc-700/60"
              title="New Chat"
            >
              <HiOutlinePlus className="w-4 h-4" />
            </button>
            <button
              onClick={() => { setCurrentPage("home"); if (hasMessages) startNewConversation(); }}
              className={`p-2 rounded-lg border transition-colors ${currentPage === "home" ? "text-amber-400 bg-amber-500/10 border-amber-500/15" : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 border-transparent"}`}
              title="Home"
            >
              <HiOutlineHome className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage("performance")}
              className={`p-2 rounded-lg border transition-colors ${currentPage === "performance" ? "text-amber-400 bg-amber-500/10 border-amber-500/15" : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 border-transparent"}`}
              title="Performance"
            >
              <HiOutlineChartBar className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage("inbox")}
              className={`p-2 rounded-lg border transition-colors ${currentPage === "inbox" ? "text-amber-400 bg-amber-500/10 border-amber-500/15" : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 border-transparent"}`}
              title="Inbox"
            >
              <HiOutlineInbox className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage("settings")}
              className={`p-2 rounded-lg border transition-colors ${currentPage === "settings" ? "text-amber-400 bg-amber-500/10 border-amber-500/15" : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 border-transparent"}`}
              title="Settings"
            >
              <HiOutlineCog6Tooth className="w-4 h-4" />
            </button>
          </div>
        ) : (
        <>
        {/* New Chat */}
        <div className="px-4 pb-4">
          <button
            onClick={() => { setCurrentPage("home"); startNewConversation(); }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-xl border border-zinc-700/60 text-zinc-300 hover:bg-zinc-800/60 hover:border-zinc-600 transition-all duration-200"
          >
            <HiOutlinePlus className="w-4 h-4" />
            New Chat
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 space-y-6 scrollbar-thin">
          {/* Main */}
          <div>
            <button
              onClick={() => { setCurrentPage("home"); if (hasMessages) startNewConversation(); }}
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-xl border transition-colors ${currentPage === "home" ? "bg-amber-500/10 text-amber-400 border-amber-500/15" : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 border-transparent"}`}
            >
              <HiOutlineHome className="w-[18px] h-[18px]" />
              Home
            </button>
          </div>

          {/* Other */}
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-zinc-600 mb-2">Other</p>
            <button onClick={() => setCurrentPage("performance")} className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl border transition-colors ${currentPage === "performance" ? "bg-amber-500/10 text-amber-400 border-amber-500/15 font-medium" : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 border-transparent"}`}>
              <HiOutlineChartBar className="w-[18px] h-[18px]" />
              Performance
            </button>
            <button onClick={() => setCurrentPage("inbox")} className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl border transition-colors ${currentPage === "inbox" ? "bg-amber-500/10 text-amber-400 border-amber-500/15 font-medium" : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 border-transparent"}`}>
              <HiOutlineInbox className="w-[18px] h-[18px]" />
              Inbox
            </button>
          </div>

          {/* Library — Conversations */}
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-zinc-600 mb-2">Library</p>
            {/* Conversation list */}
            <div className="mt-1 space-y-0.5">
              {conversations.filter((c) => !c.archived).slice(0, 8).map((convo) => (
                <div key={convo.id} className="relative group">
                  <button
                    onClick={() => { setCurrentPage("home"); loadConversation(convo.id); }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-[13px] rounded-xl transition-all duration-200 ${
                      activeConvoId === convo.id
                        ? "text-zinc-100 bg-zinc-800/60 border border-zinc-700/40"
                        : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/30 border border-transparent"
                    }`}
                  >
                    <HiOutlineChatBubbleLeftRight className="w-3.5 h-3.5 shrink-0 opacity-50" />
                    <span className="truncate flex-1 text-left">{convo.title}</span>
                  </button>

                  {/* Action menu trigger */}
                  <button
                    onClick={(e) => { e.stopPropagation(); setConvoMenuId(convoMenuId === convo.id ? null : convo.id); }}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-zinc-600 hover:text-zinc-300 hover:bg-zinc-700/50 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <HiOutlineEllipsisHorizontal className="w-3.5 h-3.5" />
                  </button>

                  {/* Action dropdown */}
                  {convoMenuId === convo.id && (
                    <div className="absolute right-0 top-full mt-1 z-50 w-44 bg-zinc-900 border border-zinc-700/60 rounded-xl shadow-xl shadow-black/30 py-1 animate-fade-in">
                      <button
                        onClick={() => viewConvoReport(convo.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 transition-colors"
                      >
                        <HiOutlineClipboardDocumentCheck className="w-3.5 h-3.5" />
                        Reports
                      </button>
                      <button
                        onClick={() => shareConversation(convo.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 transition-colors"
                      >
                        <HiOutlineShare className="w-3.5 h-3.5" />
                        Share
                      </button>
                      <button
                        onClick={() => archiveConversation(convo.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 transition-colors"
                      >
                        <HiOutlineArchiveBox className="w-3.5 h-3.5" />
                        Archive
                      </button>
                      <div className="mx-2 my-1 h-px bg-zinc-800" />
                      <button
                        onClick={() => confirmDelete(convo.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                      >
                        <HiOutlineTrash className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  )}

                  {/* Share dropdown */}
                  {shareMenuId === convo.id && (
                    <div className="absolute right-0 top-full mt-1 z-50 w-52 bg-zinc-900 border border-zinc-700/60 rounded-xl shadow-xl shadow-black/30 py-1.5 animate-fade-in">
                      <p className="px-3 pb-1.5 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Share via</p>
                      <button
                        onClick={() => handleCopyLink(convo.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 transition-colors"
                      >
                        <HiOutlineLink className="w-3.5 h-3.5" />
                        Copy to clipboard
                      </button>
                      <div className="mx-2 my-1 h-px bg-zinc-800" />
                      <button
                        onClick={() => handleSocialShare("twitter", convo.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 transition-colors"
                      >
                        <FaTwitter className="w-3.5 h-3.5" />
                        X (Twitter)
                      </button>
                      <button
                        onClick={() => handleSocialShare("whatsapp", convo.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-[#25D366] hover:bg-green-500/10 transition-colors"
                      >
                        <FaWhatsapp className="w-3.5 h-3.5" />
                        WhatsApp
                      </button>
                      <button
                        onClick={() => handleSocialShare("linkedin", convo.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-[#0A66C2] hover:bg-blue-500/10 transition-colors"
                      >
                        <FaLinkedinIn className="w-3.5 h-3.5" />
                        LinkedIn
                      </button>
                      <button
                        onClick={() => handleSocialShare("telegram", convo.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-[#26A5E4] hover:bg-sky-500/10 transition-colors"
                      >
                        <FaTelegramPlane className="w-3.5 h-3.5" />
                        Telegram
                      </button>
                      <button
                        onClick={() => handleSocialShare("facebook", convo.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-[#1877F2] hover:bg-blue-500/10 transition-colors"
                      >
                        <FaFacebookF className="w-3.5 h-3.5" />
                        Facebook
                      </button>
                      <button
                        onClick={() => handleSocialShare("reddit", convo.id)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-[#FF4500] hover:bg-orange-500/10 transition-colors"
                      >
                        <FaRedditAlien className="w-3.5 h-3.5" />
                        Reddit
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {conversations.filter((c) => !c.archived).length === 0 && (
                <p className="px-3 py-2 text-[11px] text-zinc-700">No conversations yet</p>
              )}
            </div>

            {/* Archived folder */}
            {conversations.filter((c) => c.archived).length > 0 && (
              <div className="mt-2 space-y-0.5">
                <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-zinc-700 mb-1">Archived</p>
                {conversations.filter((c) => c.archived).slice(0, 5).map((convo) => (
                  <div key={convo.id} className="relative group">
                    <button
                      onClick={() => { setCurrentPage("home"); loadConversation(convo.id); }}
                      className="w-full flex items-center gap-2.5 px-3 py-1.5 text-[12px] rounded-lg text-zinc-600 hover:text-zinc-400 hover:bg-zinc-800/30 border border-transparent transition-all duration-200"
                    >
                      <HiOutlineArchiveBox className="w-3 h-3 shrink-0 opacity-40" />
                      <span className="truncate flex-1 text-left">{convo.title}</span>
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); confirmDelete(convo.id); }}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-zinc-700 hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all"
                      title="Delete"
                    >
                      <HiOutlineTrash className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Settings section */}
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-zinc-600 mb-2">Settings</p>
            <button onClick={() => setCurrentPage("integration")} className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl border transition-colors ${currentPage === "integration" ? "bg-amber-500/10 text-amber-400 border-amber-500/15 font-medium" : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 border-transparent"}`}>
              <HiOutlinePuzzlePiece className="w-[18px] h-[18px]" />
              Integration
            </button>
            <button onClick={() => setCurrentPage("team")} className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl border transition-colors ${currentPage === "team" ? "bg-amber-500/10 text-amber-400 border-amber-500/15 font-medium" : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 border-transparent"}`}>
              <HiOutlineUserGroup className="w-[18px] h-[18px]" />
              Team Member
            </button>
            <button onClick={() => setCurrentPage("automation")} className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl border transition-colors ${currentPage === "automation" ? "bg-amber-500/10 text-amber-400 border-amber-500/15 font-medium" : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 border-transparent"}`}>
              <HiOutlineBolt className="w-[18px] h-[18px]" />
              Automation
            </button>
          </div>
        </nav>

        {/* Bottom section */}
        <div className="border-t border-zinc-800/40 p-3 space-y-2">
          <button
            onClick={() => setCurrentPage("settings")}
            className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-xl border transition-colors ${currentPage === "settings" ? "bg-amber-500/10 text-amber-400 border-amber-500/15 font-medium" : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 border-transparent"}`}
          >
            <HiOutlineCog6Tooth className="w-[18px] h-[18px]" />
            Settings
          </button>

          {/* User profile */}
          <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-zinc-900/60 border border-zinc-800/40">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
              B
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-zinc-200 truncate">Beei User</p>
              <p className="text-[11px] text-zinc-600 truncate">Swarm Analytics</p>
            </div>
            <HiOutlineChevronUpDown className="w-4 h-4 text-zinc-600 shrink-0" />
          </div>
        </div>
        </>
        )}
      </aside>

      {/* ═══ Main Content ═══ */}
      <div className="flex-1 flex min-w-0">

      {/* ── Page views (non-chat) ── */}
      {currentPage === "performance" && <PerformancePage />}
      {currentPage === "inbox" && <InboxPage />}
      {currentPage === "integration" && <IntegrationPage />}
      {currentPage === "team" && <TeamPage />}
      {currentPage === "automation" && <AutomationPage />}
      {currentPage === "settings" && <SettingsPage />}

      {/* ── Chat + Canvas (home view) ── */}
      {currentPage === "home" && (<>
        {/* ── Chat Panel ── */}
        <div className={`flex flex-col min-w-0 bg-zinc-900/30 transition-all duration-500 ${canvasData ? "w-[420px] shrink-0 border-r border-zinc-800/30" : "flex-1"}`}>
        {/* Top bar */}
        <header
          className={`shrink-0 relative z-10 transition-all duration-500 ${isRevealed ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0"}`}
          style={{ transitionDelay: isRevealed && withTransition ? "0.15s" : "0s" }}
        >
          <div className="absolute bottom-0 left-0 right-0 h-px bg-zinc-800/40" />
          <div className="px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-zinc-300">Beei Swarm 1.0</span>
              <svg className="w-3.5 h-3.5 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
              {isAnyRunning && (
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 font-medium border border-amber-500/15 animate-pulse flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  Processing
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button className="p-2 text-zinc-500 hover:text-zinc-300 rounded-lg hover:bg-zinc-800/50 transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></svg>
              </button>
              <button className="p-2 text-zinc-500 hover:text-zinc-300 rounded-lg hover:bg-zinc-800/50 transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
              </button>
            </div>
          </div>
        </header>

        {/* Chat Area */}
        <div
          ref={scrollRef}
          className={`flex-1 overflow-y-auto transition-opacity duration-500 ${isRevealed ? "opacity-100" : "opacity-0"}`}
          style={{ transitionDelay: isRevealed && withTransition ? "0.4s" : "0s" }}
        >
          {!hasMessages ? (
            /* ═══════ WELCOME SCREEN ═══════ */
            <div className="h-full flex flex-col items-center justify-center px-6 relative">
              <div className="max-w-2xl w-full space-y-8 relative">
                {/* Centered logo + heading */}
                <div className="text-center space-y-5 animate-fade-in">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/15 to-amber-600/5 border border-amber-500/20">
                    <svg width="40" height="40" viewBox="0 0 48 48">
                      <polygon points="24,3 42,14 42,34 24,45 6,34 6,14" fill="#f59e0b" opacity="0.9" />
                      <polygon points="24,8 37,16.5 37,31.5 24,40 11,31.5 11,16.5" fill="#0a0a0a" opacity="0.3" />
                      <text x="24" y="29" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold" fontFamily="Space Grotesk, sans-serif">B</text>
                    </svg>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-zinc-100 tracking-tight">
                    What can I help you with today?
                  </h1>
                </div>

                {/* Central chat input */}
                <div className="animate-fade-in" style={{ animationDelay: "0.1s", animationFillMode: "both" }}>
                  <form onSubmit={handleSubmit}>
                    {/* Voice caption bar */}
                    {isListening && (
                      <div className="mb-2 flex items-center gap-2.5 px-4 py-2.5 bg-zinc-900/80 border border-amber-500/20 rounded-xl animate-fade-in">
                        <div className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                          <span className="w-1 h-3 rounded-full bg-amber-500/60 animate-[pulse_1s_ease-in-out_infinite_0.15s]" />
                          <span className="w-1 h-4 rounded-full bg-amber-400/80 animate-[pulse_1s_ease-in-out_infinite_0.3s]" />
                          <span className="w-1 h-2.5 rounded-full bg-amber-500/60 animate-[pulse_1s_ease-in-out_infinite_0.45s]" />
                          <span className="w-1 h-3.5 rounded-full bg-amber-500/40 animate-[pulse_1s_ease-in-out_infinite_0.6s]" />
                        </div>
                        <span className="text-xs text-zinc-400 italic truncate flex-1">
                          {voiceCaption || "Listening — speak now..."}
                        </span>
                        <button
                          type="button"
                          onClick={() => { setIsListening(false); setVoiceCaption(""); }}
                          className="text-[10px] font-semibold text-amber-500 hover:text-amber-400 transition-colors cursor-pointer px-2 py-0.5 rounded-md border border-amber-500/20 hover:bg-amber-500/10"
                        >
                          STOP
                        </button>
                      </div>
                    )}
                    <div className="relative bg-zinc-900/80 border border-zinc-700/50 rounded-2xl shadow-lg shadow-black/10 focus-within:border-amber-500/30 focus-within:shadow-amber-500/[0.04] transition-all duration-300"
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                    >
                      {/* Drag overlay */}
                      {isDragging && (
                        <div className="absolute inset-0 z-20 rounded-2xl border-2 border-dashed border-amber-500/50 bg-amber-500/[0.06] flex items-center justify-center pointer-events-none">
                          <p className="text-sm text-amber-400 font-medium">Drop files here</p>
                        </div>
                      )}
                      {/* Attachment button (left) */}
                      <div className="absolute left-3 top-3">
                        <button
                          type="button"
                          title="Attach file"
                          onClick={() => fileInputRef.current?.click()}
                          className="p-2.5 rounded-xl text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700/50 transition-all duration-200 cursor-pointer"
                        >
                          <HiOutlinePaperClip className="w-5 h-5" />
                        </button>
                      </div>
                      <textarea
                        ref={textareaRef}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSubmit(e);
                          }
                        }}
                        placeholder="Ask me anything ..."
                        rows={1}
                        disabled={isAnyRunning}
                        className="w-full py-4 pl-14 pr-5 bg-transparent text-sm text-zinc-100 placeholder-zinc-500 resize-none focus:outline-none disabled:opacity-40 min-h-[52px] max-h-[160px]"
                        style={{ fieldSizing: "content" } as React.CSSProperties}
                      />
                      {/* Attachment preview cards */}
                      {attachments.length > 0 && (
                        <div className="flex gap-1.5 px-4 pb-2 pt-1 flex-wrap">
                          {attachments.map((att, i) => (
                            <div key={`${att.file.name}-${i}`} className="relative w-[104px] bg-zinc-800/70 border border-zinc-700/40 rounded-lg overflow-hidden group/att">
                              {/* Close button */}
                              <button type="button" onClick={() => removeAttachment(i)} className="absolute top-1 right-1 z-10 p-0.5 rounded-full bg-black/50 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer backdrop-blur-sm">
                                <HiOutlineXMark className="w-2.5 h-2.5" />
                              </button>
                              {/* Preview area */}
                              {att.kind === "image" && att.preview ? (
                                <div className="w-full h-[52px] bg-zinc-900/50">
                                  <img src={att.preview} alt={att.file.name} className="w-full h-full object-cover" />
                                </div>
                              ) : att.kind === "text" && att.preview ? (
                                <div className="w-full h-[52px] px-1.5 py-1 bg-zinc-900/40 overflow-hidden">
                                  <pre className="text-[7px] leading-[1.3] text-zinc-500 font-mono whitespace-pre-wrap break-all">{att.preview}</pre>
                                </div>
                              ) : (
                                <div className="w-full h-[52px] flex items-center justify-center bg-zinc-900/40">
                                  <HiOutlineDocumentText className="w-5 h-5 text-amber-500/40" />
                                </div>
                              )}
                              {/* File info footer */}
                              <div className="px-1.5 py-1 border-t border-zinc-700/30">
                                <p className="text-[8px] text-zinc-300 truncate font-medium">{att.file.name}</p>
                                <p className="text-[7px] text-zinc-600">{formatFileSize(att.file.size)}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {/* Bottom action bar inside input */}
                      <div className="flex items-center justify-between px-4 pb-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {AGENT_MODES.map((m) => {
                            const Icon = m.icon;
                            const isActive = activeMode === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => setActiveMode(m.id)}
                                className={`group/mode relative flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-full border transition-all duration-200 cursor-pointer ${
                                  isActive
                                    ? `${m.activeBg} ${m.color} ${m.activeBorder} shadow-sm ${m.activeGlow}`
                                    : "text-zinc-500 border-zinc-800/60 hover:bg-zinc-800/50 hover:text-zinc-300 hover:border-zinc-700/60"
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                                {m.label}
                                {/* Tooltip */}
                                <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700/60 shadow-xl opacity-0 group-hover/mode:opacity-100 transition-opacity duration-150 whitespace-nowrap z-50">
                                  <span className="block text-[11px] font-semibold text-zinc-200">{m.desc}</span>
                                  <span className="block text-[10px] text-zinc-500 mt-0.5">{m.agents}</span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                          {/* Voice Agent */}
                          <button
                            type="button"
                            onClick={() => { setIsListening((v) => !v); if (isListening) setVoiceCaption(""); }}
                            title={isListening ? "Stop listening" : "Voice agent — speak your query"}
                            className={`group/voice relative p-2 rounded-xl border transition-all duration-300 cursor-pointer ${
                              isListening
                                ? "bg-amber-500/15 text-amber-400 border-amber-500/30 shadow-lg shadow-amber-500/20"
                                : "text-zinc-400 border-zinc-800/50 hover:text-amber-400 hover:bg-amber-500/10 hover:border-amber-500/20"
                            }`}
                          >
                            {isListening && (
                              <span className="absolute inset-0 rounded-xl bg-amber-500/20 animate-ping" />
                            )}
                            <svg className="w-4.5 h-4.5 relative z-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                              <line x1="12" y1="19" x2="12" y2="22" />
                              <path d="M8 22h8" />
                              <path className={`transition-opacity duration-300 ${isListening ? "opacity-100" : "opacity-0"}`} d="M5 8c-1.5-1-2.5-2.5-2.5-4" strokeDasharray="3 3" />
                              <path className={`transition-opacity duration-300 ${isListening ? "opacity-100" : "opacity-0"}`} d="M19 8c1.5-1 2.5-2.5 2.5-4" strokeDasharray="3 3" />
                            </svg>
                            {/* Tooltip */}
                            <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700/60 shadow-xl opacity-0 group-hover/voice:opacity-100 transition-opacity duration-150 whitespace-nowrap z-50">
                              <span className="block text-[11px] font-semibold text-zinc-200">{isListening ? "Listening..." : "Voice Agent"}</span>
                              <span className="block text-[10px] text-zinc-500 mt-0.5">Speak your query hands-free</span>
                            </span>
                          </button>
                          {/* Submit */}
                          <button
                            type="submit"
                            disabled={isAnyRunning || !query.trim()}
                            className="p-2 bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:cursor-not-allowed text-black rounded-xl transition-all duration-200 hover:shadow-md hover:shadow-amber-500/20"
                          >
                            {isAnyRunning ? (
                              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="31" strokeLinecap="round" />
                              </svg>
                            ) : (
                              <HiOutlineArrowUp className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </form>
                </div>

                {/* Category tabs */}
                <div className="flex items-center justify-center gap-1.5 animate-fade-in" style={{ animationDelay: "0.15s", animationFillMode: "both" }}>
                  {SUGGESTION_CATEGORIES.map((cat, i) => (
                    <button
                      key={cat.id}
                      onClick={() => { setCatFading(true); setTimeout(() => { setActiveCatIndex(i); setCatFading(false); }, 200); }}
                      className={`px-3 py-1.5 text-[11px] font-semibold rounded-full border transition-all duration-300 ${
                        i === activeCatIndex
                          ? `${cat.accent} bg-zinc-800/60 border-zinc-700/60`
                          : "text-zinc-600 border-transparent hover:text-zinc-400 hover:bg-zinc-900/50"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>

                {/* Suggestion cards */}
                <div
                  className={`grid grid-cols-1 sm:grid-cols-3 gap-3 transition-all duration-300 ${
                    catFading ? "opacity-0 translate-y-2" : "opacity-100 translate-y-0"
                  }`}
                  style={{ animationDelay: "0.2s" }}
                >
                  {activeCat.suggestions.slice(0, 3).map((s, i) => (
                    <button
                      key={`${activeCat.id}-${i}`}
                      onClick={() => { setQuery(s.text); textareaRef.current?.focus(); }}
                      className={`group relative flex flex-col gap-3 p-4 text-left bg-zinc-900/60 border border-zinc-800/50 rounded-2xl overflow-hidden transition-all duration-300 ${activeCat.borderHover} hover:shadow-lg hover:shadow-amber-500/[0.03] hover:bg-zinc-800/40`}
                    >
                      <HiOutlineBookmarkSquare className="w-5 h-5 text-zinc-600 group-hover:text-amber-400 transition-colors" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-200 mb-1">{s.label}</p>
                        <p className="text-xs text-zinc-500 group-hover:text-zinc-400 transition-colors leading-relaxed line-clamp-2">{s.text}</p>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Auto-rotate dots */}
                <div className="flex items-center justify-center gap-1.5">
                  {SUGGESTION_CATEGORIES.map((_, i) => (
                    <div
                      key={i}
                      className={`h-1 rounded-full transition-all duration-500 ${
                        i === activeCatIndex ? "w-6 bg-amber-500/60" : "w-1.5 bg-zinc-800"
                      }`}
                    />
                  ))}
                </div>

                {/* Footer */}
                <p className="text-center text-xs text-zinc-600">
                  Beei deploys AI agents for live data analysis.{" "}
                  <Link href="/" className="text-zinc-500 underline decoration-zinc-700 hover:text-zinc-400 transition-colors">
                    Privacy & Analytics
                  </Link>
                </p>
              </div>
            </div>
          ) : (
            /* ═══════ MESSAGE THREAD ═══════ */
            <div className={`${canvasData ? "" : "max-w-3xl"} mx-auto w-full px-4 py-6 space-y-1`}>
              {messages.map((msg) => (
                <div key={msg.id}>
                  {msg.role === "user" ? (
                    /* ── User bubble ── */
                    <div className="flex justify-end mb-4 animate-fade-in">
                      <div className={`${canvasData ? "max-w-[90%]" : "max-w-[70%]"} relative group`}>
                        <div className="px-4 py-2.5 bg-amber-500/[0.12] border border-amber-500/20 rounded-2xl rounded-br-sm">
                          <p className="text-sm text-zinc-100 leading-relaxed">{msg.query}</p>
                        </div>
                        {/* User message actions */}
                        <div className="flex justify-end gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <button
                            onClick={() => { navigator.clipboard.writeText(msg.query); }}
                            title="Copy"
                            className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800/60 transition-colors"
                          >
                            <HiOutlineClipboard className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => { setQuery(msg.query); textareaRef.current?.focus(); }}
                            title="Edit"
                            className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800/60 transition-colors"
                          >
                            <HiOutlinePencilSquare className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* ── Assistant reply ── */
                    <div className="mb-6 animate-fade-in group">
                      {/* Header row */}
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded-md bg-gradient-to-br from-amber-500/20 to-amber-600/5 border border-amber-500/15 flex items-center justify-center">
                          <svg width="14" height="14" viewBox="0 0 48 48">
                            <polygon points="24,3 42,14 42,34 24,45 6,34 6,14" fill="#f59e0b" opacity="0.9" />
                            <text x="24" y="30" textAnchor="middle" fill="white" fontSize="18" fontWeight="bold" fontFamily="Space Grotesk, sans-serif">B</text>
                          </svg>
                        </div>
                        <span className="text-[11px] font-semibold text-zinc-500">Beei</span>
                        {!msg.conversational && !msg.error && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400/60 border border-amber-500/10 font-medium">
                            Research
                          </span>
                        )}
                        {msg.isRunning && (
                          <div className="flex items-center gap-1 ml-1">
                            <span className="w-1 h-1 rounded-full bg-amber-400 animate-pulse" />
                            <span className="w-1 h-1 rounded-full bg-amber-400 animate-pulse [animation-delay:0.15s]" />
                            <span className="w-1 h-1 rounded-full bg-amber-400 animate-pulse [animation-delay:0.3s]" />
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="pl-8">
                        {/* Conversational reply */}
                        {msg.conversational && (
                          <div className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
                            {msg.conversational.split(/(\*\*.*?\*\*)/g).map((part, i) => {
                              if (part.startsWith("**") && part.endsWith("**")) {
                                return <strong key={i} className="text-amber-400 font-semibold">{part.slice(2, -2)}</strong>;
                              }
                              // Handle bullet points with • 
                              if (part.includes("•")) {
                                return <span key={i}>{part.split("\n").map((line, j) => {
                                  if (line.trim().startsWith("•")) {
                                    return <span key={j} className="block pl-1 py-0.5">{line}</span>;
                                  }
                                  return <span key={j}>{line}{j < part.split("\n").length - 1 ? "\n" : ""}</span>;
                                })}</span>;
                              }
                              return <span key={i}>{part}</span>;
                            })}
                          </div>
                        )}

                        {/* Analysis in progress */}
                        {msg.isRunning && (
                          <div className="p-3 bg-zinc-900/50 rounded-xl border border-zinc-800/30">
                            <AnalysisProgress events={msg.events} />
                          </div>
                        )}

                        {/* Error */}
                        {msg.error && !msg.isRunning && (
                          <div className="flex items-start gap-2 p-3 bg-red-950/20 border border-red-900/20 rounded-xl">
                            <HiOutlineXMark className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                            <p className="text-sm text-red-400/90 leading-relaxed">{msg.error}</p>
                          </div>
                        )}

                        {/* Research results — compact summary + open canvas */}
                        {msg.results && !msg.isRunning && (
                          <div className="space-y-3">
                            {/* Quick summary card */}
                            <div className="p-3 bg-zinc-900/50 rounded-xl border border-zinc-800/30 space-y-2">
                              {msg.results.synthesis?.executiveSummary && (
                                <div className="space-y-1.5">
                                  <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-500/50">Key Findings</p>
                                  {msg.results.synthesis.executiveSummary.slice(0, canvasData ? 2 : 3).map((item, i) => (
                                    <div key={i} className="flex gap-2 text-sm text-zinc-300 leading-relaxed">
                                      <span className="text-amber-500/40 mt-0.5 shrink-0">▸</span>
                                      <span>{item}</span>
                                    </div>
                                  ))}
                                  {(msg.results.synthesis.executiveSummary.length > (canvasData ? 2 : 3)) && (
                                    <p className="text-[11px] text-zinc-600 pl-4">
                                      +{msg.results.synthesis.executiveSummary.length - (canvasData ? 2 : 3)} more findings
                                    </p>
                                  )}
                                </div>
                              )}
                              {/* Quick stats row */}
                              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-zinc-800/30">
                                {msg.results.critic?.overallQuality && (
                                  <span className={`text-[10px] px-1.5 py-0.5 font-mono rounded ${
                                    msg.results.critic.overallQuality >= 80 ? "bg-emerald-500/10 text-emerald-400" :
                                    msg.results.critic.overallQuality >= 50 ? "bg-amber-500/10 text-amber-400" :
                                    "bg-red-500/10 text-red-400"
                                  }`}>
                                    Quality: {msg.results.critic.overallQuality}
                                  </span>
                                )}
                                {msg.results.trends?.trends && (
                                  <span className="text-[10px] text-zinc-600">{msg.results.trends.trends.length} trends</span>
                                )}
                                {msg.results.sentiment && (
                                  <span className="text-[10px] text-zinc-600">Sentiment: {msg.results.sentiment.overall}</span>
                                )}
                                {msg.results.actions?.actions && (
                                  <span className="text-[10px] text-zinc-600">{msg.results.actions.actions.length} actions</span>
                                )}
                              </div>
                            </div>

                            {/* Open canvas button */}
                            <button
                              onClick={() => setCanvasData({
                                query: msg.query,
                                results: msg.results as unknown as Record<string, unknown>,
                                timestamp: new Date().toISOString(),
                              })}
                              className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-amber-400/80 bg-amber-500/[0.06] border border-amber-500/15 rounded-xl hover:bg-amber-500/10 hover:text-amber-400 transition-all"
                            >
                              <HiOutlineDocumentText className="w-4 h-4" />
                              Open full research paper
                              <HiOutlineSparkles className="w-3 h-3 ml-auto opacity-50" />
                            </button>

                            {/* Inline ReportView when canvas is closed */}
                            {!canvasData && (
                              <ReportView results={msg.results} />
                            )}
                          </div>
                        )}

                        {/* Follow-up suggestions */}
                        {msg.followUps && msg.followUps.length > 0 && !msg.isRunning && (
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {msg.followUps.map((fu, i) => (
                              <button
                                key={i}
                                onClick={() => { setQuery(fu); textareaRef.current?.focus(); }}
                                className="text-[11px] px-2.5 py-1.5 bg-zinc-900/50 border border-zinc-800/40 rounded-lg text-zinc-500 hover:text-amber-400 hover:border-amber-500/20 transition-all text-left"
                              >
                                {fu}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Assistant message actions */}
                        {!msg.isRunning && (
                          <div className={`flex items-center gap-1 mt-2 transition-opacity duration-200 ${shareMenuId?.startsWith("msg-") ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
                            <button
                              onClick={() => submitQuery(msg.query)}
                              title="Retry"
                              className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800/60 transition-colors"
                            >
                              <HiOutlineArrowPath className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                const text = msg.conversational || msg.results?.synthesis?.executiveSummary?.join("\n") || msg.query;
                                navigator.clipboard.writeText(text);
                              }}
                              title="Copy"
                              className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800/60 transition-colors"
                            >
                              <HiOutlineClipboard className="w-3.5 h-3.5" />
                            </button>
                            <div className="relative" ref={shareMenuId === `msg-${msg.id}` ? shareMenuRef : undefined}>
                              <button
                                onClick={() => setShareMenuId((prev) => prev === `msg-${msg.id}` ? null : `msg-${msg.id}`)}
                                title="Share"
                                className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800/60 transition-colors"
                              >
                                <HiOutlineShare className="w-3.5 h-3.5" />
                              </button>
                              {shareMenuId === `msg-${msg.id}` && (
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 w-52 bg-zinc-900 border border-zinc-700/60 rounded-xl shadow-xl shadow-black/30 py-1.5 animate-fade-in">
                                  <p className="px-3 pb-1.5 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Share via</p>
                                  <button
                                    onClick={() => { handleCopyLink(activeConvoId || ""); setShareMenuId(null); }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 transition-colors"
                                  >
                                    <HiOutlineLink className="w-3.5 h-3.5" />
                                    Copy to clipboard
                                  </button>
                                  <div className="mx-2 my-1 h-px bg-zinc-800" />
                                  <button
                                    onClick={() => handleSocialShare("twitter", activeConvoId || "")}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 transition-colors"
                                  >
                                    <FaTwitter className="w-3.5 h-3.5" />
                                    X (Twitter)
                                  </button>
                                  <button
                                    onClick={() => handleSocialShare("whatsapp", activeConvoId || "")}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-[#25D366] hover:bg-green-500/10 transition-colors"
                                  >
                                    <FaWhatsapp className="w-3.5 h-3.5" />
                                    WhatsApp
                                  </button>
                                  <button
                                    onClick={() => handleSocialShare("linkedin", activeConvoId || "")}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-[#0A66C2] hover:bg-blue-500/10 transition-colors"
                                  >
                                    <FaLinkedinIn className="w-3.5 h-3.5" />
                                    LinkedIn
                                  </button>
                                  <button
                                    onClick={() => handleSocialShare("telegram", activeConvoId || "")}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-[#26A5E4] hover:bg-sky-500/10 transition-colors"
                                  >
                                    <FaTelegramPlane className="w-3.5 h-3.5" />
                                    Telegram
                                  </button>
                                  <button
                                    onClick={() => handleSocialShare("facebook", activeConvoId || "")}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-[#1877F2] hover:bg-blue-500/10 transition-colors"
                                  >
                                    <FaFacebookF className="w-3.5 h-3.5" />
                                    Facebook
                                  </button>
                                  <button
                                    onClick={() => handleSocialShare("reddit", activeConvoId || "")}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-400 hover:text-[#FF4500] hover:bg-orange-500/10 transition-colors"
                                  >
                                    <FaRedditAlien className="w-3.5 h-3.5" />
                                    Reddit
                                  </button>
                                </div>
                              )}
                            </div>
                            {msg.results && (
                              <button
                                onClick={() => setCanvasData({
                                  query: msg.query,
                                  results: msg.results as unknown as Record<string, unknown>,
                                  timestamp: new Date().toISOString(),
                                })}
                                title="Reports"
                                className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800/60 transition-colors"
                              >
                                <HiOutlineClipboardDocumentCheck className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              onClick={() => {
                                const modes = ["research", "quick", "deep"];
                                const currentLabel = msg.results ? "research" : "quick";
                                const nextIdx = (modes.indexOf(currentLabel) + 1) % modes.length;
                                setQuery(`[${modes[nextIdx]}] ${msg.query}`);
                                textareaRef.current?.focus();
                              }}
                              title="Change Mode"
                              className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800/60 transition-colors"
                            >
                              <HiOutlineAdjustmentsHorizontal className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ═══════ INPUT AREA (only when messages exist) ═══════ */}
        {hasMessages && (
          <div
            className={`sticky bottom-0 z-10 shrink-0 pointer-events-none transition-all duration-500 ${isRevealed ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"}`}
            style={{ transitionDelay: isRevealed && withTransition ? "0.2s" : "0s" }}
          >
            <div className={`${canvasData ? "" : "max-w-3xl"} mx-auto px-4 pb-4 pt-2 pointer-events-auto`}>
              <form onSubmit={handleSubmit}>
                {/* Voice caption bar */}
                {isListening && (
                  <div className="mb-2 flex items-center gap-2.5 px-4 py-2.5 bg-zinc-900/80 backdrop-blur-xl border border-amber-500/20 rounded-xl animate-fade-in">
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                      <span className="w-1 h-3 rounded-full bg-amber-500/60 animate-[pulse_1s_ease-in-out_infinite_0.15s]" />
                      <span className="w-1 h-4 rounded-full bg-amber-400/80 animate-[pulse_1s_ease-in-out_infinite_0.3s]" />
                      <span className="w-1 h-2.5 rounded-full bg-amber-500/60 animate-[pulse_1s_ease-in-out_infinite_0.45s]" />
                      <span className="w-1 h-3.5 rounded-full bg-amber-500/40 animate-[pulse_1s_ease-in-out_infinite_0.6s]" />
                    </div>
                    <span className="text-xs text-zinc-400 italic truncate flex-1">
                      {voiceCaption || "Listening — speak now..."}
                    </span>
                    <button
                      type="button"
                      onClick={() => { setIsListening(false); setVoiceCaption(""); }}
                      className="text-[10px] font-semibold text-amber-500 hover:text-amber-400 transition-colors cursor-pointer px-2 py-0.5 rounded-md border border-amber-500/20 hover:bg-amber-500/10"
                    >
                      STOP
                    </button>
                  </div>
                )}
                <div className="relative bg-zinc-900/90 backdrop-blur-xl border border-zinc-800/50 rounded-2xl shadow-2xl shadow-black/30 focus-within:border-amber-500/30 focus-within:shadow-amber-500/[0.06] transition-all duration-300"
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  {/* Subtle animated glow */}
                  <div className="absolute -inset-px rounded-2xl bg-gradient-to-r from-amber-500/[0.03] via-amber-400/[0.06] to-amber-500/[0.03] blur-sm animate-[inputGlow_4s_ease-in-out_infinite] pointer-events-none" />
                  {/* Drag overlay */}
                  {isDragging && (
                    <div className="absolute inset-0 z-20 rounded-2xl border-2 border-dashed border-amber-500/50 bg-amber-500/[0.06] flex items-center justify-center pointer-events-none">
                      <p className="text-sm text-amber-400 font-medium">Drop files here</p>
                    </div>
                  )}
                  {/* Attachment button (left) */}
                  <div className="absolute left-2.5 top-2.5 z-10">
                    <button
                      type="button"
                      title="Attach file"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-2 rounded-xl text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700/50 transition-all duration-200 cursor-pointer"
                    >
                      <HiOutlinePaperClip className="w-5 h-5" />
                    </button>
                  </div>
                  <textarea
                    ref={!hasMessages ? undefined : textareaRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSubmit(e);
                      }
                    }}
                    placeholder="Ask Beei to analyze anything..."
                    rows={1}
                    disabled={isAnyRunning}
                    className="relative z-[1] w-full py-3.5 pl-13 pr-4 bg-transparent text-sm text-zinc-100 placeholder-zinc-600 resize-none focus:outline-none disabled:opacity-40 min-h-[48px] max-h-[160px]"
                    style={{ fieldSizing: "content" } as React.CSSProperties}
                  />
                  {/* Attachment preview cards */}
                  {attachments.length > 0 && (
                    <div className="relative z-[1] flex gap-1.5 px-3 pb-2 pt-1 flex-wrap">
                      {attachments.map((att, i) => (
                        <div key={`${att.file.name}-${i}`} className="relative w-[104px] bg-zinc-800/70 border border-zinc-700/40 rounded-lg overflow-hidden group/att">
                          {/* Close button */}
                          <button type="button" onClick={() => removeAttachment(i)} className="absolute top-1 right-1 z-10 p-0.5 rounded-full bg-black/50 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer backdrop-blur-sm">
                            <HiOutlineXMark className="w-2.5 h-2.5" />
                          </button>
                          {/* Preview area */}
                          {att.kind === "image" && att.preview ? (
                            <div className="w-full h-[52px] bg-zinc-900/50">
                              <img src={att.preview} alt={att.file.name} className="w-full h-full object-cover" />
                            </div>
                          ) : att.kind === "text" && att.preview ? (
                            <div className="w-full h-[52px] px-1.5 py-1 bg-zinc-900/40 overflow-hidden">
                              <pre className="text-[7px] leading-[1.3] text-zinc-500 font-mono whitespace-pre-wrap break-all">{att.preview}</pre>
                            </div>
                          ) : (
                            <div className="w-full h-[52px] flex items-center justify-center bg-zinc-900/40">
                              <HiOutlineDocumentText className="w-5 h-5 text-amber-500/40" />
                            </div>
                          )}
                          {/* File info footer */}
                          <div className="px-1.5 py-1 border-t border-zinc-700/30">
                            <p className="text-[8px] text-zinc-300 truncate font-medium">{att.file.name}</p>
                            <p className="text-[7px] text-zinc-600">{formatFileSize(att.file.size)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Mode pills + submit */}
                  <div className="flex items-center justify-between px-3 pb-2.5">
                    <div className="flex items-center gap-1">
                      {AGENT_MODES.map((m) => {
                        const Icon = m.icon;
                        const isActive = activeMode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setActiveMode(m.id)}
                            className={`group/mode relative flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-full border transition-all duration-200 cursor-pointer ${
                              isActive
                                ? `${m.activeBg} ${m.color} ${m.activeBorder} shadow-sm ${m.activeGlow}`
                                : "text-zinc-500 border-transparent hover:text-zinc-300"
                            }`}
                          >
                            <Icon className="w-3 h-3" />
                            {m.label}
                            <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700/60 shadow-xl opacity-0 group-hover/mode:opacity-100 transition-opacity duration-150 whitespace-nowrap z-50">
                              <span className="block text-[10px] font-semibold text-zinc-200">{m.desc}</span>
                              <span className="block text-[9px] text-zinc-500 mt-0.5">{m.agents}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* Voice Agent */}
                      <button
                        type="button"
                        onClick={() => { setIsListening((v) => !v); if (isListening) setVoiceCaption(""); }}
                        title={isListening ? "Stop listening" : "Voice agent — speak your query"}
                        className={`group/voice relative p-2 rounded-xl border transition-all duration-300 cursor-pointer ${
                          isListening
                            ? "bg-amber-500/15 text-amber-400 border-amber-500/30 shadow-lg shadow-amber-500/20"
                            : "text-zinc-400 border-zinc-800/50 hover:text-amber-400 hover:bg-amber-500/10 hover:border-amber-500/20"
                        }`}
                      >
                        {isListening && (
                          <span className="absolute inset-0 rounded-xl bg-amber-500/20 animate-ping" />
                        )}
                        <svg className="w-4.5 h-4.5 relative z-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                          <line x1="12" y1="19" x2="12" y2="22" />
                          <path d="M8 22h8" />
                          <path className={`transition-opacity duration-300 ${isListening ? "opacity-100" : "opacity-0"}`} d="M5 8c-1.5-1-2.5-2.5-2.5-4" strokeDasharray="3 3" />
                          <path className={`transition-opacity duration-300 ${isListening ? "opacity-100" : "opacity-0"}`} d="M19 8c1.5-1 2.5-2.5 2.5-4" strokeDasharray="3 3" />
                        </svg>
                        <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700/60 shadow-xl opacity-0 group-hover/voice:opacity-100 transition-opacity duration-150 whitespace-nowrap z-50">
                          <span className="block text-[11px] font-semibold text-zinc-200">{isListening ? "Listening..." : "Voice Agent"}</span>
                          <span className="block text-[10px] text-zinc-500 mt-0.5">Speak your query hands-free</span>
                        </span>
                      </button>
                      {/* Submit */}
                      <button
                        type="submit"
                        disabled={isAnyRunning || !query.trim()}
                        className="p-2 bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:cursor-not-allowed text-black rounded-xl transition-all duration-200 hover:shadow-md hover:shadow-amber-500/20 shrink-0"
                      >
                        {isAnyRunning ? (
                          <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="31" strokeLinecap="round" />
                          </svg>
                        ) : (
                          <HiOutlineArrowUp className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
        </div>

        {/* ── Research Canvas Panel (right side) ── */}
        {canvasData && (
          <div className="flex-1 min-w-0 animate-fade-in">
            <ResearchCanvas
              data={canvasData}
              onClose={() => setCanvasData(null)}
            />
          </div>
        )}
      </>)}
      </div>
    </div>

    {/* Hidden file input (top-level so it persists across views) */}
    <input
      ref={fileInputRef}
      type="file"
      multiple
      accept=".pdf,.doc,.docx,.txt,.csv,.json,.png,.jpg,.jpeg,.webp"
      className="hidden"
      onChange={(e) => { if (e.target.files) handleFiles(e.target.files); e.target.value = ""; }}
    />

    {/* ── Delete Confirmation Modal ── */}
    {deleteConfirm && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDeleteConfirm(null)} />
        <div className="relative w-[340px] bg-zinc-900 border border-zinc-800/80 rounded-2xl shadow-2xl shadow-black/40 p-5 animate-fade-in">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/20">
              <HiOutlineExclamationTriangle className="w-5 h-5 text-red-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-zinc-100">Delete conversation?</h3>
              <p className="text-xs text-zinc-500 mt-1 leading-relaxed truncate">
                <span className="text-zinc-400">&ldquo;{deleteConfirm.title}&rdquo;</span> will be permanently removed.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 mt-5">
            <button
              onClick={() => setDeleteConfirm(null)}
              className="px-3.5 py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200 bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/50 rounded-lg transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={() => deleteConversation(deleteConfirm.id)}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-red-500/80 hover:bg-red-500 border border-red-500/50 rounded-lg transition-all cursor-pointer"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    )}

    </>
  );
}
