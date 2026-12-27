import { createClient } from 'npm:@supabase/supabase-js@2';
import { decide, findUserId, isActiveNow, isUserId, type RevenueCatEvent } from '../_shared/revenuecat.ts';

/**
 * RevenueCat webhook → updates the `subscriptions` table for native iOS/Android purchases.
 *
 * RevenueCat authenticates via the `Authorization` header configured in their
 * dashboard. We compare it against REVENUECAT_WEBHOOK_AUTH_HEADER.
 *
 * Configure in RevenueCat: Project → Integrations → Webhooks
 *   URL:  https://gmxdpofqobkussndolze.supabase.co/functions/v1/revenuecat-webhook
 *   Auth: <whatever you put in REVENUECAT_WEBHOOK_AUTH_HEADER>
 *
 * What each event does lives in ../_shared/revenuecat.ts (tested in src/test/revenuecat.test.ts).
 */

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const expected = Deno.env.get('REVENUECAT_WEBHOOK_AUTH_HEADER');
  const provided = req.headers.get('authorization') ?? '';
  if (!expected || provided !== expected) {
    console.warn('[RC webhook] auth mismatch');
    return new Response('Unauthorized', { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const event = body?.event as RevenueCatEvent | undefined;
  if (!event?.type) return new Response('No event', { status: 400 });

  try {
    if (event.type === 'TRANSFER') return json(await handleTransfer(event));

    const userId = findUserId(event);
    if (!userId) {
      console.warn('[RC webhook] no known user id', event.type);
      return json({ received: true, ignored: 'no user id' });
    }

    const { data: existing, error: readError } = await supabase
      .from('subscriptions')
      .select('provider, status, current_period_end, last_event_at')
      .eq('user_id', userId)
      .maybeSingle();
    if (readError) throw readError;

    const decision = decide(event, userId, existing);
    console.log('[RC webhook]', event.type, 'user:', userId, '→', decision.action === 'ignore' ? decision.reason : decision.row.status);
    if (decision.action === 'ignore') return json({ received: true, ignored: decision.reason });

    const { error } = await supabase.from('subscriptions').upsert(decision.row, { onConflict: 'user_id' });
    if (error) throw error;
    return json({ received: true });
  } catch (error) {
    // 500 → RevenueCat volta a tentar mais tarde, e o aviso não se perde
    console.error('[RC webhook] DB error', error);
    return new Response('DB error', { status: 500 });
  }
});

/** A pessoa restaurou a compra noutra conta: a subscrição passa para a conta nova. */
async function handleTransfer(event: RevenueCatEvent) {
  const from = (event.transferred_from ?? []).filter(isUserId);
  const to = (event.transferred_to ?? []).find(isUserId);
  if (!to || from.length === 0) return { received: true, ignored: 'transfer without known users' };

  const { data: rows, error } = await supabase
    .from('subscriptions')
    .select('*')
    .in('user_id', from)
    .eq('provider', 'revenuecat');
  if (error) throw error;

  const now = new Date();
  const source = (rows ?? []).find((row) => isActiveNow(row, now));
  if (!source) {
    console.warn('[RC webhook] TRANSFER sem subscrição ativa guardada na conta de origem');
    return { received: true, ignored: 'nothing to transfer' };
  }

  const eventAt = event.event_timestamp_ms ? new Date(event.event_timestamp_ms).toISOString() : now.toISOString();
  const { error: saveError } = await supabase.from('subscriptions').upsert(
    {
      user_id: to,
      provider: 'revenuecat',
      rc_app_user_id: to,
      store: source.store,
      product_identifier: source.product_identifier,
      original_transaction_id: source.original_transaction_id,
      price_id: source.price_id,
      status: source.status,
      current_period_end: source.current_period_end,
      cancel_at_period_end: source.cancel_at_period_end,
      billing_issue_at: source.billing_issue_at,
      last_event_at: eventAt,
      updated_at: now.toISOString(),
    },
    { onConflict: 'user_id' },
  );
  if (saveError) throw saveError;

  const { error: closeError } = await supabase
    .from('subscriptions')
    .update({ status: 'canceled', current_period_end: now.toISOString(), last_event_at: eventAt, updated_at: now.toISOString() })
    .eq('user_id', source.user_id);
  if (closeError) throw closeError;
  return { received: true };
}
