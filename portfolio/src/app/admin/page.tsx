import Link from "next/link";
import { connection } from "next/server";
import { ConfirmButton } from "@/components/ConfirmButton";
import { site } from "@/content/site";
import { localeName, localeTag, locales } from "@/i18n/config";
import { requireAdmin } from "@/lib/auth";
import type { Post, Request, Slot } from "@/lib/data";
import { query } from "@/lib/db";
import { pick } from "@/lib/format";
import { mailReady } from "@/lib/mail";
import { sourceOf } from "@/lib/source";
import {
  addSlots,
  answer,
  deletePost,
  deleteRequest,
  deleteSlot,
  logout,
  savePost,
} from "./actions";

const messages: Record<string, string> = {
  ok: "Salvo.",
  enviado: "Salvo, e a pessoa recebeu um e-mail.",
  sememail: "Salvo, mas o e-mail não foi enviado. Escreva você mesmo para a pessoa.",
  mudou: "Esse pedido já tinha sido respondido.",
  horario: "Confira a data, os horários e a duração.",
  nenhum: "Nenhum horário novo: eles já existem ou estão no passado.",
  titulo: "O post precisa de uma data e de um título em pelo menos um idioma.",
  link: "O link precisa começar com https://",
};
const kinds = { meeting: "Reunião", date: "Data sugerida", info: "Informações" };
const statuses = { new: "novo", confirmed: "confirmado", declined: "recusado", done: "respondido" };

const when = (d: Date) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: site.timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
const isoDay = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: site.timeZone });

