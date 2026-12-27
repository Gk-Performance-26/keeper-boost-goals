/**
 * Decide o que cada aviso do RevenueCat (App Store / Google Play) faz à subscrição.
 * Funções puras, sem rede nem base de dados, para poderem ser testadas.
 *
 * Regra principal: um aviso que não conhecemos NUNCA muda a subscrição.
 */

export interface RevenueCatEvent {
  type: string;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[];
  product_id?: string;
  expiration_at_ms?: number | null;
  grace_period_expiration_at_ms?: number | null;
  event_timestamp_ms?: number;
  store?: string;
  original_transaction_id?: string;
  transferred_from?: string[];
  transferred_to?: string[];
}

export interface StoredSubscription {
  provider?: string | null;
  status?: string | null;
  current_period_end?: string | null;
  last_event_at?: string | null;
}

export type Decision =
  | { action: "ignore"; reason: string }
  | { action: "save"; row: Record<string, unknown> };

/** Dão (ou mantêm) acesso até à data de fim que o aviso traz. */
const ACTIVE_TYPES = new Set([
  "INITIAL_PURCHASE",
  "RENEWAL",
  "PRODUCT_CHANGE",
  "UNCANCELLATION",
  "SUBSCRIPTION_EXTENDED",
  "TEMPORARY_ENTITLEMENT_GRANT",
  "REFUND_REVERSED",
]);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUserId = (id: unknown): id is string => typeof id === "string" && UUID.test(id);

/** O id da pessoa na nossa base de dados (os ids anónimos do RevenueCat não servem). */
export function findUserId(event: RevenueCatEvent): string | null {
  return [event.app_user_id, event.original_app_user_id, ...(event.aliases ?? [])].find(isUserId) ?? null;
}

export function mapPriceId(productId: string | undefined): string | null {
  if (!productId) return null;
  if (productId.includes("yearly") || productId.includes("annual")) return "premium_yearly";
  if (productId.includes("monthly")) return "premium_monthly";
  return productId;
}

export function isActiveNow(sub: StoredSubscription | null | undefined, now: Date): boolean {
  if (!sub || !["active", "trialing"].includes(sub.status ?? "")) return false;
  return !sub.current_period_end || new Date(sub.current_period_end) > now;
}

export function decide(
  event: RevenueCatEvent,
  userId: string,
  existing: StoredSubscription | null,
  now: Date = new Date(),
): Decision {
  const { type } = event;
  const activates = ACTIVE_TYPES.has(type);
  if (!activates && !["CANCELLATION", "BILLING_ISSUE", "EXPIRATION"].includes(type)) {
    return { action: "ignore", reason: `aviso sem efeito: ${type}` };
  }

  const eventAt = event.event_timestamp_ms ? new Date(event.event_timestamp_ms) : now;

  // Avisos atrasados não podem desfazer um mais recente.
  if (existing?.provider === "revenuecat" && existing.last_event_at && eventAt < new Date(existing.last_event_at)) {
    return { action: "ignore", reason: "aviso mais antigo do que o último" };
  }
  // O fim de uma compra antiga na loja não tira o acesso a quem agora paga no site.
  if (!activates && existing?.provider === "paddle" && isActiveNow(existing, now)) {
    return { action: "ignore", reason: "a pessoa tem uma subscrição ativa no site" };
  }

  let endMs = event.expiration_at_ms ?? null;
  let status = "active";
  let billingIssueAt: string | null = null;

  if (type === "EXPIRATION") {
    status = "canceled";
  } else if (type === "BILLING_ISSUE") {
    // A loja ainda vai tentar cobrar: o acesso fica até ao fim do período ou da tolerância.
    endMs = Math.max(event.expiration_at_ms ?? 0, event.grace_period_expiration_at_ms ?? 0) || null;
    status = endMs !== null && endMs > now.getTime() ? "active" : "past_due";
    billingIssueAt = eventAt.toISOString();
  }

  return {
    action: "save",
    row: {
      user_id: userId,
      provider: "revenuecat",
      rc_app_user_id: userId,
      store: event.store ?? null,
      product_identifier: event.product_id ?? null,
      original_transaction_id: event.original_transaction_id ?? null,
      price_id: mapPriceId(event.product_id),
      status,
      current_period_end: endMs ? new Date(endMs).toISOString() : null,
      cancel_at_period_end: type === "CANCELLATION",
      billing_issue_at: billingIssueAt,
      last_event_at: eventAt.toISOString(),
      updated_at: now.toISOString(),
    },
  };
}
