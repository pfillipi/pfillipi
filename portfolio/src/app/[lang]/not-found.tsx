"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { dictionaries } from "@/i18n";
import { defaultLocale, isLocale } from "@/i18n/config";

export default function NotFound() {
  const { lang: param } = useParams();
  const lang = isLocale(param) ? param : defaultLocale;
  const t = dictionaries[lang].notFound;
  return (
    <div className="band page">
      <h1>{t.title}</h1>
      <p>
        <Link href={`/${lang}`} className="button">
          {t.home}
        </Link>
      </p>
    </div>
  );
}
