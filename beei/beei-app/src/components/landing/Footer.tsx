"use client";

import { HiOutlinePaperAirplane } from "react-icons/hi2";
import Link from "next/link";

const FOOTER_LINKS: Record<string, { label: string; href: string }[]> = {
  Product: [
    { label: "Features", href: "#features" },
    { label: "Pricing", href: "#pricing" },
    { label: "Changelog", href: "#" },
    { label: "Roadmap", href: "#" },
  ],
  Company: [
    { label: "About", href: "#" },
    { label: "Blog", href: "#" },
    { label: "Careers", href: "#" },
    { label: "Press", href: "#" },
  ],
  Resources: [
    { label: "Documentation", href: "#" },
    { label: "Help Center", href: "#" },
    { label: "Community", href: "#" },
  ],
};

export default function Footer() {
  return (
    <>
      {/* ── CTA Section ── */}
      <section className="py-24 px-6 relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[600px] h-[400px] bg-amber-500/[0.06] rounded-full blur-[120px]" />
        </div>

        <div className="relative max-w-3xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
            Get{" "}
            <span className="font-serif italic text-amber-500">
              early access
            </span>
          </h2>
          <p className="text-muted mb-8 max-w-md mx-auto">
            Every week, we ship new AI-powered analytics features. Join and be
            first in line to shape what we build next.
          </p>

          <form
            onSubmit={(e) => e.preventDefault()}
            className="flex items-center gap-2 max-w-md mx-auto bg-card border border-line/50 rounded-xl p-1.5"
          >
            <input
              type="email"
              placeholder="you@company.com"
              className="flex-1 bg-transparent text-foreground placeholder:text-muted/60 text-sm py-2.5 px-3 outline-none"
            />
            <button
              type="submit"
              className="shrink-0 px-5 py-2.5 rounded-lg bg-amber-500 text-black text-sm font-semibold hover:bg-amber-400 transition-colors flex items-center gap-2"
            >
              Join waitlist
              <HiOutlinePaperAirplane className="w-4 h-4" />
            </button>
          </form>

          <p className="text-xs text-muted/50 mt-4">
            We respect your inbox. No spam, just product updates.{" "}
            <a href="#" className="underline hover:text-muted transition-colors">
              Privacy Policy
            </a>
            .
          </p>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-line/50 px-6 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
            {/* Brand */}
            <div className="col-span-2">
              <Link href="/" className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center">
                  <span className="text-sm font-bold text-black">B</span>
                </div>
                <span className="text-lg font-bold text-foreground">Beei</span>
              </Link>
              <p className="text-sm text-muted max-w-xs leading-relaxed">
                Swarm intelligence analytics. Ask once, get decision-ready
                insights.
              </p>
            </div>

            {/* Link columns */}
            {Object.entries(FOOTER_LINKS).map(([title, links]) => (
              <div key={title}>
                <h4 className="text-sm font-semibold text-foreground mb-4">
                  {title}
                </h4>
                <ul className="space-y-2.5">
                  {links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="text-sm text-muted hover:text-foreground transition-colors"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Bottom bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-line/50">
            <p className="text-xs text-muted">
              © {new Date().getFullYear()} Beei, Inc. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <a
                href="#"
                className="text-xs text-muted hover:text-foreground transition-colors"
              >
                Terms
              </a>
              <a
                href="#"
                className="text-xs text-muted hover:text-foreground transition-colors"
              >
                Privacy
              </a>
              <a
                href="#"
                className="text-xs text-muted hover:text-foreground transition-colors"
              >
                Cookies
              </a>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
