import type { Locale } from "./config";
import { da } from "./da";
import { de } from "./de";
import { en } from "./en";
import { no, type Dictionary } from "./no";
import { sv } from "./sv";

export const dictionaries: Record<Locale, Dictionary> = { no, sv, da, de, en };
export type { Dictionary };
