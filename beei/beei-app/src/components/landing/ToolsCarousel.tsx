"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  HiOutlineMap,
  HiOutlineMagnifyingGlass,
  HiOutlineBeaker,
  HiOutlineBolt,
  HiOutlineSparkles,
  HiOutlineShieldCheck,
  HiOutlineRocketLaunch,
} from "react-icons/hi2";
import ScrollReveal from "./ScrollReveal";

const AGENTS: {
  name: string;
  description: string;
  icon: ReactNode;
  color: string;
  bg: string;
}[] = [
  {
    name: "Commander",
    description:
      "Orchestrates the swarm, breaking complex queries into focused tasks for each specialized agent.",
    icon: <HiOutlineMap className="w-7 h-7" />,
    color: "text-amber-500",
    bg: "bg-amber-500/10",
  },
  {
    name: "Scouts",
    description:
      "Deploy across the web to gather data from social media, news, and databases simultaneously.",
    icon: <HiOutlineMagnifyingGlass className="w-7 h-7" />,
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  {
    name: "Normalizer",
    description:
      "Cleans, structures, and deduplicates raw data to prepare it for deep analysis.",
    icon: <HiOutlineBeaker className="w-7 h-7" />,
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
  },
  {
    name: "Analysts",
    description:
      "Extract trends, sentiment patterns, and anomalies from the structured data pool.",
    icon: <HiOutlineBolt className="w-7 h-7" />,
    color: "text-purple-500",
    bg: "bg-purple-500/10",
  },
  {
    name: "Synthesizer",
    description:
      "Combines findings from all agents into coherent, narrative-driven insights.",
    icon: <HiOutlineSparkles className="w-7 h-7" />,
    color: "text-pink-500",
    bg: "bg-pink-500/10",
  },
  {
    name: "Critic",
    description:
      "Verifies accuracy, identifies potential biases, and assigns confidence scores.",
    icon: <HiOutlineShieldCheck className="w-7 h-7" />,
    color: "text-red-500",
    bg: "bg-red-500/10",
  },
  {
    name: "Strategist",
    description:
      "Translates validated insights into actionable strategies with clear next steps.",
    icon: <HiOutlineRocketLaunch className="w-7 h-7" />,
    color: "text-cyan-500",
    bg: "bg-cyan-500/10",
  },
];

export default function ToolsCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, scrollLeft: 0 });

  const onPointerDown = (e: React.PointerEvent) => {
    const track = trackRef.current;
    if (!track) return;
    setIsDragging(true);
    dragStart.current = { x: e.clientX, scrollLeft: track.scrollLeft };
    track.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !trackRef.current) return;
    const dx = e.clientX - dragStart.current.x;
    trackRef.current.scrollLeft = dragStart.current.scrollLeft - dx;
  };

  const onPointerUp = () => setIsDragging(false);

  return (
    <section className="py-24 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-end justify-between mb-12">
          <div>
            <ScrollReveal
              baseOpacity={0.1}
              enableBlur
              baseRotation={2}
              blurStrength={3}
              textClassName="text-foreground"
            >
              Meet the swarm
            </ScrollReveal>
            <p className="text-muted max-w-md">
              Seven specialized AI agents work in concert to deliver
              comprehensive intelligence.
            </p>
          </div>
          <span className="hidden sm:block text-sm text-muted/50 select-none">
            Drag →
          </span>
        </div>

        <div
          ref={trackRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className={`flex gap-4 overflow-x-auto pb-4 ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
          style={{
            scrollbarWidth: "none",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {AGENTS.map((agent) => (
            <div
              key={agent.name}
              className="shrink-0 w-72 p-6 rounded-2xl bg-card border border-line/50 hover:border-amber-500/20 transition-all duration-300 select-none"
            >
              <div
                className={`w-12 h-12 rounded-xl ${agent.bg} flex items-center justify-center ${agent.color} mb-4`}
              >
                {agent.icon}
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">
                {agent.name}
              </h3>
              <p className="text-sm text-muted leading-relaxed">
                {agent.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
