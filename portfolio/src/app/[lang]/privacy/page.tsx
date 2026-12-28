import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "@/content/site";
import { dictionaries } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { alternates } from "@/lib/alternates";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: dictionaries[lang].privacy.title, alternates: alternates(lang, "/privacy") };
}

export default async function Privacy({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionaries[lang].privacy;
  return (
    <div className="band page">
      <h1>{t.title}</h1>
      {t.paragraphs.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <p>
        {site.name}, <a href={`mailto:${site.email}`}>{site.email}</a>
      </p>
    </div>
  );
}
