import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { translations } from "@/contexts/LanguageContext";
import { visibleBadges } from "@/lib/badges";
import { webPrice } from "@/lib/pricing";
import { cleanName, isValidName } from "@/lib/profileName";
import { trainingTip } from "@/lib/tips";
import { training } from "./fixtures";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? files(join(dir, f.name)) : /\.tsx?$/.test(f.name) && !/test|types\.ts|LanguageContext/.test(join(dir, f.name)) ? [join(dir, f.name)] : [],
  );
const sources = files("src").map((path) => ({ path, code: readFileSync(path, "utf8") }));

describe("textos", () => {
  it("todas as frases existem nas duas línguas", () => {
    expect(Object.keys(translations.en).sort()).toEqual(Object.keys(translations.pt).sort());
  });

  it("as duas línguas usam as mesmas variáveis", () => {
    const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    Object.keys(translations.pt).forEach((key) => expect([key, vars(translations.en[key])]).toEqual([key, vars(translations.pt[key])]));
  });

  it("todas as chaves usadas no código existem", () => {
    const missing = sources.flatMap(({ path, code }) =>
      [...code.matchAll(/\bt\("([\w.]+)"/g)].filter(([, key]) => !(key in translations.pt)).map(([, key]) => `${path}: ${key}`),
    );
    expect(missing).toEqual([]);
  });

  it("não há frases em português fixas nas páginas", () => {
    const legal = /PrivacyPolicyContent|TermsContent|RefundPolicyContent/;
    const found = sources
      .filter(({ path }) => path.endsWith(".tsx") && !legal.test(path))
      .flatMap(({ path, code }) =>
        code
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .replace(/(^|\s)\/\/.*$/gm, "")
          .split("\n")
          .filter((line) => /[ãõçáéíóúâêô]/i.test(line) && !/placeholder="Iker/.test(line))
          .map((line) => `${path}: ${line.trim()}`),
      );
    expect(found).toEqual([]);
  });

  it("os preços do site são iguais em todo o lado", () => {
    expect(webPrice("monthly", "pt")).toBe("9,99€");
    expect(webPrice("yearly", "en")).toBe("€95.99");
    const loose = Object.values(translations).flatMap((d) => Object.entries(d)).filter(([, v]) => /€\d|\d€/.test(v));
    expect(loose.map(([k]) => k).filter((k) => k !== "sub.perMonthEquivalent")).toEqual([]);
  });
});

describe("nome público", () => {
  it("aceita nomes e recusa emails e nomes curtos", () => {
    expect(isValidName("Muralha 1")).toBe(true);
    expect(isValidName(" a ")).toBe(false);
    expect(isValidName("joao@gmail.com")).toBe(false);
    expect(cleanName("  João   Silva ")).toBe("João Silva");
    expect(cleanName("x".repeat(60))).toHaveLength(40);
  });
});

describe("medalhas e dicas", () => {
  const badges = [
    { id: "1", requirement_type: "sessions_count" },
    { id: "2", requirement_type: "category_highballs" },
    { id: "3", requirement_type: "category_reflexes" },
  ];
  it("só mostra medalhas possíveis, com as ganhas primeiro", () => {
    const catalog = [training({ category_slug: "reflexes" })];
    expect(visibleBadges(badges, new Set(["3"]), catalog).map((b) => b.id)).toEqual(["3", "1"]);
  });

  it("só sugere outro treino da categoria se existir", () => {
    const t = (key: string) => key;
    const now = training({ category_slug: "diving", level: "intermediate" });
    const harder = training({ category_slug: "diving", level: "pro" });
    expect(trainingTip(now, 2, [now], t)).toBe("tip.low");
    expect(trainingTip(now, 2, [now, harder], t)).toBe("tip.lowMore");
    expect(trainingTip(now, 9, [now], t)).toBe("tip.high");
    expect(trainingTip(now, 9, [now, harder], t)).toBe("tip.highMore");
    expect(trainingTip(now, 9, [now, { ...harder, locked: true }], t)).toBe("tip.high");
    expect(trainingTip(now, null, [now], t)).toBe("tip.ok");
  });
});
