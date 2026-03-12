"use client";

import { useState, useEffect } from "react";

const TESTIMONIALS = [
  {
    quote:
      "We've completely transformed our competitive intelligence with Beei. What used to take our research team days now happens in minutes. The multi-agent approach catches insights that single-tool solutions miss entirely.",
    name: "Sarah Chen",
    title: "VP of Strategy",
    company: "STELLAR ANALYTICS",
    category: "Analytics Agency",
  },
  {
    quote:
      "As a startup, we couldn't afford a dedicated research team. Beei gives us enterprise-grade market intelligence at a fraction of the cost. The ROI has been phenomenal — we caught a market shift three weeks before our competitors.",
    name: "Marcus Rodriguez",
    title: "Co-founder & CEO",
    company: "QUANTUM LABS",
    category: "Tech Startup",
  },
  {
    quote:
      "Rolling out Beei across our marketing division was seamless. The brand monitoring features ensure we catch every mention and trend — before our competitors do. It's become indispensable to our workflow.",
    name: "Emily Park",
    title: "Director of Marketing",
    company: "GLOBALTECH INC",
    category: "Enterprise",
  },
];

export default function Testimonials() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActive((prev) => (prev + 1) % TESTIMONIALS.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="py-24 px-6">
      <div className="max-w-4xl mx-auto">
        {/* Category tabs */}
        <div className="flex flex-wrap justify-center gap-2 mb-12">
          {TESTIMONIALS.map((t, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                active === i
                  ? "bg-amber-500 text-black"
                  : "bg-surface border border-line text-muted hover:text-foreground"
              }`}
            >
              {t.category}
            </button>
          ))}
        </div>

        {/* Testimonial card */}
        <div className="relative min-h-[280px]">
          {TESTIMONIALS.map((t, i) => (
            <div
              key={i}
              className={`transition-all duration-500 ${
                active === i
                  ? "opacity-100 translate-y-0 relative"
                  : "opacity-0 translate-y-4 absolute inset-0 pointer-events-none"
              }`}
            >
              <div className="text-center">
                <h3 className="text-sm font-bold text-muted tracking-widest mb-8">
                  {t.company}
                </h3>
                <blockquote className="text-xl sm:text-2xl text-foreground leading-relaxed mb-8 font-medium max-w-3xl mx-auto">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
                <div className="flex items-center justify-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-black font-bold text-sm">
                    {t.name[0]}
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold text-foreground">
                      {t.name}
                    </p>
                    <p className="text-xs text-muted">{t.title}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Progress dots */}
        <div className="flex justify-center gap-2 mt-8">
          {TESTIMONIALS.map((_, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`h-2 rounded-full transition-all duration-300 ${
                active === i ? "w-6 bg-amber-500" : "w-2 bg-muted/30"
              }`}
              aria-label={`View testimonial ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
