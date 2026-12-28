import "server-only";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import { query } from "./db";

export type Slot = { id: string; starts_at: Date; minutes: number };
export type Kind = "meeting" | "date" | "info";
export type Status = "new" | "confirmed" | "declined" | "done";
export type Request = {
  id: string;
  kind: Kind;
  slot_id: string | null;
  starts_at: Date | null;
  minutes: number | null;
  name: string;
  email: string;
  company: string;
  message: string;
  lang: Locale;
  status: Status;
  created_at: Date;
};
export type Text = Partial<Record<Locale, string>>;
export type Post = {
  id: string;
  slug: string;
  url: string;
  title: Text;
  body: Text;
  published_at: Date;
};

/** The public pages must stay up without a database, so failures become "nothing to show". */
async function orElse<T>(fallback: T, load: () => Promise<T>): Promise<T> {
  await connection();
  try {
    return await load();
  } catch (e) {
    console.error("Database:", e instanceof Error ? e.message : e);
    return fallback;
  }
}

/** A confirmed meeting at a suggested time also blocks the open times it overlaps. */
export const notBlocked = `not exists (select 1 from requests d
  where d.kind = 'date' and d.status = 'confirmed'
    and d.starts_at < s.starts_at + make_interval(mins => s.minutes)
    and d.starts_at + make_interval(mins => d.minutes) > s.starts_at)`;

export const openSlots = () =>
  orElse<Slot[]>([], () =>
    query<Slot>(
      `select id, starts_at, minutes from slots s
       where starts_at > now() + interval '2 hours'
         and not exists (select 1 from requests r
           where r.slot_id = s.id and r.status in ('new', 'confirmed'))
         and ${notBlocked}
       order by starts_at limit 60`,
    ),
  );

export const publishedPosts = (limit = 100) =>
  orElse<Post[]>([], () =>
    query<Post>(
      "select * from posts where published_at <= now() order by published_at desc limit $1",
      [limit],
    ),
  );

export const postBySlug = (slug: string) =>
  orElse<Post | null>(
    null,
    async () =>
      (
        await query<Post>("select * from posts where slug = $1 and published_at <= now()", [slug])
      )[0] ?? null,
  );

/** Counts one attempt and says whether the caller is still under the limit. */
export async function withinLimit(key: string, max: number, minutes: number) {
  await query("delete from hits where at < now() - interval '1 day'");
  await query("insert into hits (key) values ($1)", [key]);
  const [{ n }] = await query<{ n: number }>(
    "select count(*)::int as n from hits where key = $1 and at > now() - make_interval(mins => $2)",
    [key, minutes],
  );
  return n <= max;
}
