"use client";

import { useState } from "react";
import { HiOutlineCheck, HiOutlineRocketLaunch } from "react-icons/hi2";
import Link from "next/link";
import ScrollReveal from "./ScrollReveal";

const PLANS = [
  {
    name: "Starter",
    badge: "",
    description: "Perfect for side projects and individual exploration.",
    monthlyPrice: 0,
    yearlyPrice: 0,
    period: "FOREVER",
    features: [
      "5 analyses per month",
      "Basic insights & summaries",
      "Email export",
      "Community support",
      "1 workspace",
    ],
    cta: "Get started free",
    popular: false,
    href: "/signup",
    accent: false,
  },
  {
    name: "Pro",
    badge: "MOST POPULAR",
    description:
      "Everything you need to build intelligence at scale.",
    monthlyPrice: 49,
    yearlyPrice: 29,
    period: "PER MONTH",
    features: [
      "Unlimited analyses",
      "Advanced multi-agent insights",
      "All export formats",
      "Priority support & delivery",
      "5 team members",
      "API access",
    ],
    cta: "Start 14-day trial",
    popular: true,
    href: "/signup",
    accent: true,
  },
  {
    name: "Enterprise",
    badge: "",
    description:
      "Advanced features with dedicated support for mission-critical ops.",
    monthlyPrice: -1,
    yearlyPrice: -1,
    period: "",
    features: [
      "Everything in Pro",
      "Unlimited team members",
      "Custom agent training",
      "Dedicated account manager",
      "SSO & advanced security",
      "SLA & on-prem options",
    ],
    cta: "Contact sales",
    popular: false,
    href: "#",
    accent: false,
  },
];

export default function Pricing() {
  const [annual, setAnnual] = useState(true);

  return (
    <section id="pricing" className="py-24 px-6 relative overflow-hidden">
      {/* Background glow for section */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-amber-500/[0.03] rounded-full blur-[120px] pointer-events-none" />

      <div className="relative max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <ScrollReveal
            baseOpacity={0.1}
            enableBlur
            baseRotation={2}
            blurStrength={3}
            containerClassName="text-center"
            textClassName="text-foreground"
          >
            Choose Your Plan — Build Faster, Scale Smarter
          </ScrollReveal>
          <p className="text-muted max-w-xl mx-auto">
            Start free and scale as you grow. No hidden fees, no surprises.
          </p>
        </div>

        {/* Toggle */}
        <div className="flex items-center justify-center gap-3 mb-14">
          <button
            onClick={() => setAnnual(false)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              !annual
                ? "bg-surface text-foreground shadow-sm"
                : "text-muted hover:text-foreground"
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setAnnual(true)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              annual
                ? "bg-surface text-foreground shadow-sm"
                : "text-muted hover:text-foreground"
            }`}
          >
            Annual
            <span className="ml-1.5 text-xs text-amber-500 font-bold">
              -40%
            </span>
          </button>
        </div>

        {/* Cards */}
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto items-start">
          {PLANS.map((plan) => {
            const price =
              plan.monthlyPrice === -1
                ? null
                : annual
                ? plan.yearlyPrice
                : plan.monthlyPrice;
            const isCustom = price === null;

            return (
              <div
                key={plan.name}
                className={`relative group rounded-2xl transition-all duration-300 ${
                  plan.accent
                    ? "bg-card border-2 border-amber-500/60 shadow-[0_0_40px_-8px_rgba(245,158,11,0.15)]"
                    : "bg-card border border-line/50 hover:border-line"
                }`}
              >
                {/* Popular glow ring */}
                {plan.accent && (
                  <div className="absolute -inset-px rounded-2xl bg-gradient-to-b from-amber-500/20 via-transparent to-amber-500/10 -z-10 blur-sm" />
                )}

                {/* Card content */}
                <div className="p-6 sm:p-8">
                  {/* Top row: name + badge */}
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-sm font-bold tracking-widest text-muted uppercase">
                      {plan.name}
                    </h3>
                    {plan.badge && (
                      <span className="text-[10px] font-bold tracking-wider text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full uppercase">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  {/* Price */}
                  <div className="mt-4 mb-2">
                    {isCustom ? (
                      <span className="text-4xl sm:text-5xl font-bold text-foreground">
                        Custom
                      </span>
                    ) : (
                      <div className="flex items-baseline gap-1">
                        <span className="text-sm text-muted font-medium">
                          $
                        </span>
                        <span
                          className="text-4xl sm:text-5xl font-bold text-foreground tabular-nums transition-all duration-300"
                          key={`${plan.name}-${annual}`}
                          style={{
                            animation: "priceSlide 0.3s ease-out",
                          }}
                        >
                          {price === 0 ? "0" : price?.toFixed(2).replace(/\.?0+$/, "")}
                        </span>
                      </div>
                    )}
                    {!isCustom && (
                      <p className="text-xs text-muted mt-1 tracking-wide">
                        {price === 0 ? "FOREVER" : plan.period}
                      </p>
                    )}
                  </div>

                  {/* Description */}
                  <p className="text-sm text-muted leading-relaxed mt-3 mb-6">
                    {plan.description}
                  </p>

                  {/* CTA Button */}
                  <Link
                    href={plan.href}
                    className={`flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-semibold transition-all duration-200 mb-8 ${
                      plan.accent
                        ? "bg-amber-500 text-black hover:bg-amber-400 shadow-lg shadow-amber-500/20"
                        : "bg-surface border border-line text-foreground hover:bg-surface-alt"
                    }`}
                  >
                    {plan.accent && (
                      <HiOutlineRocketLaunch className="w-4 h-4" />
                    )}
                    {plan.cta}
                  </Link>

                  {/* Feature list */}
                  <div>
                    <p className="text-xs font-semibold text-muted tracking-wider mb-4 uppercase">
                      What&apos;s included :
                    </p>
                    <ul className="space-y-3">
                      {plan.features.map((f) => (
                        <li
                          key={f}
                          className="flex items-start gap-2.5 text-sm"
                        >
                          <div
                            className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                              plan.accent
                                ? "bg-amber-500/15 text-amber-500"
                                : "bg-surface text-muted"
                            }`}
                          >
                            <HiOutlineCheck className="w-2.5 h-2.5" />
                          </div>
                          <span className="text-muted">{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
