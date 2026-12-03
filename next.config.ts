import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: every tool runs entirely client-side, so no Node server
  // is needed at runtime. Deployed as static assets (e.g. on Vercel/CDN).
  output: "export",
  images: {
    // Vercel's image optimization API isn't available for static export.
    unoptimized: true,
  },
  experimental: {
    // Each locale has its own root layout (app/(en), app/(es)) so <html
    // lang> is right in the static HTML. With no single root layout, the
    // 404 for unmatched URLs comes from app/global-not-found.tsx, which
    // needs this flag.
    globalNotFound: true,
  },
  // Don't auto-generate AGENTS.md/CLAUDE.md on `next dev` — this repo's
  // agent-facing docs are authored manually (README.md).
  agentRules: false,
};

export default nextConfig;
