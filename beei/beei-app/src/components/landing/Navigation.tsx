"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useTheme } from "./ThemeProvider";
import Link from "next/link";
import {
  HiOutlineSun,
  HiOutlineMoon,
  HiOutlineBars3,
  HiOutlineXMark,
  HiOutlineChevronDown,
} from "react-icons/hi2";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it Works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

const SCROLL_THRESHOLD = 80;
const SCROLL_DELTA = 5;

export default function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [hoverReveal, setHoverReveal] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const lastScrollY = useRef(0);
  const ticking = useRef(false);
  const hoverTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revealDelay = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [contentVisible, setContentVisible] = useState(true);

  // When hoverReveal changes, stagger the content appearance
  useEffect(() => {
    if (hoverReveal) {
      // Small delay before showing inner content for a cascading feel
      const t = setTimeout(() => setContentVisible(true), 180);
      return () => clearTimeout(t);
    } else if (hidden) {
      setContentVisible(false);
    }
  }, [hoverReveal, hidden]);

  // Reset content visible when nav is fully shown
  useEffect(() => {
    if (!hidden) setContentVisible(true);
  }, [hidden]);

  const handleScroll = useCallback(() => {
    const currentY = window.scrollY;
    const delta = currentY - lastScrollY.current;

    setScrolled(currentY > 20);

    if (currentY > SCROLL_THRESHOLD && delta > SCROLL_DELTA && !mobileOpen) {
      setHidden(true);
    } else if (delta < -SCROLL_DELTA || currentY <= SCROLL_THRESHOLD) {
      setHidden(false);
    }

    lastScrollY.current = currentY;
    ticking.current = false;
  }, [mobileOpen]);

  useEffect(() => {
    const onScroll = () => {
      if (!ticking.current) {
        ticking.current = true;
        requestAnimationFrame(handleScroll);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [handleScroll]);

  return (
    <>
      {/* ── Hover trigger zone (invisible, top of screen) ── */}
      {hidden && (
        <div
          className="fixed top-0 left-0 right-0 h-6 z-[45]"
          onMouseEnter={() => {
            if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
            if (revealDelay.current) clearTimeout(revealDelay.current);
            revealDelay.current = setTimeout(() => setHoverReveal(true), 100);
          }}
          onMouseLeave={() => {
            if (revealDelay.current) { clearTimeout(revealDelay.current); revealDelay.current = null; }
          }}
        />
      )}

      {/* ── Reveal button (visible when nav hidden) ── */}
      <button
        onClick={() => { setHidden(false); setHoverReveal(false); lastScrollY.current = window.scrollY; }}
        onMouseEnter={() => {
          if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
          if (revealDelay.current) clearTimeout(revealDelay.current);
          revealDelay.current = setTimeout(() => setHoverReveal(true), 100);
        }}
        onMouseLeave={() => {
          if (revealDelay.current) { clearTimeout(revealDelay.current); revealDelay.current = null; }
          if (hidden && !hoverReveal) return;
          hoverTimeout.current = setTimeout(() => setHoverReveal(false), 500);
        }}
        aria-label="Show navigation"
        style={{
          opacity: hidden && !hoverReveal ? 1 : 0,
          pointerEvents: hidden && !hoverReveal ? "auto" : "none",
          transform: hidden && !hoverReveal ? "translateX(-50%) translateY(0) scale(1)" : "translateX(-50%) translateY(-8px) scale(0.95)",
          transition: "all 0.4s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="fixed top-4 left-1/2 z-50 group flex items-center gap-2 px-4 py-2 rounded-full bg-background/70 backdrop-blur-2xl border border-line/40 shadow-xl shadow-black/5 text-muted cursor-pointer will-change-[opacity,transform] hover:border-amber-500/50 hover:text-foreground hover:shadow-amber-500/10"
      >
        <HiOutlineChevronDown className="w-3.5 h-3.5 rotate-180 transition-transform duration-300 group-hover:-translate-y-0.5" />
        <span className="text-xs font-medium tracking-wider uppercase">Menu</span>
      </button>

      {/* ── Main header ── */}
      <header
        onMouseEnter={() => {
          if (hidden) {
            if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
            if (revealDelay.current) clearTimeout(revealDelay.current);
            setHoverReveal(true);
          }
        }}
        onMouseLeave={() => {
          if (hidden) {
            hoverTimeout.current = setTimeout(() => setHoverReveal(false), 500);
          }
        }}
        style={{
          transform: hidden && !hoverReveal ? "translateY(-100%)" : "translateY(0)",
          transition: "transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.35s ease, box-shadow 0.35s ease, opacity 0.45s ease",
          opacity: hidden && !hoverReveal ? 0 : 1,
        }}
        className={`fixed top-0 left-0 right-0 z-40 will-change-[transform,opacity] ${
          scrolled || hoverReveal
            ? "bg-background/80 backdrop-blur-xl border-b border-line shadow-sm"
            : "bg-transparent"
        }`}
      >
        <nav className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2 group"
            style={{
              opacity: contentVisible ? 1 : 0,
              transform: contentVisible ? "translateY(0)" : "translateY(-8px)",
              transition: "opacity 0.4s cubic-bezier(0.22,1,0.36,1) 200ms, transform 0.4s cubic-bezier(0.22,1,0.36,1) 200ms",
            }}
          >
            <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center group-hover:scale-105 transition-transform">
              <span className="text-sm font-bold text-black">B</span>
            </div>
            <span className="text-lg font-bold text-foreground">Beei</span>
          </Link>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((link, i) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-muted hover:text-foreground transition-colors duration-200"
                style={{
                  opacity: contentVisible ? 1 : 0,
                  transform: contentVisible ? "translateY(0)" : "translateY(-6px)",
                  transition: `opacity 0.35s cubic-bezier(0.22,1,0.36,1) ${200 + i * 60}ms, transform 0.35s cubic-bezier(0.22,1,0.36,1) ${200 + i * 60}ms`,
                }}
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Right side */}
          <div
            className="flex items-center gap-3"
            style={{
              opacity: contentVisible ? 1 : 0,
              transform: contentVisible ? "translateY(0)" : "translateY(-8px)",
              transition: "opacity 0.4s cubic-bezier(0.22,1,0.36,1) 450ms, transform 0.4s cubic-bezier(0.22,1,0.36,1) 450ms",
            }}
          >
            <button
              onClick={toggleTheme}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-muted hover:text-foreground hover:bg-surface transition-all duration-200"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <HiOutlineSun className="w-5 h-5" />
              ) : (
                <HiOutlineMoon className="w-5 h-5" />
              )}
            </button>
            <Link
              href="/login"
              className="hidden sm:flex items-center px-4 py-2 rounded-lg text-sm font-medium text-muted hover:text-foreground transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-black text-sm font-semibold hover:bg-amber-400 transition-colors"
            >
              Get Started
            </Link>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden w-9 h-9 rounded-lg flex items-center justify-center text-muted hover:text-foreground hover:bg-surface transition-all"
              aria-label="Toggle menu"
            >
              {mobileOpen ? (
                <HiOutlineXMark className="w-5 h-5" />
              ) : (
                <HiOutlineBars3 className="w-5 h-5" />
              )}
            </button>
          </div>
        </nav>
      </header>



      {/* ── Mobile menu overlay ── */}
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-background/95 backdrop-blur-xl md:hidden pt-20">
          <div className="flex flex-col items-center justify-center h-full gap-8 -mt-20">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="text-2xl font-medium text-foreground hover:text-amber-500 transition-colors"
              >
                {link.label}
              </a>
            ))}
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="text-lg font-medium text-muted hover:text-foreground transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              onClick={() => setMobileOpen(false)}
              className="mt-4 px-8 py-3 rounded-lg bg-amber-500 text-black font-semibold hover:bg-amber-400 transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
