import assert from "node:assert/strict";
import { test } from "node:test";
import { preferredLocale } from "../src/i18n/config.ts";
import { pick } from "../src/lib/format.ts";
import { ics } from "../src/lib/ics.ts";
import { detectPitch, nearestString, strings } from "../src/lib/pitch.ts";
import { sourceOf } from "../src/lib/source.ts";

test("the tuner finds every open string within two cents, overtones included", () => {
  for (const rate of [44100, 48000]) {
    for (const [index, { hz }] of strings.entries()) {
      const samples = Float32Array.from({ length: 4096 }, (_, i) => {
        const t = (2 * Math.PI * hz * i) / rate;
        return 0.1 * Math.sin(t) + 0.12 * Math.sin(2 * t) + 0.06 * Math.sin(3 * t);
      });
      const found = nearestString(detectPitch(samples, rate)!);
      assert.equal(found.index, index);
      assert.ok(Math.abs(found.cents) < 2, `${hz} Hz at ${rate}: ${found.cents}`);
    }
  }
});

test("the tuner ignores silence and noise", () => {
  assert.equal(detectPitch(new Float32Array(4096), 48000), null);
  let seed = 1;
  const noise = Float32Array.from({ length: 4096 }, () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647 - 0.5;
  });
  assert.equal(detectPitch(noise, 48000), null);
});

test("post links are recognised", () => {
  const id = "dQw4w9WgXcQ";
  for (const url of [
    `https://www.youtube.com/watch?v=${id}&t=3`,
    `https://youtu.be/${id}?si=x`,
    `https://youtube.com/shorts/${id}`,
  ]) {
    assert.match(sourceOf(url)!.embed!, new RegExp(`nocookie.com/embed/${id}`));
  }
  assert.equal(
    sourceOf("https://www.instagram.com/vpfillipi/reel/AbC_1-x/?igsh=1")!.embed,
    "https://www.instagram.com/reel/AbC_1-x/embed",
  );
  assert.equal(
    sourceOf("https://www.linkedin.com/posts/someone_topic-activity-7123456789012345678-AbCd")!
      .embed,
    "https://www.linkedin.com/embed/feed/update/urn:li:activity:7123456789012345678",
  );
  assert.equal(sourceOf("https://github.com/pfillipi/loepeintervaller")!.name, "GitHub");
  assert.equal(sourceOf("https://notyoutube.com/watch?v=x")!.name, "Link");
  assert.equal(sourceOf("javascript:alert(1)"), null);
  assert.equal(sourceOf("http://github.com"), null);
});

test("language choice follows the browser", () => {
  assert.equal(preferredLocale("nn-NO,nn;q=0.9,en;q=0.8"), "no");
  assert.equal(preferredLocale("en;q=0.5,de-AT"), "de");
  assert.equal(preferredLocale("pt-BR,pt;q=0.9"), "en");
  assert.equal(preferredLocale(null), "no");
});

test("missing translations fall back", () => {
  assert.deepEqual(pick({ no: "Hei" }, "de"), { text: "Hei", lang: "no" });
  assert.deepEqual(pick({ no: "Hei", en: "Hi" }, "de"), { text: "Hi", lang: "en" });
});

test("calendar files are escaped, folded and in UTC", () => {
  const file = ics({
    id: "1",
    start: new Date("2027-01-04T09:00:00Z"),
    minutes: 45,
    title: "Møte; Fillipi, Kari",
    description: "æøå ".repeat(40) + "\nEND:VEVENT",
  });
  assert.match(file, /DTSTART:20270104T090000Z\r\nDTEND:20270104T094500Z\r\n/);
  assert.match(file, /SUMMARY:Møte\\; Fillipi\\, Kari\r\n/);
  assert.equal(file.match(/^END:VEVENT/gm)!.length, 1);
  assert.ok(file.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
});
