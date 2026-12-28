import Link from "next/link";
import { site } from "@/content/site";
import type { Dictionary } from "@/i18n";
import { localeTag, type Locale } from "@/i18n/config";
import type { Post } from "@/lib/data";
import { date, pick } from "@/lib/format";
import { sourceOf } from "@/lib/source";

export function PostList({
  posts,
  lang,
  t,
}: {
  posts: Post[];
  lang: Locale;
  t: Dictionary["posts"];
}) {
  if (!posts.length) {
    return (
      <div className="no-posts">
        <p>{t.empty}</p>
        <ul>
          {site.social.slice(0, 4).map((s) => (
            <li key={s.name}>
              <a href={s.url}>{s.name}</a>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <ul className="post-list">
      {posts.map((p) => {
        const title = pick(p.title, lang);
        return (
          <li key={p.id}>
            <Link href={`/${lang}/posts/${p.slug}`}>
              <span className="post-source">{sourceOf(p.url)?.name ?? site.name}</span>
              <span className="post-title" lang={localeTag[title.lang]}>
                {title.text}
              </span>
              <time dateTime={p.published_at.toISOString()}>{date(p.published_at, lang)}</time>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
