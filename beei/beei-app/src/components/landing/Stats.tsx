"use client";

import { useEffect, useRef, useState } from "react";
import ScrollReveal from "./ScrollReveal";

const CATEGORIES = [
  {
    title: "Speed",
    items: [
      { name: "Beei", value: 96.5, color: "bg-amber-500" },
      { name: "Manual Research", value: 42.1, color: "bg-foreground/20" },
      { name: "Basic Tools", value: 68.3, color: "bg-foreground/15" },
      { name: "ChatGPT", value: 58.7, color: "bg-foreground/10" },
    ],
  },
  {
    title: "Accuracy",
    items: [
      { name: "Beei", value: 94.8, color: "bg-amber-500" },
      { name: "Manual Research", value: 85.1, color: "bg-foreground/20" },
      { name: "Basic Tools", value: 59.6, color: "bg-foreground/15" },
      { name: "ChatGPT", value: 71.2, color: "bg-foreground/10" },
    ],
  },
  {
    title: "Depth",
    items: [
      { name: "Beei", value: 97.2, color: "bg-amber-500" },
      { name: "Manual Research", value: 65.8, color: "bg-foreground/20" },
      { name: "Basic Tools", value: 45.8, color: "bg-foreground/15" },
      { name: "ChatGPT", value: 72.4, color: "bg-foreground/10" },
    ],
  },
];

export default function Stats() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={containerRef} className="py-24 px-6">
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
            Performance that stands out
          </ScrollReveal>
          <p className="text-muted max-w-xl mx-auto">
            We benchmark Beei against traditional research methods. The results
            speak for themselves.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {CATEGORIES.map((cat) => (
            <div
              key={cat.title}
              className="p-6 rounded-2xl bg-card border border-line/50"
            >
              <h3 className="text-xl font-bold text-foreground mb-6">
                {cat.title}
              </h3>
              <div className="space-y-4">
                {cat.items.map((item) => (
                  <div key={item.name}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span
                        className={
                          item.name === "Beei"
                            ? "font-semibold text-foreground"
                            : "text-muted"
                        }
                      >
                        {item.name}
                      </span>
                      <span
                        className={
                          item.name === "Beei"
                            ? "font-semibold text-amber-500"
                            : "text-muted"
                        }
                      >
                        {item.value}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-surface overflow-hidden">
                      <div
                        className={`h-full rounded-full ${item.color} transition-all ease-out`}
                        style={{
                          width: visible ? `${item.value}%` : "0%",
                          transitionDuration: "1.2s",
                          transitionDelay: visible ? "0.2s" : "0s",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
