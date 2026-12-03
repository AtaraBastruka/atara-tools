import type { ToolManifest } from "@/lib/types";

export const emailSignatureManifest: ToolManifest = {
  slug: "email-signature",
  title: { en: "Email Signature", es: "Firma de correo" },
  description: {
    en: "Build a branded email signature from your own colours, logo and details. Copy it as email-safe HTML or download it as a PNG.",
    es: "Crea una firma de correo con tus propios colores, logotipo y datos. Cópiala como HTML compatible con el correo o descárgala como PNG.",
  },
  category: "content",
  layout: "wide",
};
