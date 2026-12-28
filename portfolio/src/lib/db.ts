import "server-only";

type Query = <T>(text: string, params?: unknown[]) => Promise<T[]>;

const schema = `
create table if not exists slots (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null unique,
  minutes int not null
);
create table if not exists requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('meeting', 'date', 'info')),
  slot_id uuid references slots(id) on delete set null,
  starts_at timestamptz,
  minutes int,
  name text not null,
  email text not null,
  company text not null default '',
  message text not null default '',
  lang text not null,
  status text not null default 'new' check (status in ('new', 'confirmed', 'declined', 'done')),
  created_at timestamptz not null default now()
);
create unique index if not exists one_active_request_per_slot
  on requests (slot_id) where status in ('new', 'confirmed');
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  url text not null default '',
  title jsonb not null,
  body jsonb not null,
  published_at timestamptz not null default now()
);
create table if not exists hits (key text not null, at timestamptz not null default now());
create index if not exists hits_key_at on hits (key, at);
`;

async function connect(): Promise<Query> {
  if (process.env.DATABASE_URL) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
    pool.on("error", (e) => console.error("Postgres:", e.message));
    // The lock keeps two cold starts from creating the tables at the same time.
    const client = await pool.connect();
    try {
      await client.query("begin");
      await client.query("select pg_advisory_xact_lock(727274)");
      await client.query(schema);
      await client.query("commit");
      client.release();
    } catch (e) {
      client.release(true);
      await pool.end();
      throw e;
    }
    return async <T>(text: string, params?: unknown[]) =>
      (await pool.query(text, params)).rows as T[];
  }
  if (process.env.NODE_ENV === "production" && !process.env.LOCAL_DB) {
    throw new Error("DATABASE_URL is not set");
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const lite = await PGlite.create(".data");
  await lite.exec(schema);
  return async <T>(text: string, params?: unknown[]) => (await lite.query<T>(text, params)).rows;
}

const store = globalThis as typeof globalThis & { __db?: Promise<Query> };

export const query: Query = async (text, params) => {
  store.__db ??= connect().catch((e) => {
    store.__db = undefined;
    throw e;
  });
  return (await store.__db)(text, params);
};

export const isUniqueViolation = (e: unknown) =>
  typeof e === "object" && e !== null && "code" in e && e.code === "23505";
