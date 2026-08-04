/** Values shared by the server runtime and the browser (no database imports). */

export const LANGUAGES: Record<string, string> = {
  en: "English",
  hi: "हिन्दी (Hindi)",
  mr: "मराठी (Marathi)",
  ta: "தமிழ் (Tamil)",
  bn: "বাংলা (Bengali)",
  te: "తెలుగు (Telugu)",
};

export type Option = { key: string; text: string };

export function parseOptions(raw: unknown): Option[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((o) =>
    o && typeof o === "object" && "key" in o && "text" in o
      ? [{ key: String((o as Option).key), text: String((o as Option).text) }]
      : [],
  );
}
