import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ContactForm, type SlotDay } from "@/components/ContactForm";
import { PostList } from "@/components/PostList";
import { SessionChart } from "@/components/SessionChart";
import { Tuner } from "@/components/Tuner";
import { degrees, jobs, spoken } from "@/content/experience";
import { site } from "@/content/site";
import { dictionaries } from "@/i18n";
import { isLocale, localeName, localeTag, type Locale } from "@/i18n/config";
import { alternates } from "@/lib/alternates";
import { openSlots, publishedPosts } from "@/lib/data";
import { day, time } from "@/lib/format";
import screenshot from "../../../public/work/loepeintervaller.webp";

const repo = (name: string) => `https://github.com/pfillipi/${name}`;

const hello: { lang: Locale; file: string; code: string }[] = [
  { lang: "no", file: "Swift", code: 'print("Hei!")' },
  { lang: "sv", file: "TypeScript", code: 'console.log("Hej!")' },
  { lang: "da", file: "SQL", code: "select 'Hej!';" },
  { lang: "de", file: "Java", code: 'System.out.println("Hallo!");' },
  { lang: "en", file: "React Native", code: "<Text>Hello!</Text>" },
];

const siteLanguages = [
  ["no", "Hei"],
  ["en", "Hello"],
  ["pt", "Olá"],
  ["es", "Hola"],
  ["fr", "Bonjour"],
  ["de", "Hallo"],
  ["it", "Ciao"],
  ["sv", "Hej"],
  ["ja", "こんにちは"],
  ["zh-Hans", "你好"],
  ["ko", "안녕하세요"],
  ["hi", "नमस्ते"],
];

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { alternates: alternates(lang) } : {};
}

