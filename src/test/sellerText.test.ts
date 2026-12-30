import { Capacitor } from "@capacitor/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { translations, type Lang } from "@/contexts/LanguageContext";
import { sellerText } from "@/lib/storeSubscription";

const KEYS = ["sub.cancelAnytime", "sub.disclosureCancel", "pricing.disclosure"] as const;
const LANGS: Lang[] = ["pt", "en"];

/** As frases que uma pessoa vê neste telemóvel, nas duas línguas. */
const shown = (platform: string) => {
  vi.spyOn(Capacitor, "getPlatform").mockReturnValue(platform);
  return LANGS.flatMap((lang) => KEYS.map((key) => translations[lang][sellerText(key)] ?? `falta: ${lang} ${sellerText(key)}`));
};

describe("quem cobra a subscrição", () => {
  afterEach(() => vi.restoreAllMocks());

  it("no Android só se fala do Google Play", () => {
    for (const text of shown("android")) {
      expect(text).toContain("Google Play");
      expect(text).not.toMatch(/Paddle|App Store|Apple|iPhone|falta:/);
    }
  });

  it("no iPhone só se fala da App Store", () => {
    for (const text of shown("ios")) {
      expect(text).toMatch(/App Store|iPhone/);
      expect(text).not.toMatch(/Paddle|Google|falta:/);
    }
  });

  it("no site continua a ser a Paddle", () => {
    const texts = shown("web");
    expect(texts.join(" ")).toContain("Paddle");
    expect(texts.join(" ")).not.toContain("falta:");
  });
});
