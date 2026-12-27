import { describe, expect, it } from "vitest";
import { decide, findUserId, type RevenueCatEvent } from "../../supabase/functions/_shared/revenuecat";
import { paddleAccess } from "../../supabase/functions/_shared/paddleStatus";
import { waitForActivation } from "@/lib/storeSubscription";

const USER = "11111111-2222-3333-4444-555555555555";
const now = new Date("2027-01-10T12:00:00Z");
const days = (n: number) => now.getTime() + n * 86_400_000;
const iso = (n: number) => new Date(days(n)).toISOString();
const event = (type: string, extra: Partial<RevenueCatEvent> = {}): RevenueCatEvent => ({
  type,
  app_user_id: USER,
  product_id: "premium_monthly_v2",
  store: "APP_STORE",
  event_timestamp_ms: now.getTime(),
  expiration_at_ms: days(30),
  ...extra,
});
const saved = (type: string, extra?: Partial<RevenueCatEvent>, existing: Parameters<typeof decide>[2] = null) => {
  const d = decide(event(type, extra), USER, existing, now);
  if (d.action !== "save") throw new Error(`ignorado: ${d.reason}`);
  return d.row;
};
const paying = { provider: "revenuecat", status: "active", current_period_end: iso(20), last_event_at: iso(-10) };

describe("avisos da App Store (RevenueCat)", () => {
  it("compra e renovação dão acesso até à data de fim", () => {
    for (const type of ["INITIAL_PURCHASE", "RENEWAL", "UNCANCELLATION", "PRODUCT_CHANGE", "SUBSCRIPTION_EXTENDED"]) {
      expect(saved(type)).toMatchObject({ status: "active", current_period_end: iso(30), price_id: "premium_monthly", billing_issue_at: null });
    }
    expect(saved("RENEWAL", { product_id: "premium_yearly_v2" }).price_id).toBe("premium_yearly");
  });

  it("um aviso desconhecido nunca mexe na subscrição", () => {
    for (const type of ["TEST", "SUBSCRIBER_ALIAS", "SUBSCRIPTION_PAUSED", "EXPERIMENT_ENROLLMENT", "INVOICE_ISSUANCE", "ALGO_NOVO"]) {
      expect(decide(event(type), USER, paying, now).action).toBe("ignore");
    }
  });

  it("cancelar mantém o acesso até ao fim do período", () => {
    expect(saved("CANCELLATION", { expiration_at_ms: days(12) }, paying)).toMatchObject({
      status: "active", cancel_at_period_end: true, current_period_end: iso(12),
    });
  });

  it("falha de pagamento: mantém o acesso durante a tolerância da loja", () => {
    expect(saved("BILLING_ISSUE", { expiration_at_ms: days(0) - 1000, grace_period_expiration_at_ms: days(16) }, paying)).toMatchObject({
      status: "active", current_period_end: iso(16), billing_issue_at: now.toISOString(),
    });
    expect(saved("BILLING_ISSUE", { expiration_at_ms: days(2), grace_period_expiration_at_ms: null }, paying)).toMatchObject({
      status: "active", current_period_end: iso(2),
    });
    expect(saved("BILLING_ISSUE", { expiration_at_ms: days(-1), grace_period_expiration_at_ms: null }, paying).status).toBe("past_due");
  });

  it("pagar depois de uma falha limpa o aviso", () => {
    expect(saved("RENEWAL", {}, { ...paying, last_event_at: iso(-1) }).billing_issue_at).toBeNull();
  });

  it("o fim do período fecha o acesso", () => {
    expect(saved("EXPIRATION", { expiration_at_ms: days(0) }, paying).status).toBe("canceled");
  });

  it("avisos atrasados não desfazem um mais recente", () => {
    const renewed = { ...paying, last_event_at: iso(0) };
    expect(decide(event("EXPIRATION", { event_timestamp_ms: days(-1) }), USER, renewed, now).action).toBe("ignore");
  });

  it("o fim de uma compra antiga na loja não tira o acesso a quem paga no site", () => {
    const website = { provider: "paddle", status: "active", current_period_end: iso(20) };
    expect(decide(event("EXPIRATION"), USER, website, now).action).toBe("ignore");
    expect(saved("EXPIRATION", {}, { ...website, current_period_end: iso(-1) }).status).toBe("canceled");
  });

  it("encontra a pessoa mesmo quando o id principal é anónimo", () => {
    expect(findUserId({ type: "RENEWAL", app_user_id: "$RCAnonymousID:abc", aliases: ["$RCAnonymousID:x", USER] })).toBe(USER);
    expect(findUserId({ type: "TEST", app_user_id: "$RCAnonymousID:abc" })).toBeNull();
  });
});

describe("estado da Paddle (site)", () => {
  it("ativa: até ao fim do período", () => {
    expect(paddleAccess("active", { startsAt: iso(-3), endsAt: iso(27) }, now)).toEqual({
      status: "active", current_period_end: iso(27), billing_issue_at: null,
    });
  });

  it("falha na renovação: 3 dias de tolerância, depois fecha", () => {
    expect(paddleAccess("past_due", { startsAt: iso(-1), endsAt: iso(29) }, now)).toEqual({
      status: "active", current_period_end: iso(2), billing_issue_at: iso(-1),
    });
    expect(paddleAccess("past_due", { startsAt: iso(-4), endsAt: iso(26) }, now).status).toBe("past_due");
  });
});

describe("ativação depois da compra", () => {
  it("espera até o servidor confirmar, mesmo com falhas de rede pelo meio", async () => {
    const answers = [null, new Error("rede"), { status: "active", current_period_end: null }];
    const check = async () => {
      const next = answers.shift();
      if (next instanceof Error) throw next;
      return next as never;
    };
    expect(await waitForActivation(check, { attempts: 5, delayMs: 1 })).toBe(true);
    expect(await waitForActivation(async () => null, { attempts: 3, delayMs: 1 })).toBe(false);
  });
});
