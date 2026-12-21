import { useEffect, useState } from 'react';
import type { PricePlan } from '../data/sponsors';
import { createPixCharge, getPixChargeStatus, type PixCharge } from '../lib/pix';
import { addNotification, boostLot, trackLead } from '../lib/actions';
import { useToast } from './Toast';
import { Sheet } from './Sheet';
import { CheckIcon, TagIcon } from './Icons';

export function PixCheckoutSheet({
  open,
  onClose,
  plan,
  lotId,
  onActivated,
}: {
  open: boolean;
  onClose: () => void;
  plan: PricePlan | null;
  lotId?: string;
  onActivated?: () => void;
}) {
  const toast = useToast();
  const [charge, setCharge] = useState<PixCharge | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCharge(null);
    setError(null);
    setConfirmed(false);
  }, [open, plan?.id]);

  const activate = (current: PixCharge) => {
    if (!plan) return;
    if (plan.kind === 'lot' && lotId) {
      boostLot(lotId, plan.durationDays ?? 15);
    }
    addNotification(
      'Pagamento Pix confirmado',
      `${plan.name} ativado${lotId ? ' para o seu anúncio' : ''}. ${current.mode === 'sandbox' ? 'Simulação sem cobrança.' : 'Obrigado pela compra.'}`,
      'system',
      lotId,
    );
    trackLead('boost_interest', { lotId: lotId ?? null });
    setConfirmed(true);
    toast.show('Pagamento confirmado. Ativação liberada.');
    onActivated?.();
  };

  const generate = async () => {
    if (!plan) return;
    setLoading(true);
    setError(null);
    try {
      const next = await createPixCharge({ planId: plan.id, lotId });
      setCharge(next);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível gerar o Pix.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!charge || charge.mode !== 'production' || charge.status === 'paid') return;
    const timer = window.setInterval(() => {
      void getPixChargeStatus(charge.id).then((status) => {
        if (status === 'paid') activate({ ...charge, status: 'paid' });
      });
    }, 4000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [charge?.id, charge?.mode, charge?.status]);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Pagamento Pix"
      subtitle={plan ? `${plan.name} • ${plan.priceLabel}` : 'Escolha um plano'}
      tall
    >
      {!plan ? (
        <p className="text-[11px] text-muted">Escolha um plano na tabela comercial.</p>
      ) : confirmed ? (
        <div className="rounded-xl border border-line p-4 text-center">
          <CheckIcon size={20} className="mx-auto" />
          <p className="mt-2 text-[13px] font-semibold">Pagamento confirmado</p>
          <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
            {plan.name} liberado.{' '}
            {lotId
              ? `O anúncio foi destacado por ${plan.durationDays ?? 15} dias.`
              : 'A ativação foi registrada no seu perfil e no sino.'}
          </p>
          <button type="button" onClick={onClose} className="btn-secondary mt-3 w-full text-[11px]">
            Fechar
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl border border-line p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[12px] font-semibold">{plan.name}</p>
                <p className="mt-0.5 text-[10px] text-muted">{plan.cadence}</p>
              </div>
              <span className="text-[18px] font-bold">{plan.priceLabel}</span>
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-muted">{plan.summary}</p>
          </div>

          {!charge ? (
            <>
              <button
                type="button"
                onClick={() => void generate()}
                disabled={loading}
                className="btn-primary w-full text-[11.5px] disabled:opacity-60"
              >
                <TagIcon size={13} /> {loading ? 'Gerando Pix…' : 'Gerar Pix'}
              </button>
              <p className="text-[9px] leading-relaxed text-faint">
                O valor é definido no servidor. O Arroboi não usa escrow nem intermedeia o pagamento
                do lote; esta compra é apenas de visibilidade/publicação.
              </p>
            </>
          ) : (
            <>
              {charge.mode === 'sandbox' ? (
                <div className="rounded-xl border border-amber-500/60 bg-amber-500/10 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                    Modo sandbox / simulação
                  </p>
                  <p className="mt-1 text-[10px] leading-relaxed text-muted">{charge.message}</p>
                </div>
              ) : null}

              {charge.qrCodeBase64 ? (
                <img
                  src={`data:image/png;base64,${charge.qrCodeBase64}`}
                  alt="QR Code Pix"
                  className="mx-auto h-44 w-44 rounded-xl bg-white p-2"
                />
              ) : (
                <div className="mx-auto flex h-36 w-44 items-center justify-center rounded-xl border border-dashed border-line-strong px-3 text-center text-[9px] leading-relaxed text-muted">
                  {charge.mode === 'sandbox'
                    ? 'QR Code simulado no sandbox. Nenhuma cobrança será feita.'
                    : 'QR Code gerado no checkout Mercado Pago.'}
                </div>
              )}

              {charge.qrCode ? (
                <div className="rounded-xl border border-line p-2">
                  <p className="label mb-1">Pix copia e cola</p>
                  <p className="break-all font-mono text-[9px] leading-relaxed text-muted">
                    {charge.qrCode}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(charge.qrCode ?? '');
                      toast.show('Código Pix copiado.');
                    }}
                    className="btn-secondary mt-1.5 w-full text-[10px]"
                  >
                    Copiar código
                  </button>
                </div>
              ) : null}

              {charge.ticketUrl ? (
                <a
                  href={charge.ticketUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary w-full text-[10.5px]"
                >
                  Abrir checkout Mercado Pago
                </a>
              ) : null}

              {charge.mode === 'sandbox' ? (
                <button
                  type="button"
                  onClick={() => activate(charge)}
                  className="btn-primary w-full text-[11px]"
                >
                  Simular pagamento aprovado
                </button>
              ) : (
                <p className="text-center text-[9.5px] text-muted">
                  Aguardando confirmação do Mercado Pago… O anúncio será liberado automaticamente.
                </p>
              )}
            </>
          )}

          {error ? (
            <p className="rounded-xl border border-line-strong p-2 text-[10px] text-ink">{error}</p>
          ) : null}
        </div>
      )}
    </Sheet>
  );
}

