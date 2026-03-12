"use client";

import { useRef } from "react";
import {
  motion,
  useInView,
  type Variant,
} from "motion/react";

type Direction = "up" | "down" | "left" | "right" | "none";

interface FadeContentProps {
  children: React.ReactNode;
  direction?: Direction;
  distance?: number;
  duration?: number;
  delay?: number;
  blur?: boolean;
  scale?: boolean;
  threshold?: number;
  once?: boolean;
  className?: string;
  stagger?: number;
  as?: "div" | "section" | "span" | "article" | "header" | "footer";
}

const directionOffset = (direction: Direction, distance: number) => {
  switch (direction) {
    case "up":
      return { y: distance };
    case "down":
      return { y: -distance };
    case "left":
      return { x: distance };
    case "right":
      return { x: -distance };
    case "none":
      return {};
  }
};

export default function FadeContent({
  children,
  direction = "up",
  distance = 40,
  duration = 0.7,
  delay = 0,
  blur = false,
  scale = false,
  threshold = 0.15,
  once = true,
  className = "",
  as: Tag = "div",
}: FadeContentProps) {
  const ref = useRef(null);
  const isInView = useInView(ref, {
    amount: threshold,
    once,
  });

  const MotionTag = motion.create(Tag);

  const hidden: Variant = {
    opacity: 0,
    ...directionOffset(direction, distance),
    ...(blur ? { filter: "blur(8px)" } : {}),
    ...(scale ? { scale: 0.95 } : {}),
  };

  const visible: Variant = {
    opacity: 1,
    x: 0,
    y: 0,
    ...(blur ? { filter: "blur(0px)" } : {}),
    ...(scale ? { scale: 1 } : {}),
  };

  return (
    <MotionTag
      ref={ref}
      initial={hidden}
      animate={isInView ? visible : hidden}
      transition={{
        duration,
        delay,
        ease: [0.25, 0.1, 0.25, 1],
      }}
      className={className}
    >
      {children}
    </MotionTag>
  );
}

/* ── Staggered children wrapper ── */
interface StaggerContainerProps {
  children: React.ReactNode;
  staggerDelay?: number;
  className?: string;
  as?: "div" | "section" | "ul";
}

export function StaggerContainer({
  children,
  staggerDelay = 0.1,
  className = "",
  as: Tag = "div",
}: StaggerContainerProps) {
  const ref = useRef(null);
  const isInView = useInView(ref, { amount: 0.1, once: true });
  const MotionTag = motion.create(Tag);

  return (
    <MotionTag
      ref={ref}
      initial="hidden"
      animate={isInView ? "visible" : "hidden"}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
          },
        },
      }}
      className={className}
    >
      {children}
    </MotionTag>
  );
}

export function StaggerItem({
  children,
  direction = "up",
  distance = 30,
  duration = 0.6,
  blur = false,
  className = "",
}: {
  children: React.ReactNode;
  direction?: Direction;
  distance?: number;
  duration?: number;
  blur?: boolean;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: {
          opacity: 0,
          ...directionOffset(direction, distance),
          ...(blur ? { filter: "blur(6px)" } : {}),
        },
        visible: {
          opacity: 1,
          x: 0,
          y: 0,
          ...(blur ? { filter: "blur(0px)" } : {}),
          transition: {
            duration,
            ease: [0.25, 0.1, 0.25, 1],
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
