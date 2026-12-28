"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { site } from "@/content/site";
import { dictionaries } from "@/i18n";
import { locales } from "@/i18n/config";
import { endSession, passwordMatches, requireAdmin, startSession, visitorKey } from "@/lib/auth";
import { withinLimit, type Request, type Text } from "@/lib/data";
import { isUniqueViolation, query } from "@/lib/db";
import { day, pick, time } from "@/lib/format";
import { ics } from "@/lib/ics";
import { sendMail } from "@/lib/mail";
import { sourceOf } from "@/lib/source";

const text = (form: FormData, name: string, max = 200) => {
  const v = form.get(name);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
};

export async function login(form: FormData) {
  if (!(await withinLimit(`login:${await visitorKey()}`, 8, 15))) redirect("/admin/login?e=limite");
  if (!passwordMatches(text(form, "password", 500))) redirect("/admin/login?e=senha");
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export async function answer(form: FormData) {
  await requireAdmin();
  const id = text(form, "id", 36);
  const status = text(form, "status", 10);
  const note = text(form, "note", 2000);
  if (!["confirmed", "declined", "done"].includes(status)) redirect("/admin");

  // Only moves that make sense: a declined or finished request stays that way.
  const rows = await query<Request>(
    `update requests set status = $2 where id = $1 and (
       (status = 'new' and $2 in ('confirmed', 'declined') and kind <> 'info')
       or (status = 'confirmed' and $2 = 'declined')
       or (status = 'new' and $2 = 'done' and kind = 'info'))
     returning *`,
    [id, status],
  );
  const r = rows[0];
  if (!r) redirect("/admin?m=mudou");
  if (r.kind === "info" || !r.starts_at) redirect("/admin?m=ok");

  const t = dictionaries[r.lang].mail;
  const confirmed = status === "confirmed";
  const when = `${day(r.starts_at, r.lang)}, ${time(r.starts_at, r.lang)} (${t.zone})`;
  const sent = await sendMail({
    to: r.email,
    replyTo: process.env.MAIL_TO || site.email,
    subject: `${confirmed ? t.confirmed : t.declined}: ${when}`,
    text: [
      `${t.hello} ${r.name},`,
      "",
      confirmed ? t.confirmedText : t.declinedText,
      when,
      ...(confirmed ? [] : [`${site.url}/${r.lang}#contact`]),
      ...(note ? ["", note] : []),
      "",
      t.bye,
      site.name,
    ].join("\n"),
    calendar: confirmed
      ? ics({
          id: r.id,
          start: r.starts_at,
          minutes: r.minutes ?? 30,
          title: `${site.name} / ${r.name}`,
          description: note,
        })
      : undefined,
  });
  redirect(`/admin?m=${sent ? "enviado" : "sememail"}`);
}

export async function deleteRequest(form: FormData) {
  await requireAdmin();
  await query("delete from requests where id = $1", [text(form, "id", 36)]);
  redirect("/admin?m=ok");
}

export async function addSlots(form: FormData) {
  await requireAdmin();
  const date = text(form, "date", 10);
  const from = text(form, "from", 5);
  const to = text(form, "to", 5);
  const minutes = Number(text(form, "minutes", 3));
  const weeks = Number(text(form, "weeks", 2));
  const clock = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    !clock.test(from) ||
    !clock.test(to) ||
    from >= to ||
    ![15, 30, 45, 60, 90].includes(minutes) ||
    !(Number.isInteger(weeks) && weeks >= 1 && weeks <= 12)
  ) {
    redirect("/admin?m=horario#agenda");
  }
  // Times are written as Oslo wall-clock time, so they stay put when summer time starts or ends.
  const rows = await query(
    `insert into slots (starts_at, minutes)
     select (t + make_interval(weeks => w)) at time zone $4, $3::int
     from generate_series($1::timestamp, $2::timestamp - make_interval(mins => $3::int),
            make_interval(mins => $3::int)) t,
          generate_series(0, $5::int - 1) w
     where (t + make_interval(weeks => w)) at time zone $4 > now()
       and not exists (select 1 from slots s
         where s.starts_at < ((t + make_interval(weeks => w)) at time zone $4)
                             + make_interval(mins => $3::int)
           and s.starts_at + make_interval(mins => s.minutes)
               > (t + make_interval(weeks => w)) at time zone $4)
     on conflict do nothing returning id`,
    [`${date} ${from}`, `${date} ${to}`, minutes, site.timeZone, weeks],
  );
  redirect(`/admin?m=${rows.length ? "ok" : "nenhum"}#agenda`);
}

export async function deleteSlot(form: FormData) {
  await requireAdmin();
  // A time someone is waiting for must be answered, not silently removed.
  await query(
    `delete from slots where id = $1 and not exists (
       select 1 from requests where slot_id = $1 and status in ('new', 'confirmed'))`,
    [text(form, "id", 36)],
  );
  redirect("/admin?m=ok#agenda");
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/ø/g, "o")
    .replace(/æ/g, "ae")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 8)
    .join("-");

export async function savePost(form: FormData) {
  await requireAdmin();
  const id = text(form, "id", 36);
  const url = text(form, "url", 500);
  const date = text(form, "date", 10);
  const title: Text = {};
  const body: Text = {};
  for (const l of locales) {
    if (text(form, `title-${l}`)) title[l] = text(form, `title-${l}`);
    if (text(form, `body-${l}`, 20000)) {
      body[l] = text(form, `body-${l}`, 20000).replace(/\r\n/g, "\n");
    }
  }
  const back = id ? `&post=${id}` : "";
  if (!Object.keys(title).length) redirect(`/admin?m=titulo${back}#posts`);
  if (url && !sourceOf(url)) redirect(`/admin?m=link${back}#posts`);
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) redirect(`/admin?m=titulo${back}#posts`);

  const values = [url, JSON.stringify(title), JSON.stringify(body), date, site.timeZone];
  if (id) {
    await query(
      `update posts set url = $1, title = $2::jsonb, body = $3::jsonb,
         published_at = $4::timestamp at time zone $5 where id = $6`,
      [...values, id],
    );
  } else {
    const base = slugify(pick(title, "en").text) || "post";
    const insert = (slug: string) =>
      query(
        `insert into posts (url, title, body, published_at, slug)
         values ($1, $2::jsonb, $3::jsonb, $4::timestamp at time zone $5, $6)`,
        [...values, slug],
      );
    try {
      await insert(base);
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
      await insert(`${base}-${randomBytes(3).toString("hex")}`);
    }
  }
  redirect("/admin?m=ok#posts");
}

export async function deletePost(form: FormData) {
  await requireAdmin();
  await query("delete from posts where id = $1", [text(form, "id", 36)]);
  redirect("/admin?m=ok#posts");
}
