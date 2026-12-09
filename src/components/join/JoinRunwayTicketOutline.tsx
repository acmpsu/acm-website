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

/** Custom properties resolve to the authored unit, so px and rem can be converted without a DOM probe. */
function cssLengthPx(
  style: CSSStyleDeclaration,
  fontSize: number,
  cssVar: string,
  fallbackPx: number,
): number {
  const raw = style.getPropertyValue(cssVar).trim();
  if (raw.endsWith("px")) {
    const px = parseFloat(raw);
    return px > 0 ? px : fallbackPx;
  }
  if (raw.endsWith("rem")) {
    const px = parseFloat(raw) * fontSize;
    return px > 0 ? px : fallbackPx;
  }
  return fallbackPx;
}

function metricsEqual(a: TicketMetrics, b: TicketMetrics) {
  return (
    a.w === b.w &&
    a.h === b.h &&
    a.radius === b.radius &&
    a.triRise === b.triRise &&
    a.triHalf === b.triHalf &&
    a.nodeHalf === b.nodeHalf
  );
}

function measureTicket(el: HTMLElement): TicketMetrics | null {
  const rect = el.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return null;

  const ticketStyle = getComputedStyle(el);
  const ticketFont = parseFloat(ticketStyle.fontSize) || 16;
  const rootStyle = getComputedStyle(document.documentElement);
  const rootFont = parseFloat(rootStyle.fontSize) || 16;

  const node = el.parentElement?.firstElementChild;
  let nodeHalf =
    cssLengthPx(ticketStyle, ticketFont, "--runway-node", 2.75 * ticketFont) /
    2;
  if (node instanceof HTMLElement) {
    const nodeRect = node.getBoundingClientRect();
    nodeHalf = nodeRect.top + nodeRect.height / 2 - rect.top;
  }

  return {
    w: rect.width,
    h: rect.height,
    radius: cssLengthPx(rootStyle, rootFont, "--ds-radius-md", 12),
    triRise: cssLengthPx(
      ticketStyle,
      ticketFont,
      "--runway-ptr-rise",
      0.52 * ticketFont,
    ),
    triHalf: cssLengthPx(
      ticketStyle,
      ticketFont,
      "--runway-ptr-half",
      0.55 * ticketFont,
    ),
    nodeHalf,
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
      setMetrics((prev) => (prev && metricsEqual(prev, next) ? prev : next));
      setIsDesktop((prev) => (prev === mq.matches ? prev : mq.matches));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(ticket);
    mq.addEventListener("change", measure);

    return () => {
      ro.disconnect();
      mq.removeEventListener("change", measure);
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
