import { beforeEach, describe, expect, it } from "vitest";
import { keepSession, sessionKeyFor } from "@/lib/keepSession";

const OLD = "sb-projeto-auth-token";
const URL_NEW = "https://c--123-prod.lovable.cloud";
const NEW = "sb-c--123-prod-auth-token";

describe("keepSession", () => {
  beforeEach(() => localStorage.clear());

  it("usa o mesmo nome que o supabase-js", () => {
    expect(sessionKeyFor(URL_NEW)).toBe(NEW);
    expect(sessionKeyFor("https://projeto.supabase.co")).toBe(OLD);
  });

  it("passa a sessão antiga para o nome novo", () => {
    localStorage.setItem(OLD, "sessao");
    keepSession(localStorage, "projeto", URL_NEW);
    expect(localStorage.getItem(NEW)).toBe("sessao");
    expect(localStorage.getItem(OLD)).toBeNull();
  });

  it("não troca uma sessão mais recente por uma antiga", () => {
    localStorage.setItem(OLD, "antiga");
    localStorage.setItem(NEW, "recente");
    keepSession(localStorage, "projeto", URL_NEW);
    expect(localStorage.getItem(NEW)).toBe("recente");
    expect(localStorage.getItem(OLD)).toBeNull();
  });

  it("não mexe em nada se o endereço não mudou", () => {
    localStorage.setItem(OLD, "sessao");
    keepSession(localStorage, "projeto", "https://projeto.supabase.co");
    expect(localStorage.getItem(OLD)).toBe("sessao");
  });
});
