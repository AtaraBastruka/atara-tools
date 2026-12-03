import { Geist, Geist_Mono } from "next/font/google";

// Shared by both documents the site renders: RootDocument (every page) and
// app/global-not-found.tsx (which bypasses every layout), so the 404 is set
// in the same type as everything else.
export const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
