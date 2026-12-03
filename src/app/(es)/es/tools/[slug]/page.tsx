import type { Metadata } from "next";
import { ToolPage, toolMetadata, toolStaticParams } from "@/app/_site/ToolPage";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = toolStaticParams;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return toolMetadata("es", (await params).slug);
}

export default async function Page({ params }: Props) {
  return <ToolPage locale="es" slug={(await params).slug} />;
}
