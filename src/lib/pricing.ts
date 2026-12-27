import type { Lang } from "@/contexts/LanguageContext";

/** Preços do site (Paddle). Na app do telemóvel o preço vem sempre da loja. */
const WEB_PRICES = { monthly: 9.99, yearly: 95.99 } as const;

export type PlanKey = keyof typeof WEB_PRICES;

export function webPrice(plan: PlanKey, lang: Lang): string {
  const value = WEB_PRICES[plan].toFixed(2);
  return lang === "pt" ? `${value.replace(".", ",")}€` : `€${value}`;
}

export const webPrices = (lang: Lang) => ({ monthly: webPrice("monthly", lang), yearly: webPrice("yearly", lang) });
