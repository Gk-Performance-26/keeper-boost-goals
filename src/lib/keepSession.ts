/**
 * Mantém a sessão de quem já tinha entrado quando o endereço da base de dados muda.
 * O supabase-js guarda a sessão com o nome do servidor (sb-<servidor>-auth-token), e o
 * Lovable trocou <projeto>.supabase.co por um endereço lovable.cloud: sem isto, toda a
 * gente teria de voltar a iniciar sessão. Tem de ser o primeiro import do main.tsx.
 */
export const sessionKeyFor = (url: string) => `sb-${new URL(url).hostname.split(".")[0]}-auth-token`;

export function keepSession(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
  projectId: string,
  url: string,
) {
  const oldKey = `sb-${projectId}-auth-token`;
  const newKey = sessionKeyFor(url);
  if (oldKey === newKey) return;
  const old = storage.getItem(oldKey);
  if (!old) return;
  if (!storage.getItem(newKey)) storage.setItem(newKey, old);
  storage.removeItem(oldKey);
}

try {
  keepSession(localStorage, import.meta.env.VITE_SUPABASE_PROJECT_ID, import.meta.env.VITE_SUPABASE_URL);
} catch {
  // Sem acesso ao armazenamento do browser: a pessoa só tem de voltar a entrar.
}
