import { redirect } from "next/navigation";
import { adminReady, isAdmin } from "@/lib/auth";
import { login } from "../actions";

const errors: Record<string, string> = {
  senha: "Senha incorreta.",
  limite: "Muitas tentativas. Espere 15 minutos.",
};

export default async function Login({ searchParams }: PageProps<"/admin/login">) {
  if (await isAdmin()) redirect("/admin");
  const { e } = await searchParams;
  return (
    <div className="login">
      <h1>Administração</h1>
      {adminReady() ? (
        <form action={login}>
          <label>
            Senha
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              autoFocus
            />
          </label>
          {typeof e === "string" && errors[e] && (
            <p className="error" role="alert">
              {errors[e]}
            </p>
          )}
          <button className="button">Entrar</button>
        </form>
      ) : (
        <p>
          Defina <code>ADMIN_PASSWORD</code> (12 caracteres ou mais) e <code>SESSION_SECRET</code>{" "}
          (32 ou mais) nas variáveis de ambiente e reinicie o site.
        </p>
      )}
    </div>
  );
}