function month(value: string, lang: Locale) {
  return new Intl.DateTimeFormat(localeTag[lang], {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}-15T00:00:00Z`));
}

async function Posts({ lang }: { lang: Locale }) {
  const posts = await publishedPosts(4);
  const t = dictionaries[lang].posts;
  return (
    <>
      <PostList posts={posts} lang={lang} t={t} />
      {posts.length > 0 && (
        <p className="more">
          <Link href={`/${lang}/posts`}>{t.all}</Link>
        </p>
      )}
    </>
  );
}

async function Contact({ lang }: { lang: Locale }) {
  const days: SlotDay[] = [];
  for (const s of await openSlots()) {
    const label = day(s.starts_at, lang);
    if (days.at(-1)?.day !== label) days.push({ day: label, slots: [] });
    days.at(-1)!.slots.push({ id: s.id, time: time(s.starts_at, lang), minutes: s.minutes });
  }
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: site.timeZone });
  return (
    <ContactForm
      t={dictionaries[lang].contact}
      lang={lang}
      days={days}
      email={site.email}
      today={today}
    />
  );
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionaries[lang];
  const { bank, running, community, itpanytt } = t.work;

  return (
    <>
      <section className="hero">
        <div className="band hero-text">
          <h1>{t.hero.title}</h1>
          <div>
            <p>{t.hero.lead}</p>
            <p className="actions">
              <a href="#contact" className="button">
                {t.hero.book}
              </a>
              <a href="#work">{t.hero.work}</a>
            </p>
          </div>
        </div>
        <SessionChart caption={t.hero.chart} />
      </section>

      <section className="band services">
        <h2>{t.services.title}</h2>
        <dl>
          {t.services.items.map((s) => (
            <div key={s.name}>
              <dt>{s.name}</dt>
              <dd>{s.text}</dd>
              <dd className="tools">{s.tools}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="work" className="work">
        <h2 className="band">{t.work.title}</h2>
        <article className="band bank">
          <div>
            <h3>{bank.name}</h3>
            <p>{bank.text}</p>
            <p className="tools">
              {bank.role}. {bank.since}.
            </p>
          </div>
          <div className="swap">
            <div className="terminal">
              <pre aria-hidden="true">
                {
                  "IDENTIFICATION DIVISION.\nPROGRAM-ID. BALANCE.\nPROCEDURE DIVISION.\n    DISPLAY WS-BALANCE.\n    STOP RUN."
                }
              </pre>
              <p>{bank.from}</p>
            </div>
            <div className="editor">
              <pre aria-hidden="true">
                {"export function Balance({ value }) {\n  return <output>{value}</output>;\n}"}
              </pre>
              <p>{bank.to}</p>
            </div>
          </div>
        </article>
        <article className="band running">
          <div className="phone">
            <Image
              src={screenshot}
              alt={running.alt}
              sizes="(max-width: 700px) 70vw, 340px"
              placeholder="blur"
            />
          </div>
          <div>
            <h3 lang="nb">{running.name}</h3>
            <p>{running.text}</p>
            <p className="tools">{running.tools}</p>
            <p>
              <a href={repo("loepeintervaller")}>{t.work.code}</a>
            </p>
          </div>
        </article>
        <div className="band two">
          <article>
            <ul className="hello" aria-hidden="true">
              {siteLanguages.map(([code, word]) => (
                <li key={code} lang={code}>
                  {word}
                </li>
              ))}
            </ul>
            <h3>{community.name}</h3>
            <p>{community.text}</p>
            <p className="tools">{community.tools}</p>
            <p>
              <a href={repo("grunerlokka-gruppen")}>{t.work.code}</a>
            </p>
          </article>
          <article>
            <h3 lang="nb">{itpanytt.name}</h3>
            <p>{itpanytt.text}</p>
            <p className="tools">{itpanytt.tools}</p>
            <p>
              <a href={repo("itpanytt-ia")}>{t.work.code}</a>
            </p>
          </article>
        </div>
      </section>

      <section id="hardware" className="hardware">
        <div className="band">
          <h2>{t.hardware.title}</h2>
          <div className="hardware-text">
            <div>
              <p>{t.hardware.text}</p>
              <p>{t.hardware.native}</p>
            </div>
            <dl>
              {t.hardware.items.map((i) => (
                <div key={i.name}>
                  <dt>{i.name}</dt>
                  <dd>{i.text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <Tuner t={t.hardware.tuner} />
        </div>
      </section>

      <section className="band data">
        <h2>{t.data.title}</h2>
        <p>{t.data.text}</p>
        <ol>
          {t.data.steps.map((s) => (
            <li key={s.name}>
              <strong>{s.name}</strong>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section id="experience" className="band experience">
        <h2>{t.experience.title}</h2>
        <ol>
          {jobs.map((j) => (
            <li key={j.id}>
              <p className="period">
                {month(j.from, lang)} – {j.to ? month(j.to, lang) : t.experience.now}
              </p>
              <div>
                <h3>{j.company}</h3>
                <p className="role">
                  {t.experience.roles[j.role]}, {j.place}
                </p>
                <p>{t.experience.jobs[j.id]}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="education">
          <h3>{t.experience.education}</h3>
          <ul>
            {degrees.map((d) => (
              <li key={d.id}>
                <strong>{t.experience.degrees[d.id]}</strong>
                <span>
                  {d.school}, {d.years}
                </span>
              </li>
            ))}
          </ul>
          <p>{t.experience.degreesNote}</p>
        </div>
      </section>

      <section className="languages">
        <div className="band">
          <h2>{t.languages.title}</h2>
          <div className="languages-grid">
            <div>
              <p>{t.languages.text}</p>
              <ul className="code">
                {hello.map((h) => (
                  <li key={h.lang}>
                    <Link
                      href={`/${h.lang}`}
                      hrefLang={localeTag[h.lang]}
                      aria-current={h.lang === lang ? "true" : undefined}
                    >
                      <span lang={localeTag[h.lang]}>{localeName[h.lang]}</span>
                      <code>{h.code}</code>
                      <small>{h.file}</small>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3>{t.languages.speak}</h3>
              <dl>
                {spoken.map((s) => (
                  <div key={s.code}>
                    <dt>{t.languages.names[s.code]}</dt>
                    <dd>{t.languages.levels[s.level]}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      <section id="posts" className="band posts">
        <h2>{t.posts.title}</h2>
        <Suspense>
          <Posts lang={lang} />
        </Suspense>
      </section>

      <section id="contact" className="contact">
        <div className="band">
          <div className="contact-intro">
            <h2>{t.contact.title}</h2>
            <p>{t.contact.text}</p>
          </div>
          <Suspense>
            <Contact lang={lang} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
