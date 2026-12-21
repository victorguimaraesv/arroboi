import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BOOST_PLANS, type PricePlan } from '../data/sponsors';
import { PixCheckoutSheet } from './PixCheckoutSheet';
import { ChevronRightIcon, TagIcon } from './Icons';

const VISIBLE_PLANS = BOOST_PLANS.filter((plan) =>
  ['anuncio_comum', 'destaque_lote', 'comprador_7', 'comprador_15'].includes(plan.id),
);

/**
 * Planos de visibilidade do anúncio. Os planos pagos abrem Pix; no sandbox o
 * usuário simula a aprovação e a ativação local é registrada no sino.
 */
export function BoostPlans({
  lotId,
  onBoost,
  className = '',
}: {
  lotId?: string;
  onBoost?: () => void;
  className?: string;
}) {
  const [checkoutPlan, setCheckoutPlan] = useState<PricePlan | null>(null);
  const plans = lotId ? VISIBLE_PLANS.filter((plan) => plan.mode === 'pix') : VISIBLE_PLANS;

  return (
    <div className={`space-y-2 ${className}`}>
      {plans.map((plan) => (
        <div key={plan.id} className="rounded-xl border border-line bg-surface p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11.5px] font-semibold">{plan.name}</p>
              <p className="mt-0.5 text-[9.5px] text-muted">
                {plan.priceLabel} • {plan.cadence}
              </p>
            </div>
            <span className="rounded border border-line px-1.5 py-0.5 text-[8px] uppercase tracking-wide text-muted">
              {plan.mode === 'free' ? 'grátis' : 'Pix'}
            </span>
          </div>
          <p className="mt-1.5 text-[10px] leading-relaxed text-muted">{plan.summary}</p>
          {plan.mode === 'free' ? (
            <Link to="/anunciar" className="btn-secondary mt-2 w-full text-[10.5px]">
              <TagIcon size={12} /> {plan.cta}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setCheckoutPlan(plan)}
              className="btn-primary mt-2 w-full text-[10.5px]"
            >
              <TagIcon size={12} /> {plan.cta} <ChevronRightIcon size={10} />
            </button>
          )}
        </div>
      ))}
      <p className="px-1 text-[9px] leading-relaxed text-faint">
        Planos pagos via Pix com liberação automática via webhook; sem credenciais Mercado Pago, o
        checkout abre em modo sandbox/simulação, sem cobrança.
      </p>
      <PixCheckoutSheet
        open={Boolean(checkoutPlan)}
        onClose={() => setCheckoutPlan(null)}
        plan={checkoutPlan}
        lotId={lotId}
        onActivated={onBoost}
      />
    </div>
  );
}
