type Translate = (key: string, vars?: Record<string, string | number>) => string;

/** Usa a tradução da app; se a chave não existir, mostra o texto que veio da base de dados. */
export function labelOr(t: Translate, key: string, fallback: string | null | undefined): string {
  const value = t(key);
  return value === key ? fallback ?? "" : value;
}

export const categoryLabel = (t: Translate, slug?: string | null, fallback?: string | null) =>
  slug ? labelOr(t, `cat.${slug}`, fallback ?? slug) : fallback ?? "";

export const ageLabel = (t: Translate, age?: string | null) => (age ? labelOr(t, `age.${age}`, age) : "—");
