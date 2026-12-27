/** Dias em que a pessoa mantém o acesso enquanto a Paddle volta a tentar cobrar. */
export const PAYMENT_GRACE_DAYS = 3;

interface BillingPeriod {
  startsAt?: string | null;
  endsAt?: string | null;
}

/** Traduz o estado da Paddle para o que guardamos. Função pura, testada em src/test. */
export function paddleAccess(
  status: string,
  period: BillingPeriod | null | undefined,
  now: Date = new Date(),
): { status: string; current_period_end: string | null; billing_issue_at: string | null } {
  if (status !== "past_due") {
    return { status, current_period_end: period?.endsAt ?? null, billing_issue_at: null };
  }
  // Falhou a renovação: o período novo começou no dia em que devia ter sido pago.
  const failedAt = period?.startsAt ? new Date(period.startsAt) : now;
  const graceEnd = new Date(failedAt.getTime() + PAYMENT_GRACE_DAYS * 24 * 60 * 60 * 1000);
  return {
    status: graceEnd > now ? "active" : "past_due",
    current_period_end: graceEnd.toISOString(),
    billing_issue_at: failedAt.toISOString(),
  };
}
