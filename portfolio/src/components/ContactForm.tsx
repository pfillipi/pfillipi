"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { sendRequest, type FormState } from "@/app/[lang]/actions";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import type { Kind } from "@/lib/data";

export type SlotDay = { day: string; slots: { id: string; time: string; minutes: number }[] };

const kinds: Kind[] = ["meeting", "date", "info"];

export function ContactForm({
  t,
  lang,
  days,
  email,
  today,
}: {
  t: Dictionary["contact"];
  lang: Locale;
  days: SlotDay[];
  email: string;
  today: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendRequest, {});
  const [kind, setKind] = useState<Kind>(days.length ? "meeting" : "date");
  const status = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state.done || state.error) status.current?.focus();
  }, [state]);

  if (state.done) {
    return (
      <p className="done" ref={status} tabIndex={-1} role="status">
        {t.done[state.done]}
      </p>
    );
  }

  const v = state.values ?? {};
  const invalid = (field: string) =>
    state.error === field ? { "aria-invalid": true, "aria-describedby": "form-error" } : {};

  return (
    <form
      action={action}
      onSubmit={(e) => {
        // React resets a form after its action, which would undo the chosen kind of request when
        // the visitor has something to correct. The action above still serves pages without script.
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="contact-form"
      noValidate
    >
      <input type="hidden" name="lang" value={lang} />
      <fieldset className="kinds">
        <legend>{t.legend}</legend>
        {kinds.map((k) => (
          <label key={k}>
            <input
              type="radio"
              name="kind"
              value={k}
              checked={kind === k}
              onChange={() => setKind(k)}
            />
            <span>{t.kinds[k]}</span>
          </label>
        ))}
      </fieldset>

      {kind === "meeting" && (
        <fieldset className="slots" {...invalid("slot")}>
          <legend>{t.slots}</legend>
          <p className="hint">{days.length ? t.zone : t.noSlots}</p>
          {days.map((d) => (
            <div className="slot-day" key={d.day}>
              <span>{d.day}</span>
              <div>
                {d.slots.map((s) => (
                  <label key={s.id}>
                    <input type="radio" name="slot" value={s.id} defaultChecked={v.slot === s.id} />
                    <span>
                      <span className="visually-hidden">{d.day} </span>
                      {s.time}
                      <small>
                        {s.minutes} {t.minutes}
                      </small>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </fieldset>
      )}

      {kind === "date" && (
        <div className="pair">
          <label>
            {t.day}
            <input
              id="date"
              type="date"
              name="date"
              min={today}
              defaultValue={v.date}
              required
              {...invalid("date")}
            />
          </label>
          <label>
            {t.time}
            <input
              id="time"
              type="time"
              name="time"
              step={900}
              defaultValue={v.time || "10:00"}
              required
              {...invalid("date")}
            />
          </label>
          <p className="hint">{t.zone}</p>
        </div>
      )}

      <div className="pair">
        <label>
          {t.name}
          <input
            id="name"
            name="name"
            autoComplete="name"
            maxLength={100}
            defaultValue={v.name}
            required
            {...invalid("name")}
          />
        </label>
        <label>
          {t.email}
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={200}
            defaultValue={v.email}
            required
            {...invalid("email")}
          />
        </label>
      </div>
      <label>
        {t.company}
        <input
          id="company"
          name="company"
          autoComplete="organization"
          maxLength={150}
          defaultValue={v.company}
        />
      </label>
      <label>
        {kind === "info" ? t.message : t.messageOptional}
        <textarea
          id="message"
          name="message"
          rows={5}
          maxLength={4000}
          defaultValue={v.message}
          required={kind === "info"}
          {...invalid("message")}
        />
      </label>
      {/* Hidden from people; automated senders tend to fill it in. */}
      <div className="trap" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {state.error && (
        <p className="error" id="form-error" ref={status} tabIndex={-1} role="alert">
          {t.errors[state.error]}
        </p>
      )}
      <button className="button" disabled={pending || (kind === "meeting" && !days.length)}>
        {pending ? t.sending : t.send[kind]}
      </button>
      <p className="hint">
        <a href={`/${lang}/privacy`}>{t.privacy}</a>. {t.or} <a href={`mailto:${email}`}>{email}</a>
        .
      </p>
    </form>
  );
}
