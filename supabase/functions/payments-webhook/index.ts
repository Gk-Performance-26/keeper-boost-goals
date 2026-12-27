import { createClient } from 'npm:@supabase/supabase-js@2';
import { verifyWebhookAutoEnv, EventName, type PaddleEnv } from '../_shared/paddle.ts';
import { paddleAccess } from '../_shared/paddleStatus.ts';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  try {
    // SECURITY: Determine the environment by which webhook secret successfully
    // verifies the signature — never trust a caller-supplied query parameter.
    // An attacker who only has the sandbox secret can therefore never have
    // their event accepted as a live event.
    const { event, env } = await verifyWebhookAutoEnv(req);
    console.log('Received event:', event.eventType, 'env:', env);

    switch (event.eventType) {
      case EventName.SubscriptionCreated:
        await handleSubscriptionCreated(event.data, env);
        break;
      case EventName.SubscriptionUpdated:
        await handleSubscriptionUpdated(event.data, env);
        break;
      case EventName.SubscriptionCanceled:
        await handleSubscriptionCanceled(event.data, env);
        break;
      case EventName.TransactionCompleted:
        console.log('Transaction completed:', event.data.id, 'env:', env);
        break;
      case EventName.TransactionPaymentFailed:
        console.log('Payment failed:', event.data.id, 'env:', env);
        break;
      default:
        console.log('Unhandled event:', event.eventType);
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('Webhook error:', e);
    return new Response('Webhook error', { status: 400 });
  }
});

async function handleSubscriptionCreated(data: any, env: PaddleEnv) {
  const { id, customerId, items, status, currentBillingPeriod, customData } = data;

  const userId = customData?.userId;
  if (!userId) {
    console.error('No userId in customData');
    return;
  }

  const item = items[0];
  const priceId = item.price.importMeta?.externalId || item.price.id;

  const { error } = await supabase.from('subscriptions').upsert({
    user_id: userId,
    provider: 'paddle',
    store: null,
    paddle_subscription_id: id,
    paddle_customer_id: customerId,
    price_id: priceId,
    ...paddleAccess(status, currentBillingPeriod),
    cancel_at_period_end: false,
    updated_at: new Date().toISOString(),
  }, {
    onConflict: 'user_id',
  });
  // Um erro aqui devolve 400 e a Paddle volta a enviar: o pagamento não se perde.
  if (error) throw error;
}

async function handleSubscriptionUpdated(data: any, env: PaddleEnv) {
  const { id, customerId, items, status, currentBillingPeriod, scheduledChange } = data;

  const item = items?.[0];
  const priceId = item?.price?.importMeta?.externalId || item?.price?.id;

  const update: Record<string, unknown> = {
    ...paddleAccess(status, currentBillingPeriod),
    cancel_at_period_end: scheduledChange?.action === 'cancel',
    updated_at: new Date().toISOString(),
  };
  if (priceId) update.price_id = priceId;
  if (customerId) update.paddle_customer_id = customerId;

  const { error } = await supabase.from('subscriptions')
    .update(update)
    .eq('paddle_subscription_id', id)
    .eq('provider', 'paddle');
  if (error) throw error;
}

async function handleSubscriptionCanceled(data: any, env: PaddleEnv) {
  const { error } = await supabase.from('subscriptions')
    .update({
      status: 'canceled',
      billing_issue_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('paddle_subscription_id', data.id)
    .eq('provider', 'paddle');
  if (error) throw error;
}
