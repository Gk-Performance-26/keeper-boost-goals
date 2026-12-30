import { Capacitor } from "@capacitor/core";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TermsContent } from "@/components/TermsContent";
import { RefundPolicyContent } from "@/components/RefundPolicyContent";
import type { Lang } from "@/contexts/LanguageContext";

let lang: Lang = "pt";
vi.mock("@/contexts/LanguageContext", async (original) => ({
  ...(await original<typeof import("@/contexts/LanguageContext")>()),
  useLanguage: () => ({ lang, t: (key: string) => key }),
}));

const show = (language: Lang, native: boolean, page = <TermsContent />) => {
  lang = language;
  vi.spyOn(Capacitor, "isNativePlatform").mockReturnValue(native);
  const { container } = render(page);
  return {
    text: container.textContent ?? "",
    links: [...container.querySelectorAll("a")].map((a) => a.getAttribute("href") ?? ""),
  };
};

describe.each(["pt", "en"] as Lang[])("termos e reembolsos (%s)", (language) => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("dizem quem cobra em cada sítio", () => {
    const { text } = show(language, true);
    expect(text).toMatch(/Apple/);
    expect(text).toMatch(/Google Play/);
    expect(text).toMatch(/Paddle\.com/);
    // O erro antigo: a Paddle a cobrar tudo.
    expect(text).not.toMatch(/Merchant of Record for all our orders|para todas as nossas encomendas/);
  });

  it("não dizem que o período grátis passa a pago", () => {
    const { text } = show(language, true);
    expect(text).toMatch(language === "pt" ? /não se transforma numa subscrição paga/ : /does not turn into a paid subscription/);
    expect(text).not.toMatch(/automatically convert|convertem-se automaticamente/);
  });

  it("nas apps não há ligações para a Paddle, no site há", () => {
    expect(show(language, true).links.filter((url) => url.includes("paddle"))).toEqual([]);
    cleanup();
    expect(show(language, false).links.filter((url) => url.includes("paddle"))).toHaveLength(3);
    cleanup();
    expect(show(language, true, <RefundPolicyContent />).links.filter((url) => url.includes("paddle"))).toEqual([]);
  });

  it("a política de reembolso separa o site das lojas", () => {
    const { text, links } = show(language, false, <RefundPolicyContent />);
    expect(text).toMatch(language === "pt" ? /encomendas feitas no site/ : /orders placed on our website/);
    expect(links).toContain("https://reportaproblem.apple.com");
    expect(links).toContain("https://play.google.com");
  });
});
