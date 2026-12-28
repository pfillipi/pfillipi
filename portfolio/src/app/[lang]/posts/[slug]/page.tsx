import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Embed } from "@/components/Embed";
import { dictionaries } from "@/i18n";
import { isLocale, localeTag } from "@/i18n/config";
import { alternates } from "@/lib/alternates";
import { postBySlug } from "@/lib/data";
import { date, pick } from "@/lib/format";
import { sourceOf } from "@/lib/source";

const load = cache(postBySlug);

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/posts/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const post = isLocale(lang) && (await load(slug));
  if (!post) return {};
  return {
    title: pick(post.title, lang).text,
    description: pick(post.body, lang).text.slice(0, 160) || undefined,
    alternates: alternates(lang, `/posts/${slug}`),
  };
}

export default async function PostPage({ params }: PageProps<"/[lang]/posts/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const post = await load(slug);
  if (!post) notFound();
  const t = dictionaries[lang].posts;
  const title = pick(post.title, lang);
  const body = pick(post.body, lang);
  const source = sourceOf(post.url);
  return (
    <article className="band page post">
      <p>
        <Link href={`/${lang}/posts`}>{t.back}</Link>
      </p>
      <h1 lang={localeTag[title.lang]}>{title.text}</h1>
      <p className="tools">
        <time dateTime={post.published_at.toISOString()}>{date(post.published_at, lang)}</time>
      </p>
      {source?.embed && (
        <Embed source={source} title={title.text} play={t.play} note={t.playNote} />
      )}
      <div lang={localeTag[body.lang]} className="post-body">
        {body.text
          .split(/\n\s*\n/)
          .filter(Boolean)
          .map((p, i) => (
            <p key={i}>{p}</p>
          ))}
      </div>
      {source && (
        <p>
          <a href={post.url} className="button">
            {t.open} {source.name === "Link" ? new URL(post.url).hostname : source.name}
          </a>
        </p>
      )}
    </article>
  );
}
