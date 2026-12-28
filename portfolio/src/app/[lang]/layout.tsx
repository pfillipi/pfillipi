import "@fontsource-variable/schibsted-grotesk/wght.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LanguageSelect } from "@/components/LanguageSelect";
import { Shell } from "@/components/Shell";
import { ThemeButton } from "@/components/ThemeButton";
import { site } from "@/content/site";
import { dictionaries } from "@/i18n";
import { isLocale, localeTag, locales } from "@/i18n/config";
import "../globals.css";

export const viewport: Viewport = {
  themeColor: "#5c0f22",
  viewportFit: "cover",
};

export const generateStaticParams = () => locales.map((lang) => ({ lang }));

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = dictionaries[lang];
  return {
    metadataBase: new URL(site.url),
    title: { default: t.meta.title, template: `%s | ${site.name}` },
    description: t.meta.description,
    openGraph: { type: "website", siteName: site.name, locale: localeTag[lang].replace("-", "_") },
    twitter: { card: "summary_large_image" },
  };
}

export default async function Layout({ params, children }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionaries[lang];
  const links = [
    [`/${lang}#work`, t.nav.work],
    [`/${lang}#experience`, t.nav.experience],
    [`/${lang}#hardware`, t.nav.hardware],
    [`/${lang}/posts`, t.nav.posts],
    [`/${lang}#contact`, t.nav.contact],
  ];
  return (
    <Shell lang={localeTag[lang]}>
      <a href="#content" className="skip">
        {t.nav.skip}
      </a>
      <header className="top band">
        <Link href={`/${lang}`} className="name">
          {site.name}
        </Link>
        <nav aria-label={t.nav.menu}>
          {links.map(([href, label]) => (
            <Link key={href} href={href}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="settings">
          <LanguageSelect lang={lang} label={t.nav.language} />
          <ThemeButton label={t.nav.theme} />
        </div>
      </header>
      <main id="content">{children}</main>
      <footer className="band">
        <p>
          {t.footer.note}
          <br />
          <a href={`mailto:${site.email}`}>{site.email}</a>
        </p>
        <ul>
          {site.social.map((s) => (
            <li key={s.name}>
              <a href={s.url} rel="me">
                {s.name}
              </a>
            </li>
          ))}
          <li>
            <Link href={`/${lang}/privacy`}>{t.privacy.link}</Link>
          </li>
        </ul>
      </footer>
    </Shell>
  );
}
