import type { Metadata } from "next";
import { siteMetadata } from "@/app/_site/metadata";
import { RootDocument } from "@/app/_site/RootDocument";

export const metadata: Metadata = siteMetadata("es");

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <RootDocument locale="es">{children}</RootDocument>;
}
