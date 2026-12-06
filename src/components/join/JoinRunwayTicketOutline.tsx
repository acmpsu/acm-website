"use client";

import { useLayoutEffect, useRef, useState } from "react";

import styles from "@/components/join/join.module.css";

/** Extends tab fill slightly into the card to avoid subpixel hairlines at y=0. */
const TAB_SEAM_OVERLAP_PX = 1.25;

type TicketMetrics = {
  w: number;
  h: number;
  radius: number;
  triRise: number;
  triHalf: number;
  nodeHalf: number;
};

function readLengthPx(el: HTMLElement, cssVar: string, fallbackRem: number): number {
  const raw = getComputedStyle(el).getPropertyValue(cssVar).trim();
  const fontSize = parseFloat(getComputedStyle(el).fontSize) || 16;
  const value = raw || `${fallbackRem}rem`;

  const probe = document.createElement("div");
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  probe.style.pointerEvents = "none";
  probe.style.width = value;
  el.appendChild(probe);
  const px = probe.getBoundingClientRect().width;
  probe.remove();

  return px > 0 ? px : fallbackRem * fontSize;
}

function measureTabCenterY(ticket: HTMLElement, ticketTop: number): number {
  const stop = ticket.parentElement;
  const node = stop?.firstElementChild;
  if (node instanceof HTMLElement) {
    const nodeRect = node.getBoundingClientRect();
    return nodeRect.top + nodeRect.height / 2 - ticketTop;
  }
  const nodeSize = readLengthPx(ticket, "--runway-node", 2.75);
  return nodeSize / 2;
}

function measureTicket(el: HTMLElement): TicketMetrics | null {
  const rect = el.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return null;

  const radius = readLengthPx(document.documentElement, "--ds-radius-md", 0.75);
  const triRise = readLengthPx(el, "--runway-ptr-rise", 0.52);
  const triHalf = readLengthPx(el, "--runway-ptr-half", 0.55);

  return {
    w: rect.width,
    h: rect.height,
    radius,
    triRise,
    triHalf,
    nodeHalf: measureTabCenterY(el, rect.top),
  };
}

function desktopPaths(m: TicketMetrics) {
  const { w, h, radius: R, triRise, triHalf } = m;
  const cx = w / 2;
  const seam = TAB_SEAM_OVERLAP_PX;

  const outline = [
    `M ${cx} ${-triRise}`,
    `L ${cx + triHalf} 0`,
    `H ${w - R}`,
    `Q ${w} 0 ${w} ${R}`,
    `V ${h - R}`,
    `Q ${w} ${h} ${w - R} ${h}`,
    `H ${R}`,
    `Q 0 ${h} 0 ${h - R}`,
    `V ${R}`,
    `Q 0 0 ${R} 0`,
    `H ${cx - triHalf}`,
    "Z",
  ].join(" ");

  const tab = [
    `M ${cx} ${-triRise}`,
    `L ${cx + triHalf} 0`,
    `L ${cx + triHalf} ${seam}`,
    `L ${cx - triHalf} ${seam}`,
    `L ${cx - triHalf} 0`,
    "Z",
  ].join(" ");

  return {
    outline,
    tab,
    viewBox: `0 ${-triRise} ${w} ${h + triRise}`,
  };
}

function mobilePaths(m: TicketMetrics) {
  const { w, h, radius: R, triRise, triHalf, nodeHalf } = m;
  const cy = Math.min(
    Math.max(nodeHalf, triHalf + 1),
    Math.max(triHalf + 1, h - triHalf - 1),
  );
  const seam = TAB_SEAM_OVERLAP_PX;

  const outline = [
    `M ${-triRise} ${cy}`,
    `L 0 ${cy + triHalf}`,
    `V ${h}`,
    `H ${w - R}`,
    `Q ${w} ${h} ${w} ${h - R}`,
    `V ${R}`,
    `Q ${w} 0 ${w - R} 0`,
    `H 0`,
    `V ${cy - triHalf}`,
    "Z",
  ].join(" ");

  const tab = [
    `M ${-triRise} ${cy}`,
    `L 0 ${cy + triHalf}`,
    `L ${seam} ${cy + triHalf}`,
    `L ${seam} ${cy - triHalf}`,
    `L 0 ${cy - triHalf}`,
    "Z",
  ].join(" ");

  return {
    outline,
    tab,
    viewBox: `${-triRise} 0 ${w + triRise} ${h}`,
  };
}

function outlineLayoutStyle(
  m: TicketMetrics,
  isDesktop: boolean,
): { top: number; left: number; width: number; height: number } {
  if (isDesktop) {
    return {
      top: -m.triRise,
      left: 0,
      width: m.w,
      height: m.h + m.triRise,
    };
  }
  return {
    top: 0,
    left: -m.triRise,
    width: m.w + m.triRise,
    height: m.h,
  };
}

export function JoinRunwayTicketOutline() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [metrics, setMetrics] = useState<TicketMetrics | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  useLayoutEffect(() => {
    const ticket = svgRef.current?.parentElement;
    if (!(ticket instanceof HTMLElement)) return;

    const mq = window.matchMedia("(min-width: 900px)");

    const measure = () => {
      const next = measureTicket(ticket);
      if (!next) return;
      setMetrics(next);
      setIsDesktop(mq.matches);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(ticket);
    mq.addEventListener("change", measure);
    window.addEventListener("resize", measure);

    return () => {
      ro.disconnect();
      mq.removeEventListener("change", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);

  const paths = metrics
    ? isDesktop
      ? desktopPaths(metrics)
      : mobilePaths(metrics)
    : null;

  const layout = metrics ? outlineLayoutStyle(metrics, isDesktop) : null;

  return (
    <svg
      ref={svgRef}
      className={styles.runwayTicketOutline}
      viewBox={paths?.viewBox ?? "0 0 1 1"}
      preserveAspectRatio="none"
      shapeRendering="geometricPrecision"
      style={layout ?? undefined}
      aria-hidden
    >
      {paths && metrics ? (
        <>
          <path className={styles.runwayTicketTabFill} d={paths.tab} />
          <path className={styles.runwayTicketStroke} d={paths.outline} />
        </>
      ) : null}
    </svg>
  );
}