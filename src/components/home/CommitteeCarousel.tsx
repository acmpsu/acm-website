"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

import styles from "./home.module.css";

type Logo = { id: string; href: string; src: string; label: string };

const LOOP_SECONDS = 20;

/**
 * Looping committee-logo rail. The set is rendered
 * twice so the loop is seamless; the copy is hidden from assistive tech. Pauses while
 * hovered or focused, and starts paused when the visitor prefers reduced motion.
 */
export function CommitteeCarousel({ logos }: { logos: Logo[] }) {
  const railRef = useRef<HTMLUListElement>(null);
  const pausedRef = useRef(false);
  const offset = useRef(0);

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const rail = railRef.current;
      const dt = Math.min(now - last, 64);
      last = now;
      if (rail) {
        const setWidth = rail.scrollWidth / 2;
        if (!reducedMotion && !pausedRef.current && setWidth > 0) {
          offset.current += (setWidth / (LOOP_SECONDS * 1000)) * dt;
        }
        const wrapped =
          setWidth > 0
            ? ((offset.current % setWidth) + setWidth) % setWidth
            : 0;
        rail.style.transform = `translateX(${-wrapped}px)`;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className={styles.carouselWrap}>
      <div
        className={styles.logoCarousel}
        onMouseEnter={() => (pausedRef.current = true)}
        onMouseLeave={() => (pausedRef.current = false)}
        onFocus={() => (pausedRef.current = true)}
        onBlur={() => (pausedRef.current = false)}
      >
        <ul ref={railRef} className={styles.logoRail}>
          {[false, true].map((copy) =>
            logos.map((logo) => (
              <li
                key={`${logo.id}${copy ? "-loop" : ""}`}
                aria-hidden={copy || undefined}
              >
                <a
                  href={logo.href}
                  tabIndex={copy ? -1 : undefined}
                  className={styles.logoLink}
                >
                  <Image
                    src={logo.src}
                    alt={copy ? "" : logo.label}
                    width={2880}
                    height={724}
                    sizes="(min-width: 1280px) 440px, 48vw"
                  />
                </a>
              </li>
            )),
          )}
        </ul>
      </div>
    </div>
  );
}
