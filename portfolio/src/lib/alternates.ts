import { localeTag, locales, type Locale } from "@/i18n/config";

/** Canonical address and hreflang links for a page that exists in every language. */
export const alternates = (lang: Locale, path = "") => ({
  canonical: `/${lang}${path}`,
  languages: {
    ...Object.fromEntries(locales.map((l) => [localeTag[l], `/${l}${path}`])),
    "x-default": `/en${path}`,
  },
});
