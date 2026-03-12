"use client";

import { useState } from "react";
import { HiOutlinePlus, HiOutlineMinus } from "react-icons/hi2";
import ScrollReveal from "./ScrollReveal";

const FAQS = [
  {
    question: "What kinds of analyses can Beei perform?",
    answer:
      "Beei can analyze social media sentiment, competitor strategies, market trends, brand mentions, content performance, and more. Simply describe what you want to know, and Beei will deploy the right combination of AI agents to find answers.",
  },
  {
    question: "How does Beei gather data?",
    answer:
      "Beei deploys specialized Scout agents that scan multiple data sources simultaneously — social media platforms, news sites, search engines, and databases. All data is gathered ethically and in compliance with platform terms of service.",
  },
  {
    question: "How fast does Beei deliver results?",
    answer:
      "Most analyses complete in 2-5 minutes, depending on complexity. Beei's multi-agent architecture processes data in parallel, delivering insights 10-50x faster than traditional research methods.",
  },
  {
    question: "Is my data secure?",
    answer:
      "Absolutely. All data is encrypted in transit and at rest. We never store your raw data beyond the analysis session, and our infrastructure is SOC2 compliant. Enterprise plans include additional security options like SSO and on-premise deployment.",
  },
  {
    question: "Can I customize the analysis agents?",
    answer:
      "Pro and Enterprise plans support custom analysis templates. Enterprise users can also train custom agents on their specific use cases and data sources for even more targeted insights.",
  },
];

function AccordionItem({
  faq,
  isOpen,
  onToggle,
}: {
  faq: (typeof FAQS)[number];
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="border-b border-line/50 last:border-0">
      <button
        onClick={onToggle}
        className="flex items-center justify-between w-full py-5 text-left group"
      >
        <span className="text-base font-semibold text-foreground pr-4">
          {faq.question}
        </span>
        <span className="shrink-0 w-8 h-8 rounded-lg bg-surface flex items-center justify-center text-muted group-hover:text-foreground transition-colors">
          {isOpen ? (
            <HiOutlineMinus className="w-4 h-4" />
          ) : (
            <HiOutlinePlus className="w-4 h-4" />
          )}
        </span>
      </button>
      <div
        className={`grid transition-all duration-300 ease-in-out ${
          isOpen ? "grid-rows-[1fr] pb-5" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <p className="text-sm text-muted leading-relaxed pr-12">
            {faq.answer}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" className="py-24 px-6">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-16">
          <ScrollReveal
            baseOpacity={0.1}
            enableBlur
            baseRotation={2}
            blurStrength={3}
            containerClassName="text-center"
            textClassName="text-foreground"
          >
            Answers to your questions
          </ScrollReveal>
        </div>

        <div className="rounded-2xl border border-line/50 bg-card p-2">
          <div className="px-4">
            {FAQS.map((faq, i) => (
              <AccordionItem
                key={i}
                faq={faq}
                isOpen={openIndex === i}
                onToggle={() => setOpenIndex(openIndex === i ? -1 : i)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
