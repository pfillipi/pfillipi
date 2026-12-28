import { localeTag, type Locale } from "../i18n/config.ts";

const TZ = "Europe/Oslo";

const format = (d: Date, lang: Locale, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(localeTag[lang], { timeZone: TZ, ...options }).format(d);

export const day = (d: Date, lang: Locale) =>
  format(d, lang, { weekday: "long", day: "numeric", month: "long" });
export const time = (d: Date, lang: Locale) =>
  format(d, lang, { hour: "2-digit", minute: "2-digit" });
export const date = (d: Date, lang: Locale) =>
  format(d, lang, { day: "numeric", month: "long", year: "numeric" });

/** Falls back to English, then Norwegian, then whatever has been written. */
export function pick(text: Partial<Record<Locale, string>>, lang: Locale) {
  for (const l of [lang, "en", "no", "da", "sv", "de"] as Locale[]) {
    if (text[l]) return { text: text[l], lang: l };
  }
  return { text: "", lang };
}
