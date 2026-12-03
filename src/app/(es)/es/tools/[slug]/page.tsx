import type { Metadata } from "next";
import { ToolPage, toolMetadata, toolStaticParams } from "@/app/_site/ToolPage";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = toolStaticParams;

// Only the slugs above exist. Without this the dev server answers an
// unknown slug with an export error (a 500) instead of the locale's
// not-found page; with it, dev matches the static site, where an unknown
// tool URL is a plain 404.
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return toolMetadata("es", (await params).slug);
}

export default async function Page({ params }: Props) {
  return <ToolPage locale="es" slug={(await params).slug} />;
}
