"use server";

import { after } from "next/server";
import { site } from "@/content/site";
import { defaultLocale, isLocale } from "@/i18n/config";
import { visitorKey } from "@/lib/auth";
import { notBlocked, withinLimit, type Kind } from "@/lib/data";
import { isUniqueViolation, query } from "@/lib/db";
import { day, time } from "@/lib/format";
import { sendMail } from "@/lib/mail";
import type { Dictionary } from "@/i18n";

export type FormState = {
  done?: Kind;
  error?: keyof Dictionary["contact"]["errors"];
  values?: Record<string, string>;
};

const isKind = (v: string): v is Kind => ["meeting", "date", "info"].includes(v);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const kindLabel: Record<Kind, string> = {
  meeting: "Pedido de reunião",
  date: "Sugestão de data",
  info: "Pedido de informações",
};

export async function sendRequest(_: FormState, form: FormData): Promise<FormState> {
  const field = (name: string, max: number) => {
    const v = form.get(name);
    return typeof v === "string" ? v.trim().slice(0, max) : "";
  };
  const values = {
    slot: field("slot", 36),
    date: field("date", 10),
    time: field("time", 5),
    name: field("name", 100),
    email: field("email", 200),
    company: field("company", 150),
    message: field("message", 4000),
  };
  const fail = (error: FormState["error"]): FormState => ({ error, values });

  const rawKind = field("kind", 10);
  const kind: Kind = isKind(rawKind) ? rawKind : "info";
  const rawLang = field("lang", 2);
  const lang = isLocale(rawLang) ? rawLang : defaultLocale;

  if (field("website", 10)) return { done: kind };
  if (kind === "meeting" && !uuid.test(values.slot)) return fail("slot");
  if (
    kind === "date" &&
    !(/^\d{4}-\d\d-\d\d$/.test(values.date) && /^([01]\d|2[0-3]):[0-5]\d$/.test(values.time))
  ) {
    return fail("date");
  }
  if (!values.name) return fail("name");
  if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(values.email)) return fail("email");
  if (kind === "info" && values.message.length < 3) return fail("message");

  let startsAt: Date | null = null;
  try {
    if (!(await withinLimit(`form:${await visitorKey()}`, 6, 60))) return fail("rate");

    const person = [values.name, values.email, values.company, values.message, lang];
    let rows: { starts_at: Date | null }[];
    if (kind === "meeting") {
      // Two people can press the button at once; the unique index lets only one of them through.
      rows = await query(
        `insert into requests (kind, slot_id, starts_at, minutes, name, email, company, message, lang)
         select 'meeting', id, starts_at, minutes, $2, $3, $4, $5, $6
         from slots s where id = $1 and starts_at > now() and ${notBlocked} returning starts_at`,
        [values.slot, ...person],
      );
      if (!rows.length) return fail("taken");
    } else if (kind === "date") {
      const local = `${values.date} ${values.time}`;
      rows = await query(
        `insert into requests (kind, starts_at, minutes, name, email, company, message, lang)
         select 'date', $1::timestamp at time zone $2, 30, $3, $4, $5, $6, $7
         where $1::timestamp at time zone $2 between now() and now() + interval '1 year'
         returning starts_at`,
        [local, site.timeZone, ...person],
      );
      if (!rows.length) return fail("date");
    } else {
      rows = await query(
        `insert into requests (kind, name, email, company, message, lang)
         values ('info', $1, $2, $3, $4, $5) returning starts_at`,
        person,
      );
    }
    startsAt = rows[0].starts_at;
  } catch (e) {
    if (isUniqueViolation(e)) return fail("taken");
    // 22008: a well-formed date that does not exist, such as 31 February.
    if (typeof e === "object" && e && "code" in e && e.code === "22008") return fail("date");
    console.error("Request:", e instanceof Error ? e.message : e);
    return fail("down");
  }

  after(() =>
    sendMail({
      to: process.env.MAIL_TO || site.email,
      replyTo: values.email,
      subject: `${kindLabel[kind]}: ${values.name}`,
      text: [
        `${values.name} <${values.email}>`,
        values.company,
        startsAt && `${day(startsAt, "no")} ${time(startsAt, "no")} (Oslo)`,
        "",
        values.message,
        "",
        `${site.url}/admin`,
      ]
        .filter((l) => l !== null)
        .join("\n"),
    }),
  );
  return { done: kind };
}
