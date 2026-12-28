"use client";

import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n";
import { detectPitch, nearestString, strings } from "@/lib/pitch";

type Reading = { index: number; cents: number };

/** A plucked string: a short burst of noise that keeps circulating and slowly loses its edge. */
function pluck(ctx: AudioContext, hz: number) {
  const rate = ctx.sampleRate;
  const seconds = 2;
  const buffer = ctx.createBuffer(1, rate * seconds, rate);
  const out = buffer.getChannelData(0);
  const period = Math.round(rate / hz);
  for (let i = 0; i < period; i++) out[i] = Math.random() - 0.5;
  for (let i = period; i < out.length; i++) {
    out[i] = 0.4985 * (out[i - period] + out[Math.max(i - period - 1, 0)]);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  // The delay line is a whole number of samples plus a half, so nudge the speed to be in tune.
  source.playbackRate.value = (hz * (period + 0.5)) / rate;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.7, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + seconds * 0.95);
  source.connect(gain).connect(ctx.destination);
  source.start();
}

export function Tuner({ t }: { t: Dictionary["hardware"]["tuner"] }) {
  const audio = useRef<AudioContext | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const [state, setState] = useState<"off" | "starting" | "on" | "denied">("off");
  const [reading, setReading] = useState<Reading | null>(null);
  const [plucked, setPlucked] = useState<{ index: number; n: number } | null>(null);

  useEffect(
    () => () => {
      stop.current?.();
      audio.current?.close().catch(() => {});
      audio.current = null;
    },
    [],
  );

  function context() {
    audio.current ??= new AudioContext();
    audio.current.resume().catch(() => {});
    return audio.current;
  }

  function play(index: number) {
    pluck(context(), strings[index].hz);
    setPlucked((p) => ({ index, n: (p?.n ?? 0) + 1 }));
  }

  function turnOff() {
    stop.current?.();
    stop.current = null;
    setReading(null);
    setState("off");
  }

  async function listen() {
    const ctx = context();
    setState("starting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch {
      setState("denied");
      return;
    }
    if (audio.current !== ctx) {
      // The visitor left while the browser was asking.
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 4096;
    source.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let quiet = 0;
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      const hz = detectPitch(samples, ctx.sampleRate);
      if (hz) {
        quiet = 0;
        setReading(nearestString(hz));
      } else if (++quiet > 12) setReading(null);
    }, 90);
    stop.current = () => {
      clearInterval(timer);
      source.disconnect();
      stream.getTracks().forEach((track) => track.stop());
    };
    setState("on");
  }

  const cents = reading ? Math.round(reading.cents) : 0;
  const inTune = reading !== null && Math.abs(cents) <= 5;
  const verdict = inTune ? t.inTune : cents < 0 ? t.flat : t.sharp;
  const active = reading?.index ?? (state === "on" ? undefined : plucked?.index);

  return (
    <div className="tuner">
      <div className="fingerboard">
        {strings.map((s, i) => (
          <button
            key={s.name}
            type="button"
            className={`string string-${i}`}
            data-active={active === i || undefined}
            onClick={() => play(i)}
            aria-label={`${t.string} ${s.name}`}
          >
            <span className="wire" key={plucked?.index === i ? plucked.n : 0} />
            <span className="peg">{s.name}</span>
          </button>
        ))}
      </div>
      <div className="readout">
        <h3>{t.title}</h3>
        <p>{t.text}</p>
        <div className="dial" data-tuned={inTune || undefined} aria-hidden="true">
          <span
            className="needle"
            style={{ left: `${50 + Math.max(-50, Math.min(50, cents))}%` }}
            hidden={!reading}
          />
        </div>
        <p className="verdict" role="status">
          {state === "denied"
            ? t.denied
            : reading
              ? `${strings[reading.index].name}: ${verdict}`
              : state === "on"
                ? t.listening
                : plucked
                  ? `${strings[plucked.index].name}, ${Math.round(strings[plucked.index].hz)} Hz`
                  : t.idle}
        </p>
        <button
          type="button"
          className="button"
          disabled={state === "starting"}
          onClick={state === "on" ? turnOff : listen}
        >
          {state === "on" ? t.stop : t.start}
        </button>
      </div>
    </div>
  );
}
