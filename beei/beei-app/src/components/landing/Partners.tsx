"use client";

const PARTNERS = [
  "DataSync",
  "NeuralFlow",
  "ScaleAI",
  "PulseHQ",
  "VertexAI",
  "FlowStack",
  "DeepMetrics",
  "SynthLabs",
];

export default function Partners() {
  // Duplicate for seamless scroll
  const items = [...PARTNERS, ...PARTNERS];

  return (
    <section className="py-16 border-y border-line/50 overflow-hidden">
      <p className="text-center text-sm text-muted mb-10 px-6">
        Trusted by teams who make smarter decisions with Beei
      </p>

      <div className="relative">
        {/* Fade edges */}
        <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-background to-transparent z-10" />
        <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-background to-transparent z-10" />

        <div className="flex animate-marquee items-center gap-16 whitespace-nowrap">
          {items.map((name, i) => (
            <span
              key={i}
              className="text-xl font-bold text-foreground/10 select-none flex-shrink-0"
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
