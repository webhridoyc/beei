"use client";

import { useEffect, useRef } from "react";
import {
  HiOutlineChatBubbleLeftRight,
  HiOutlineGlobeAlt,
  HiOutlineChartBarSquare,
  HiOutlineRocketLaunch,
} from "react-icons/hi2";
import type { ReactNode } from "react";
import ScrollReveal from "./ScrollReveal";

const STEPS: { num: string; title: string; description: string; icon: ReactNode; gradient: string }[] = [
  {
    num: "01",
    title: "Ask",
    description:
      "Tell Beei what you need to know. Market trends, competitor moves, brand sentiment — just ask.",
    icon: <HiOutlineChatBubbleLeftRight className="w-6 h-6" />,
    gradient: "from-amber-500/10 to-orange-500/10",
  },
  {
    num: "02",
    title: "Gather",
    description:
      "Scouts deploy across the web, scanning social media, news, and databases in real-time.",
    icon: <HiOutlineGlobeAlt className="w-6 h-6" />,
    gradient: "from-blue-500/10 to-cyan-500/10",
  },
  {
    num: "03",
    title: "Analyze",
    description:
      "Specialized agents identify patterns, extract sentiment, and uncover hidden insights.",
    icon: <HiOutlineChartBarSquare className="w-6 h-6" />,
    gradient: "from-emerald-500/10 to-teal-500/10",
  },
  {
    num: "04",
    title: "Deliver",
    description:
      "Get a comprehensive report with confidence scores, visualizations, and next steps.",
    icon: <HiOutlineRocketLaunch className="w-6 h-6" />,
    gradient: "from-purple-500/10 to-pink-500/10",
  },
];

export default function Steps() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const cards = entry.target.querySelectorAll<HTMLElement>(".step-card");
            cards.forEach((card, i) => {
              card.style.transition = `opacity 0.5s ease ${i * 0.12}s, transform 0.5s ease ${i * 0.12}s`;
              card.style.opacity = "1";
              card.style.transform = "translateY(0)";
            });
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="features" ref={containerRef} className="py-24 px-6">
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
            From question to strategy in four simple steps
          </ScrollReveal>
          <p className="text-muted max-w-xl mx-auto">
            Beei&apos;s multi-agent architecture handles every step of the intelligence pipeline automatically.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className={`step-card group relative p-6 rounded-2xl bg-gradient-to-br ${step.gradient} border border-line/50 hover:border-amber-500/30 transition-all duration-300`}
              style={{ opacity: 0, transform: "translateY(24px)" }}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-surface flex items-center justify-center text-amber-500">
                  {step.icon}
                </div>
                <span className="text-xs font-mono text-muted">{step.num}</span>
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">{step.title}</h3>
              <p className="text-sm text-muted leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
