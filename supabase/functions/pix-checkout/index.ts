// Supabase Edge Function: cria cobrança Pix no Mercado Pago.
// Requer MERCADO_PAGO_ACCESS_TOKEN, SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.
// Sem token, responde em sandbox explícito para o app não fingir produção.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const PLAN_AMOUNTS: Record<string, number> = {
  destaque_lote: 59,
  comprador_7: 39,
  comprador_15: 69,
  kit_diario: 149,
  kit_semanal: 490,
  kit_mensal: 1290,
  kit_anual: 11900,
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const token = Deno.env.get('MERCADO_PAGO_ACCESS_TOKEN') ?? '';
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

  if (!token || !supabaseUrl || !serviceKey) {
    return json({
      mode: 'sandbox',
      status: 'pending',
      message:
        'Sandbox: configure MERCADO_PAGO_ACCESS_TOKEN, SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY para cobrar Pix real.',
    });
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return json({ error: 'unauthorized' }, 401);

  const body = await req.json().catch(() => ({}));
  const planId = String(body.planId ?? '');
  const amount = PLAN_AMOUNTS[planId];
  if (!amount) return json({ error: 'invalid_plan' }, 400);

  const chargeId = crypto.randomUUID();
  const email = String(body.email ?? '').trim() || `anon-${userData.user.id}@arroboi.app`;
  const description = `Arroboi — ${planId}`;

  const paymentResponse = await fetch('https://api.mercadopago.com/v1/payments', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': chargeId,
    },
    body: JSON.stringify({
      transaction_amount: amount,
      description,
      payment_method_id: 'pix',
      external_reference: chargeId,
      payer: { email },
      metadata: { plan_id: planId, lot_id: body.lotId ?? null, profile_id: userData.user.id },
    }),
  });

  const payment = await paymentResponse.json().catch(() => ({}));
  if (!paymentResponse.ok) {
    return json({ error: 'mercadopago_error', detail: payment }, 502);
  }

  const pix = payment?.point_of_interaction?.transaction_data ?? {};
  const supabase = createClient(supabaseUrl, serviceKey);
  const { error: insertError } = await supabase.from('pix_charges').insert({
    id: chargeId,
    profile_id: userData.user.id,
    plan_id: planId,
    lot_id: body.lotId ?? null,
    amount_brl: amount,
    status: 'pending',
    mode: 'production',
    provider: 'mercadopago',
    provider_payment_id: String(payment.id ?? ''),
    qr_code: pix.qr_code ?? null,
    qr_code_base64: pix.qr_code_base64 ?? null,
    ticket_url: pix.ticket_url ?? null,
    metadata: { plan_id: planId, lot_id: body.lotId ?? null },
  });
  if (insertError) return json({ error: 'db_error', detail: insertError.message }, 500);

  return json({
    id: chargeId,
    planId,
    amountBrl: amount,
    status: 'pending',
    mode: 'production',
    qrCode: pix.qr_code ?? null,
    qrCodeBase64: pix.qr_code_base64 ?? null,
    ticketUrl: pix.ticket_url ?? null,
  });
});
