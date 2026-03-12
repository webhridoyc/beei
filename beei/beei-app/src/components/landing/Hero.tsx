"use client";

import { useEffect, useRef, useState } from "react";
import { HiOutlineArrowRight } from "react-icons/hi2";
import { useRouter } from "next/navigation";
import ShinyText from "./ShinyText";
import StarBorder from "./StarBorder";

export default function Hero() {
  const [activeTab, setActiveTab] = useState<"analyze" | "monitor">("analyze");
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const navigateToDashboard = () => {
    const url = query.trim()
      ? `/dashboard?q=${encodeURIComponent(query.trim())}&enter=1`
      : "/dashboard";
    router.push(url);
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.style.opacity = "0";
    el.style.transform = "translateY(24px)";
    requestAnimationFrame(() => {
      el.style.transition = "opacity 0.8s ease, transform 0.8s ease";
      el.style.opacity = "1";
      el.style.transform = "translateY(0)";
    });
  }, []);

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center px-6 pt-24 pb-16 overflow-hidden">
      {/* Background gradients */}
      <div className="absolute inset-0 bg-gradient-to-b from-amber-500/[0.04] via-transparent to-transparent pointer-events-none" />
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-amber-500/[0.06] rounded-full blur-[120px] pointer-events-none" />

      <div ref={containerRef} className="relative z-10 max-w-4xl mx-auto text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface border border-line text-sm text-muted mb-8">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Now in public beta
        </div>

        {/* Heading with ShinyText */}
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.08] mb-6">
          <span className="text-foreground">Analyze with AI —</span>
          <br />
          <span className="font-serif italic text-amber-500">the future of</span>{" "}
          <ShinyText
            text="intelligence"
            speed={3}
            color="var(--foreground)"
            shineColor="#fbbf24"
            spread={120}
            className="text-foreground"
          />
        </h1>

        {/* Subtitle */}
        <p className="text-lg sm:text-xl text-muted max-w-2xl mx-auto mb-12 leading-relaxed">
          Beei deploys a swarm of AI agents to gather live data, identify
          patterns, and deliver decision-ready insights — all from a single
          question.
        </p>

        {/* Prompt UI */}
        <div className="max-w-2xl mx-auto">
          <StarBorder className="w-full block" color="#f59e0b" speed="3s" thickness={2}>
          <div className="bg-card border border-line rounded-2xl p-2 shadow-xl shadow-black/5 dark:shadow-black/20">
            {/* Tabs */}
            <div className="flex gap-1 mb-2 px-2 pt-1">
              {(["analyze", "monitor"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                    activeTab === tab
                      ? "bg-surface text-foreground"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {tab === "analyze" ? "Analyze" : "Monitor"}
                </button>
              ))}
            </div>

            {/* Input */}
            <div className="flex items-center gap-2 px-3 pb-1">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); navigateToDashboard(); } }}
                placeholder={
                  activeTab === "analyze"
                    ? "What would you like to analyze?"
                    : "What should Beei monitor for you?"
                }
                className="flex-1 bg-transparent text-foreground placeholder:text-muted/60 text-sm py-3 px-1 outline-none"
              />
              <button
                onClick={navigateToDashboard}
                className="shrink-0 w-10 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 flex items-center justify-center transition-colors"
              >
                <HiOutlineArrowRight className="w-5 h-5 text-black" />
              </button>
            </div>
          </div>
          </StarBorder>

          <p className="text-xs text-muted/50 mt-4">
            Beei processes real-time data from across the web to find what matters.
          </p>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-muted/40 animate-fade-in-slow">
        <span className="text-xs tracking-wider uppercase">Scroll</span>
        <div className="w-5 h-8 rounded-full border-2 border-current flex items-start justify-center p-1">
          <div className="w-1 h-2 rounded-full bg-current animate-bounce" />
        </div>
      </div>
    </section>
  );
}
