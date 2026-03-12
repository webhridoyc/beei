"use client";

import * as React from "react";
import { useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { HiOutlineGlobeAlt } from "react-icons/hi2";

interface LinkPreviewProps {
  url: string;
  children: React.ReactNode;
  className?: string;
  width?: number;
  height?: number;
  isStatic?: boolean;
  imageSrc?: string;
}

export function LinkPreview({
  url,
  children,
  className = "",
  width = 256,
  height = 160,
  isStatic = false,
  imageSrc = "",
}: LinkPreviewProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);

  // Extract clean domain for display
  const domain = React.useMemo(() => {
    try {
      const u = new URL(url);
      return u.hostname.replace("www.", "");
    } catch {
      return url;
    }
  }, [url]);

  // Use a thumbnail API for preview images
  const previewSrc = React.useMemo(() => {
    if (imageSrc) return imageSrc;
    if (isStatic) return "";
    // Use a screenshot thumbnail service
    return `https://api.microlink.io/?url=${encodeURIComponent(url)}&screenshot=true&meta=false&embed=screenshot.url`;
  }, [url, imageSrc, isStatic]);

  const handleMouseEnter = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsMounted(true);
    timeoutRef.current = setTimeout(() => setIsOpen(true), 100);
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setIsOpen(false);
      setTimeout(() => setIsMounted(false), 300);
    }, 150);
  }, []);

  return (
    <span className="relative inline-block">
      <a
        ref={linkRef}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {children}
      </a>
      <AnimatePresence>
        {isOpen && isMounted && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="absolute z-[100] bottom-full left-1/2 mb-2 pointer-events-none"
            style={{ marginLeft: -(width / 2) }}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            <div
              className="rounded-xl overflow-hidden bg-zinc-900 border border-zinc-700/50 shadow-2xl shadow-black/40 pointer-events-auto"
              style={{ width }}
            >
              {/* Preview Image/Iframe area */}
              <div
                className="relative bg-zinc-800 overflow-hidden"
                style={{ height }}
              >
                {previewSrc ? (
                  <img
                    src={previewSrc}
                    alt={`Preview of ${domain}`}
                    className="w-full h-full object-cover object-top"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <HiOutlineGlobeAlt className="w-8 h-8 text-zinc-600" />
                  </div>
                )}
                {/* Gradient overlay at bottom */}
                <div className="absolute bottom-0 inset-x-0 h-8 bg-gradient-to-t from-zinc-900 to-transparent" />
              </div>
              {/* URL bar */}
              <div className="px-3 py-2 flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-zinc-700/80 flex items-center justify-center shrink-0">
                  <HiOutlineGlobeAlt className="w-2.5 h-2.5 text-zinc-400" />
                </div>
                <span className="text-[11px] text-zinc-400 truncate">{domain}</span>
                <span className="text-[10px] text-zinc-600 ml-auto shrink-0">↗</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}

/**
 * SourceLink — A compact source link with LinkPreview on hover.
 * Designed for use in ReportView source lists.
 */
export function SourceLink({
  url,
  index,
  variant = "full",
}: {
  url: string;
  index?: number;
  variant?: "full" | "inline" | "badge";
}) {
  const domain = React.useMemo(() => {
    try {
      const u = new URL(url);
      return u.hostname.replace("www.", "");
    } catch {
      return url;
    }
  }, [url]);

  // Extract a clean path for display
  const displayPath = React.useMemo(() => {
    try {
      const u = new URL(url);
      const path = u.pathname.replace(/\/$/, "");
      return path.length > 40 ? path.slice(0, 40) + "…" : path || "/";
    } catch {
      return url;
    }
  }, [url]);

  const favicon = `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;

  if (variant === "badge") {
    return (
      <LinkPreview url={url} className="inline-flex" width={280} height={170}>
        <span className="inline-flex items-center gap-1 text-[11px] text-amber-500/60 hover:text-amber-400 transition-colors cursor-pointer">
          [{index != null ? index + 1 : "↗"}]
        </span>
      </LinkPreview>
    );
  }

  if (variant === "inline") {
    return (
      <LinkPreview url={url} className="inline-flex" width={280} height={170}>
        <span className="text-[11px] text-amber-500/50 hover:text-amber-400 transition-colors cursor-pointer">
          source ↗
        </span>
      </LinkPreview>
    );
  }

  // Full variant — shows domain + path like a rich link card
  return (
    <LinkPreview url={url} width={300} height={180}>
      <div className="group flex items-center gap-2.5 px-3 py-2 bg-zinc-900/40 border border-zinc-800/30 rounded-lg hover:border-amber-500/20 hover:bg-zinc-800/30 transition-all cursor-pointer">
        <img
          src={favicon}
          alt=""
          className="w-4 h-4 rounded-sm shrink-0"
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-medium text-zinc-300 group-hover:text-amber-400 truncate transition-colors">
            {domain}
          </p>
          <p className="text-[10px] text-zinc-600 truncate">{displayPath}</p>
        </div>
        {index != null && (
          <span className="text-[10px] text-zinc-600 shrink-0 font-mono">{index + 1}</span>
        )}
        <span className="text-[10px] text-zinc-700 group-hover:text-amber-500/50 transition-colors shrink-0">↗</span>
      </div>
    </LinkPreview>
  );
}
