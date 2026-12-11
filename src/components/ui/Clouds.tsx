import Image from "next/image";

import { ScrollDrift } from "./ScrollDrift";
import styles from "./ds.module.css";

const ART = {
  /** Iridescent cloud ribbon used on Committees and the home Sponsors band. */
  ribbon: "/resources/committees/clouds.png",
  /** Cloud bank above the footer. */
  bank: "/resources/footer/clouds.png",
} as const;

type CloudsProps = {
  art?: keyof typeof ART;
  /** Gentle float loop; off under prefers-reduced-motion. */
  drift?: boolean;
  /** Glide in from the right as it scrolls into view (spring-smoothed, see ScrollDrift). */
  scroll?: boolean;
  sizes: string;
  className?: string;
  priority?: boolean;
};

/** Decorative cloud artwork (2172 × 724 exports). Hidden from assistive tech. */
export function Clouds({
  art = "ribbon",
  drift = false,
  scroll = false,
  sizes,
  className,
  priority,
}: CloudsProps) {
  const image = (
    <Image
      src={ART[art]}
      alt=""
      aria-hidden="true"
      width={2172}
      height={724}
      sizes={sizes}
      priority={priority}
      className={[
        styles.clouds,
        drift && styles.drift,
        scroll ? styles.fill : className,
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
  // Scrolling clouds move a wrapper, so it takes the placement class.
  return scroll ? (
    <ScrollDrift className={className}>{image}</ScrollDrift>
  ) : (
    image
  );
}