export default async function Admin({ searchParams }: PageProps<"/admin">) {
  await connection();
  await requireAdmin();
  const { m, post: postId } = await searchParams;
  const [requests, slots, posts] = await Promise.all([
    query<Request>(
      "select * from requests order by (status = 'new') desc, created_at desc limit 200",
    ),
    query<Slot & { taken: boolean }>(
      `select s.*, exists (select 1 from requests r
         where r.slot_id = s.id and r.status in ('new', 'confirmed')) as taken
       from slots s where starts_at > now() order by starts_at`,
    ),
    query<Post>("select * from posts order by published_at desc"),
  ]);
  const editing = posts.find((p) => p.id === postId);
  const today = isoDay(new Date());

  return (
    <>
      <header>
        <h1>Administração</h1>
        <nav>
          <a href="#agenda">Agenda</a>
          <a href="#posts">Posts</a>
          <Link href="/" prefetch={false}>
            Ver o site
          </Link>
          <form action={logout}>
            <button className="plain">Sair</button>
          </form>
        </nav>
      </header>
      {typeof m === "string" && messages[m] && (
        <p className="notice" role="status">
          {messages[m]}
        </p>
      )}
      {!mailReady() && (
        <p className="notice">
          O envio de e-mails está desligado. Os pedidos aparecem aqui, mas ninguém é avisado. Defina{" "}
          <code>RESEND_API_KEY</code> e <code>MAIL_FROM</code> para ligar.
        </p>
      )}

      <section>
        <h2>Pedidos</h2>
        {!requests.length && <p>Nenhum pedido ainda.</p>}
        {requests.map((r) => (
          <article key={r.id} className="request" data-new={r.status === "new" || undefined}>
            <h3>
              {r.name}
              {r.company && `, ${r.company}`}
            </h3>
            <p>
              <strong>{kinds[r.kind]}</strong>
              {r.starts_at && `: ${when(r.starts_at)} (Oslo), ${r.minutes} min`}. Status:{" "}
              {statuses[r.status]}. Idioma: {localeName[r.lang]}. Recebido {when(r.created_at)}.
            </p>
            {r.message && <p className="message">{r.message}</p>}
            <p>
              <a href={`mailto:${r.email}`}>{r.email}</a>
            </p>
            <div className="row">
              {r.kind !== "info" && (r.status === "new" || r.status === "confirmed") && (
                <form action={answer} className="answer">
                  <input type="hidden" name="id" value={r.id} />
                  <label>
                    Mensagem no e-mail (opcional, por exemplo o link da chamada)
                    <textarea name="note" id={`note-${r.id}`} rows={2} maxLength={2000} />
                  </label>
                  <div className="row">
                    {r.status === "new" && (
                      <button className="button" name="status" value="confirmed">
                        Confirmar
                      </button>
                    )}
                    <button className="plain" name="status" value="declined">
                      {r.status === "new" ? "Recusar" : "Cancelar a reunião"}
                    </button>
                  </div>
                </form>
              )}
              {r.kind === "info" && r.status === "new" && (
                <form action={answer}>
                  <input type="hidden" name="id" value={r.id} />
                  <button className="button" name="status" value="done">
                    Marcar como respondido
                  </button>
                </form>
              )}
              <form action={deleteRequest}>
                <input type="hidden" name="id" value={r.id} />
                <ConfirmButton question={`Apagar o pedido de ${r.name}? Não dá para desfazer.`}>
                  Apagar
                </ConfirmButton>
              </form>
            </div>
          </article>
        ))}
      </section>

      <section id="agenda">
        <h2>Agenda</h2>
        <p>
          Abra um período e ele é dividido em horários que as pessoas podem pedir. Tudo no horário
          de Oslo.
        </p>
        <form action={addSlots} className="row fields">
          <label>
            Dia
            <input id="slot-date" type="date" name="date" min={today} required />
          </label>
          <label>
            Das
            <input id="slot-from" type="time" name="from" defaultValue="09:00" required />
          </label>
          <label>
            Até
            <input id="slot-to" type="time" name="to" defaultValue="11:00" required />
          </label>
          <label>
            Duração
            <select id="slot-minutes" name="minutes" defaultValue="30">
              {[15, 30, 45, 60, 90].map((n) => (
                <option key={n} value={n}>
                  {n} min
                </option>
              ))}
            </select>
          </label>
          <label>
            Repetir
            <select id="slot-weeks" name="weeks" defaultValue="1">
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i ? `por ${i + 1} semanas` : "só esse dia"}
                </option>
              ))}
            </select>
          </label>
          <button className="button">Abrir horários</button>
        </form>
        <ul className="slot-list">
          {slots.map((s) => (
            <li key={s.id}>
              <span>
                {when(s.starts_at)}, {s.minutes} min
              </span>
              {s.taken ? (
                <span>pedido</span>
              ) : (
                <form action={deleteSlot}>
                  <input type="hidden" name="id" value={s.id} />
                  <button className="plain" aria-label={`Remover ${when(s.starts_at)}`}>
                    Remover
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        {!slots.length && <p>Nenhum horário aberto. Os visitantes só podem sugerir uma data.</p>}
      </section>

      <section id="posts">
        <h2>{editing ? "Editar post" : "Novo post"}</h2>
        <form action={savePost} key={editing?.id ?? "new"} className="post-form">
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <div className="row fields">
            <label className="wide">
              Link do YouTube, Instagram, LinkedIn ou GitHub (opcional)
              <input
                id="post-url"
                type="url"
                name="url"
                placeholder="https://"
                defaultValue={editing?.url}
              />
            </label>
            <label>
              Data
              <input
                id="post-date"
                type="date"
                name="date"
                defaultValue={editing ? isoDay(editing.published_at) : today}
                required
              />
            </label>
          </div>
          <p>
            Escreva em um idioma ou em todos. Onde faltar tradução, o site mostra o texto em inglês
            ou norueguês. Uma data futura agenda o post.
          </p>
          {locales.map((l, i) => (
            <details key={l} open={editing ? Boolean(editing.title[l]) : i === 0}>
              <summary>{localeName[l]}</summary>
              <label>
                Título
                <input
                  id={`title-${l}`}
                  name={`title-${l}`}
                  lang={localeTag[l]}
                  maxLength={200}
                  defaultValue={editing?.title[l]}
                />
              </label>
              <label>
                Texto
                <textarea
                  id={`body-${l}`}
                  name={`body-${l}`}
                  lang={localeTag[l]}
                  rows={6}
                  maxLength={20000}
                  defaultValue={editing?.body[l]}
                />
              </label>
            </details>
          ))}
          <div className="row">
            <button className="button">{editing ? "Salvar" : "Publicar"}</button>
            {editing && <Link href="/admin#posts">Cancelar</Link>}
          </div>
        </form>
        <ul className="slot-list">
          {posts.map((p) => (
            <li key={p.id}>
              <span>
                <a href={`/no/posts/${p.slug}`}>{pick(p.title, "no").text}</a>
                <br />
                {sourceOf(p.url)?.name ?? "Texto"}, {isoDay(p.published_at)}
              </span>
              <Link href={`/admin?post=${p.id}#posts`}>Editar</Link>
              <form action={deletePost}>
                <input type="hidden" name="id" value={p.id} />
                <ConfirmButton question="Apagar este post? Não dá para desfazer.">
                  Apagar
                </ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
