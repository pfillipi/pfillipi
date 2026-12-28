import type { Dictionary } from "@/i18n";

type Job = {
  id: keyof Dictionary["experience"]["jobs"];
  role: keyof Dictionary["experience"]["roles"];
  company: string;
  place: string;
  from: string;
  to: string | null;
};

/** From the LinkedIn profile. Months are "YYYY-MM"; null means the job is ongoing. */
export const jobs: Job[] = [
  {
    id: "bank",
    role: "lead",
    company: "Banco do Brasil",
    place: "São Paulo",
    from: "2010-02",
    to: null,
  },
  {
    id: "sigma",
    role: "lead",
    company: "Sigma Software Group",
    place: "Oslo",
    from: "2024-07",
    to: "2025-12",
  },
  {
    id: "sopra",
    role: "lead",
    company: "Sopra Steria",
    place: "Oslo",
    from: "2022-05",
    to: "2023-06",
  },
  {
    id: "geeks",
    role: "full",
    company: "Geeks Soluções",
    place: "Ribeirão Preto",
    from: "2021-04",
    to: "2021-07",
  },
  {
    id: "wsd",
    role: "engineer",
    company: "WSD",
    place: "Foz do Iguaçu",
    from: "2020-11",
    to: "2020-12",
  },
  {
    id: "city",
    role: "consultant",
    company: "Prefeitura de São Paulo",
    place: "São Paulo",
    from: "2006-02",
    to: "2009-03",
  },
];

export const degrees = [
  { id: "fatec", school: "FATEC-SP", years: "2019–2021" },
  { id: "fgv", school: "Fundação Getulio Vargas", years: "2015–2017" },
  { id: "law", school: "UNINOVE", years: "2006–2011" },
] as const;

export const spoken = [
  { code: "en", level: "native" },
  { code: "no", level: "working" },
  { code: "pt", level: "working" },
  { code: "es", level: "working" },
  { code: "ja", level: "working" },
  { code: "zh", level: "limited" },
] as const;
