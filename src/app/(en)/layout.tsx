import type { Metadata } from "next";
import { siteMetadata } from "@/app/_site/metadata";
import { RootDocument } from "@/app/_site/RootDocument";

export const metadata: Metadata = siteMetadata("en");

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <RootDocument locale="en">{children}</RootDocument>;
}
