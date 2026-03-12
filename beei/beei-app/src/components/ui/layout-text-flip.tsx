"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

interface LayoutTextFlipProps {
  text: string;
  words: string[];
  interval?: number;
  className?: string;
  textClassName?: string;
  wordClassName?: string;
  renderWord?: (word: string) => React.ReactNode;
}

export function LayoutTextFlip({
  text,
  words,
  interval = 3000,
  className = "",
  textClassName = "",
  wordClassName = "",
  renderWord,
}: LayoutTextFlipProps) {
  const [index, setIndex] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startInterval = useCallback(() => {
    intervalRef.current = setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, interval);
  }, [words.length, interval]);

  useEffect(() => {
    startInterval();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [startInterval]);

  return (
    <motion.span
      layout
      className={`inline-flex items-baseline whitespace-pre-wrap ${className}`}
    >
      <span className={textClassName}>{text}</span>
      <AnimatePresence mode="popLayout">
        <motion.span
          key={words[index]}
          layout
          initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -20, filter: "blur(6px)" }}
          transition={{
            type: "spring",
            stiffness: 180,
            damping: 22,
            mass: 0.8,
          }}
          className={wordClassName}
        >
          {renderWord ? renderWord(words[index]) : words[index]}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}
