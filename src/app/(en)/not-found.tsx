import type { Metadata } from "next";
import { NotFoundPage } from "@/app/_site/NotFoundPage";
import { siteMessages } from "@/app/_site/messages";

export const metadata: Metadata = { title: siteMessages.en.notFoundTitle };

export default function NotFound() {
  return <NotFoundPage locale="en" />;
}
