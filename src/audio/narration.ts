/** The ElevenLabs voice that reads greetings aloud: Lily, warm and British. */
export const NARRATOR = { id: "pFZP5JQG7iQjIQuC4Bku", name: "Lily" } as const;

export interface NarrationInput {
  recipientName: string;
  senderName: string;
  message: string;
  subtitle?: string;
}

/** Ends a sentence with punctuation, so the voice pauses in the right place. */
function sentence(text: string) {
  const t = text.trim();
  return /[.!?…]$/.test(t) ? t : `${t}.`;
}

/**
 * What the narrator says: "Dear Kelly… <message> <subtitle>. With love, from
 * <sender>." Built the same way on the server (to read it) and in the studio
 * (to notice when the words have changed since it was read).
 */
export function narrationScript({ recipientName, senderName, message, subtitle }: NarrationInput) {
  const lines = message
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .join(" ");
  const parts = [`Dear ${recipientName.trim()}…`, sentence(lines)];
  if (subtitle?.trim()) parts.push(sentence(subtitle.replace(/&/g, "and")));
  parts.push(`With love, from ${sentence(senderName)}`);
  return parts.join(" ");
}
