export const locales = ["no", "sv", "da", "de", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "no";

export const isLocale = (v: unknown): v is Locale =>
  typeof v === "string" && (locales as readonly string[]).includes(v);

export const localeName: Record<Locale, string> = {
  no: "Norsk",
  sv: "Svenska",
  da: "Dansk",
  de: "Deutsch",
  en: "English",
};

/** BCP 47 tags for <html lang>, hreflang and Intl. */
export const localeTag: Record<Locale, string> = {
  no: "nb-NO",
  sv: "sv-SE",
  da: "da-DK",
  de: "de-DE",
  en: "en-GB",
};

/** Picks the best supported language from an Accept-Language header. */
export function preferredLocale(header: string | null): Locale {
  const ranked = (header ?? "")
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { base: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { base } of ranked) {
    if (base === "nb" || base === "nn") return "no";
    if (isLocale(base)) return base;
  }
  // Someone who reads none of the five is more likely to manage English than Norwegian.
  return ranked.some((r) => r.base && r.base !== "*") ? "en" : defaultLocale;
}
