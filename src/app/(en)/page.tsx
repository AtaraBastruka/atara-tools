import type { Metadata } from "next";
import { HomePage } from "@/app/_site/HomePage";
import { localeAlternates } from "@/app/_site/metadata";

export const metadata: Metadata = { alternates: localeAlternates("en", "/") };

export default function Page() {
  return <HomePage locale="en" />;
}
