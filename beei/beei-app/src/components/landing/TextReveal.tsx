"use client";

import { useEffect, useRef } from "react";

export default function TextReveal() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.style.opacity = "0";
    el.style.transform = "translateY(24px)";
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            el.style.transition = "opacity 0.8s ease, transform 0.8s ease";
            el.style.opacity = "1";
            el.style.transform = "translateY(0)";
            observer.disconnect();
          }
        });
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={containerRef} className="relative py-32 sm:py-40 px-6">
      <div className="max-w-5xl mx-auto text-center">
        <p className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold leading-tight tracking-tight text-foreground">
          If you can ask it, our{" "}
          <span className="font-serif italic text-amber-500">swarm</span>
          {" "}can<br />
          analyze it.
        </p>
      </div>

      {/* Decorative gradient cards grid behind text */}
      <div className="absolute inset-0 -z-10 overflow-hidden opacity-[0.04]">
        <div className="max-w-7xl mx-auto grid grid-cols-4 gap-3 px-6 pt-8">
          {[0.36, 0.55, 0.42, 0.71, 0.63, 0.48, 0.34, 0.59, 0.77, 0.45, 0.52, 0.38, 0.66, 0.41, 0.73, 0.57].map((opacity, i) => (
            <div
              key={i}
              className="aspect-square rounded-xl bg-gradient-to-br from-amber-500 to-orange-500"
              style={{ opacity }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
