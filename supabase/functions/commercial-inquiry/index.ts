// Supabase Edge Function: recebe interesse comercial e envia e-mail via Resend.
// Configure RESEND_API_KEY, COMMERCIAL_EMAIL_TO e COMMERCIAL_EMAIL_FROM.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const body = await req.json().catch(() => ({}));
  const key = Deno.env.get('RESEND_API_KEY') ?? '';
  const to = Deno.env.get('COMMERCIAL_EMAIL_TO') ?? 'arroboi.brasil@gmail.com';
  const from = Deno.env.get('COMMERCIAL_EMAIL_FROM') ?? 'Arroboi <comercial@arroboi.app>';
  if (!key) {
    return json({
      delivered: false,
      mode: 'sandbox',
      message: 'Configure RESEND_API_KEY para envio automático. O mailto do app continua ativo.',
    });
  }

  const text = [
    `Assunto: ${body.intent ?? 'destaque'}`,
    `Nome/Fazenda: ${body.name ?? ''}`,
    `Anúncio: ${body.lotTitle ?? body.lotId ?? ''}`,
    `Segmento: ${body.segment ?? ''}`,
    `Observação: ${body.message ?? ''}`,
    `Origem: app Arroboi (publicação gratuita)`,
  ].join('\n');

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `Destaque / Patrocínio - Arroboi — ${body.name ?? 'novo contato'}`,
      text,
    }),
  });
  if (!response.ok) return json({ delivered: false, error: 'email_provider_error' }, 502);
  return json({ delivered: true, mode: 'production' });
});
