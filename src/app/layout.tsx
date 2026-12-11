import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { ViewTransition } from "react";
import "./globals.css";
import { ticketMono } from "@/components/tickets/typography";

// Site link navigations (tagged with PAGE_TRANSITION) crossfade the page; anything else, like
// a form action re-rendering it, doesn't animate. It sits here, above every route group's
// layout, so moving between groups animates too. CSS: `.page-fade` in globals.css.
const PAGE = { page: "page-fade", default: "none" };

// Fonts are self-hosted (src/app/fonts) rather than loaded with next/font/google, whose
// build-time download intermittently fails under Turbopack. See src/app/fonts/README.md.
const plusJakarta = localFont({
  variable: "--font-sans",
  src: "./fonts/plus-jakarta-sans.woff2",
  weight: "400 800",
});

const geistMono = localFont({
  variable: "--font-mono",
  src: "./fonts/geist-mono.woff2",
  weight: "100 900",
});

// Login/auth typography from the Figma design.
const redHatDisplay = localFont({
  variable: "--font-red-hat",
  src: "./fonts/red-hat-display.woff2",
  weight: "400 700",
});

const instrumentSerif = localFont({
  variable: "--font-instrument-serif",
  src: [
    { path: "./fonts/instrument-serif.woff2", weight: "400", style: "normal" },
    {
      path: "./fonts/instrument-serif-italic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
});

// Monospace glyph layer behind the login card (Figma "ASCII Meadow").
const ibmPlexMono = localFont({
  variable: "--font-ibm-plex-mono",
  src: "./fonts/ibm-plex-mono.woff2",
  weight: "400",
});

export const metadata: Metadata = {
  title: "Penn State ACM",
  description:
    "ACM at Penn State — the largest computer science student organization on campus.",
  icons: {
    icon: "/logos/acm.png",
    shortcut: "/logos/acm.png",
    apple: "/logos/acm.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${geistMono.variable} ${redHatDisplay.variable} ${instrumentSerif.variable} ${ibmPlexMono.variable} ${ticketMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ViewTransition default={PAGE}>{children}</ViewTransition>
        <Script
          src="https://cloud.umami.is/script.js"
          data-website-id="fb7ea327-688b-4446-bb26-e109772c46ea"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
