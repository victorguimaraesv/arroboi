// Supabase Edge Function: webhook Mercado Pago.
// Configura a URL em Mercado Pago > Webhooks e define MERCADO_PAGO_ACCESS_TOKEN,
// MERCADO_PAGO_WEBHOOK_SECRET, SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const token = Deno.env.get('MERCADO_PAGO_ACCESS_TOKEN') ?? '';
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!token || !supabaseUrl || !serviceKey) return json({ ok: true, mode: 'sandbox' });

  const body = await req.json().catch(() => ({}));
  const paymentId = body?.data?.id ?? body?.id;
  if (!paymentId) return json({ ok: true, ignored: 'missing_payment_id' });

  const webhookSecret = Deno.env.get('MERCADO_PAGO_WEBHOOK_SECRET') ?? '';
  if (webhookSecret) {
    const signature = req.headers.get('x-signature') ?? '';
    const requestId = req.headers.get('x-request-id') ?? '';
    const parts = Object.fromEntries(
      signature.split(',').map((part) => part.split('=').map((value) => value.trim())),
    );
    if (!parts.ts || !parts.v1) return json({ error: 'invalid_signature' }, 401);
    const manifest = `id:${paymentId};request-id:${requestId};ts:${parts.ts};`;
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(webhookSecret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    );
    const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(manifest));
    const expected = Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
    if (expected !== parts.v1) return json({ error: 'invalid_signature' }, 401);
  }

  const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return json({ ok: false, error: 'payment_lookup_failed' }, 502);
  const payment = await response.json();
  if (payment.status !== 'approved') return json({ ok: true, status: payment.status });

  const chargeId = String(payment.external_reference ?? '');
  if (!chargeId) return json({ ok: true, ignored: 'missing_reference' });

  const supabase = createClient(supabaseUrl, serviceKey);
  const { data: charge } = await supabase
    .from('pix_charges')
    .select('*')
    .eq('id', chargeId)
    .maybeSingle();
  if (!charge) return json({ ok: true, ignored: 'unknown_charge' });
  if (charge.status === 'paid') return json({ ok: true, already_paid: true });

  await supabase
    .from('pix_charges')
    .update({
      status: 'paid',
      paid_at: new Date().toISOString(),
      provider_payment_id: String(payment.id ?? charge.provider_payment_id ?? ''),
    })
    .eq('id', chargeId);

  if (charge.plan_id === 'destaque_lote' && charge.lot_id) {
    const featuredUntil = new Date(Date.now() + 15 * 86400000).toISOString();
    await supabase
      .from('lots')
      .update({ is_featured: true, featured_until: featuredUntil })
      .eq('id', charge.lot_id)
      .eq('owner_profile_id', charge.profile_id);
  }

  await supabase.from('notifications').insert({
    profile_id: charge.profile_id,
    title: 'Pagamento Pix confirmado',
    body: `Plano ${charge.plan_id} ativado. Obrigado pela compra.`,
    kind: 'system',
    lot_id: charge.lot_id ?? null,
  });

  return json({ ok: true, chargeId, status: 'paid' });
});
