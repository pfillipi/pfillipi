"use client";

import { usePathname, useRouter } from "next/navigation";
import { localeName, locales, type Locale } from "@/i18n/config";

export function LanguageSelect({ lang, label }: { lang: Locale; label: string }) {
  const path = usePathname();
  const router = useRouter();
  return (
    <select
      id="language"
      className="language"
      aria-label={label}
      value={lang}
      onChange={(e) => router.push(path.replace(/^\/[^/]+/, `/${e.target.value}`))}
    >
      {locales.map((l) => (
        <option key={l} value={l} lang={l}>
          {localeName[l]}
        </option>
      ))}
    </select>
  );
}
