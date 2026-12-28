import { ImageResponse } from "next/og";
import { level, session } from "@/content/session";
import { site } from "@/content/site";
import { dictionaries } from "@/i18n";
import { defaultLocale, isLocale } from "@/i18n/config";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = site.name;

const colour = { w: "#f4f6f8", b: "#1f9cf0", g: "#3cb043", y: "#f7d533", r: "#f2332b" };
const total = session.reduce((sum, s) => sum + s.seconds, 0);

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const t = dictionaries[isLocale(lang) ? lang : defaultLocale];
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#5c0f22",
        color: "#ffe9e6",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", padding: "64px 72px 0" }}>
        <div style={{ fontSize: 34 }}>{site.name}</div>
        <div style={{ fontSize: 76, lineHeight: 1.05, marginTop: 20, maxWidth: 960 }}>
          {t.hero.title}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", height: 260 }}>
        {session.map((s, i) => (
          <div
            key={i}
            style={{
              width: (s.seconds / total) * 1200,
              height: level[s.zone] * 50,
              background: colour[s.zone],
            }}
          />
        ))}
      </div>
    </div>,
    size,
  );
}
