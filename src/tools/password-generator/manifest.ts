import type { ToolManifest } from "@/lib/types";

export const passwordGeneratorManifest: ToolManifest = {
  slug: "password-generator",
  title: { en: "Password Generator", es: "Generador de contraseñas" },
  description: {
    en: "Generate a random password or secret with configurable length and character sets.",
    es: "Genera una contraseña o un secreto aleatorio con la longitud y los tipos de caracteres que elijas.",
  },
  category: "security",
};
