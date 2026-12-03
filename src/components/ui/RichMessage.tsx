const BOLD_MARKER = /\*\*(.+?)\*\*/;

/**
 * Renders a message string with its `**button names**` in bold. Keeps the
 * emphasis inside the translated sentence, so each language can put the
 * button name wherever its word order needs it.
 */
export function RichMessage({ text }: { text: string }) {
  return text.split(BOLD_MARKER).map((part, index) =>
    index % 2 === 1 ? (
      <strong key={index} className="font-medium text-foreground">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}
