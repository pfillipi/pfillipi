import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostList } from "@/components/PostList";
import { dictionaries } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { alternates } from "@/lib/alternates";
import { publishedPosts } from "@/lib/data";

export async function generateMetadata({ params }: PageProps<"/[lang]/posts">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: dictionaries[lang].posts.title, alternates: alternates(lang, "/posts") };
}

export default async function Posts({ params }: PageProps<"/[lang]/posts">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionaries[lang].posts;
  return (
    <div className="band page posts">
      <h1>{t.title}</h1>
      <PostList posts={await publishedPosts()} lang={lang} t={t} />
    </div>
  );
}
