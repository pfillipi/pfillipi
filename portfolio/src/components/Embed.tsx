"use client";

import Image from "next/image";
import { useState } from "react";
import type { Source } from "@/lib/source";

/** Nothing is fetched from the other service until the visitor asks for it. */
export function Embed({
  source,
  title,
  play,
  note,
}: {
  source: Source;
  title: string;
  play: string;
  note: string;
}) {
  const [open, setOpen] = useState(false);
  if (!source.embed) return null;
  return (
    <div className="embed" data-vertical={source.vertical || undefined}>
      {open ? (
        <iframe
          src={source.embed}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button type="button" onClick={() => setOpen(true)}>
          {source.thumbnail && (
            <Image src={source.thumbnail} alt="" fill sizes="(max-width: 800px) 100vw, 800px" />
          )}
          <span>
            {play} {source.name}
            <small>{note}</small>
          </span>
        </button>
      )}
    </div>
  );
}
