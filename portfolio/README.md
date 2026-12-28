# Portefølje

Nettstedet til Fillipi Pereira: prosjekter, erfaring, innlegg og møtebestilling på norsk, svensk, dansk, tysk og engelsk.

Bygget med Next.js, TypeScript og PostgreSQL. Skriften er Schibsted Grotesk.

## Kom i gang

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Uten `DATABASE_URL` brukes en innebygd database i `.data/`. Fyll inn `ADMIN_PASSWORD` og `SESSION_SECRET` for å logge inn på `/admin`.

## Administrasjon

`/admin` (på portugisisk) har tre deler:

- **Pedidos:** bekreft eller avslå møter. Personen får e-post på sitt eget språk, med kalenderfil når møtet er bekreftet.
- **Agenda:** åpne tider som besøkende kan be om. Alle klokkeslett er Oslo-tid.
- **Posts:** lim inn en lenke fra YouTube, Instagram, LinkedIn eller GitHub, og skriv på ett eller flere språk.

## Hvor ting ligger

| Innhold                | Fil                         |
| ---------------------- | --------------------------- |
| Tekster på fem språk   | `src/i18n/*.ts`             |
| Jobber og utdanning    | `src/content/experience.ts` |
| Navn, e-post og lenker | `src/content/site.ts`       |
| Farger og utseende     | `src/app/globals.css`       |

## Publisere på Vercel

1. Importer repoet og velg `portfolio` som **Root Directory**.
2. Koble til en Postgres-database, for eksempel Neon. Tabellene lages automatisk.
3. Legg inn variablene fra `.env.example`. `SITE_URL` er den endelige adressen.
4. Lag en konto hos [Resend](https://resend.com) og bekreft domenet for å sende e-post.

## Kvalitet

```bash
npm run check
```

Kjører ESLint, Prettier, TypeScript og testene.
