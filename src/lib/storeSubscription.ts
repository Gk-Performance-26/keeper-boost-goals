import { Capacitor } from "@capacitor/core";

/** A loja certa: a do telemóvel ou, no site, a que ficou guardada com a compra. */
export function isAppleStore(store?: string | null): boolean {
  const platform = Capacitor.getPlatform();
  return platform === "ios" || (platform !== "android" && store !== "PLAY_STORE");
}

/** Frases que mudam com quem cobra: a App Store, o Google Play ou, no site, a Paddle. */
type SellerText = "sub.cancelAnytime" | "sub.disclosureCancel" | "pricing.disclosure";
const SUFFIX: Record<string, string> = { ios: "Ios", android: "Android" };

/** A chave da frase certa para este telemóvel, ou para o site. */
export const sellerText = (key: SellerText) => key + (SUFFIX[Capacitor.getPlatform()] ?? "");

/** Abre a página da loja onde a pessoa gere (e cancela) as suas subscrições. */
export function openStoreSubscriptions(store?: string | null) {
  const url = isAppleStore(store)
    ? "https://apps.apple.com/account/subscriptions"
    : "https://play.google.com/store/account/subscriptions";
  window.open(url, Capacitor.isNativePlatform() ? "_system" : "_blank");
}

interface StoredSubscription {
  status: string;
  current_period_end: string | null;
}

const isActive = (sub: StoredSubscription | null | undefined) =>
  !!sub &&
  ["active", "trialing"].includes(sub.status) &&
  (!sub.current_period_end || new Date(sub.current_period_end) > new Date());

/**
 * Depois de uma compra, pergunta ao servidor até a subscrição aparecer ativa.
 * Desiste ao fim de `attempts` tentativas (a compra continua válida e abre mais tarde).
 */
export async function waitForActivation(
  check: () => Promise<StoredSubscription | null | undefined>,
  { attempts = 12, delayMs = 2000 } = {},
): Promise<boolean> {
  for (let i = 0; i < attempts; i++) {
    if (isActive(await check().catch(() => null))) return true;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  return false;
}
