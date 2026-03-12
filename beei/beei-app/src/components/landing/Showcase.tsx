"use client";

import { useRef, useState } from "react";
import ScrollReveal from "./ScrollReveal";

const SHOWCASES = [
  {
    title: "Social Intelligence",
    description:
      "Monitor brand sentiment and conversations across all social platforms in real-time.",
    gradient: "from-amber-600 via-orange-500 to-amber-400",
    metrics: ["12M+ posts analyzed", "Real-time alerts", "Sentiment tracking"],
  },
  {
    title: "Competitor Watch",
    description:
      "Track competitor strategies, pricing, and market positioning as it happens.",
    gradient: "from-blue-600 via-indigo-500 to-blue-400",
    metrics: ["50+ data sources", "Price monitoring", "Strategy alerts"],
  },
  {
    title: "Market Trends",
    description:
      "Discover emerging trends and opportunities before your competitors do.",
    gradient: "from-emerald-600 via-teal-500 to-emerald-400",
    metrics: ["Trend prediction", "Viral detection", "Industry mapping"],
  },
];

function BulgeCard({ showcase }: { showcase: (typeof SHOWCASES)[number] }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState("");

  const handleMouseMove = (e: React.MouseEvent) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTransform(
      `perspective(800px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) scale3d(1.02, 1.02, 1.02)`
    );
  };

  const handleMouseLeave = () => setTransform("");

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="group relative rounded-2xl overflow-hidden border border-line/50 cursor-pointer"
      style={{
        transform,
        transition: transform ? "transform 0.1s ease" : "transform 0.4s ease",
        transformStyle: "preserve-3d",
      }}
    >
      {/* Gradient header */}
      <div
        className={`h-48 bg-gradient-to-br ${showcase.gradient} relative overflow-hidden`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(0,0,0,0.3),transparent_70%)]" />
        {/* Abstract grid overlay */}
        <div className="absolute inset-0 opacity-20">
          <div className="grid grid-cols-8 grid-rows-6 h-full w-full gap-px">
            {Array.from({ length: 48 }).map((_, i) => (
              <div key={i} className="bg-white/10 rounded-sm" />
            ))}
          </div>
        </div>
        {/* Shine effect on hover */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
      </div>

      {/* Content */}
      <div className="p-6 bg-card">
        <h3 className="text-xl font-bold text-foreground mb-2">
          {showcase.title}
        </h3>
        <p className="text-sm text-muted mb-4 leading-relaxed">
          {showcase.description}
        </p>
        <div className="flex flex-wrap gap-2">
          {showcase.metrics.map((m) => (
            <span
              key={m}
              className="text-xs px-2.5 py-1 rounded-full bg-surface border border-line text-muted"
            >
              {m}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Showcase() {
  return (
    <section id="how-it-works" className="py-24 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <ScrollReveal
            baseOpacity={0.1}
            enableBlur
            baseRotation={2}
            blurStrength={3}
            containerClassName="text-center"
            textClassName="text-foreground"
          >
            Pre-built analyses, ready to explore
          </ScrollReveal>
          <p className="text-muted max-w-xl mx-auto">
            Skip the guesswork. Start with curated analysis templates crafted
            for specific use cases.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SHOWCASES.map((showcase) => (
            <BulgeCard key={showcase.title} showcase={showcase} />
          ))}
        </div>
      </div>
    </section>
  );
}
