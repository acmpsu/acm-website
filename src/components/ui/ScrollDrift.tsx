"use client";

import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";

/**
 * Glides its child in from off-screen right as it scrolls up into view, and back out as it
 * scrolls away. The spring trails the scroll position, so the motion eases and takes its
 * time instead of tracking every wheel tick. The child's `transform` is ours; a CSS
 * `translate` loop (like the cloud drift) still composes with it.
 */
export function ScrollDrift({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  // From the moment its top enters at the bottom of the screen until its bottom is 60% of
  // the way down: most of a screen of scrolling, and done before a pinned panel stops.
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end 0.6"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 40,
    damping: 18,
    restDelta: 0.0005,
  });
  const x = useTransform(progress, [0, 1], ["60vw", "0vw"]);

  return (
    <motion.div
      ref={ref}
      className={className}
      style={reduceMotion ? undefined : { x }}
    >
      {children}
    </motion.div>
  );
}
