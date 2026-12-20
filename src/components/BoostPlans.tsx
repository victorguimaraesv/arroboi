import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BOOST_PLANS, type BoostPlan } from '../data/sponsors';
import { boostLot, trackLead } from '../lib/actions';
import { useToast } from './Toast';
import { CheckIcon, TagIcon } from './Icons';

/**
 * Planos de visibilidade do anúncio. O Destaque Avulso ativa o selo localmente
 * nesta pré-venda; a assinatura apenas registra interesse, sem checkout nem
 * cobrança/escrow dentro do Arroboi.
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
  const toast = useToast();
  const [interested, setInterested] = useState<string | null>(null);

  const handle = (plan: BoostPlan) => {
    trackLead('boost_interest', { lotId: lotId ?? null });
    if (plan.mode === 'local_boost' && lotId) {
      boostLot(lotId, 7);
      toast.show('Destaque ativado por 7 dias. Pré-venda sem cobrança no app.');
      onBoost?.();
      return;
    }
    setInterested(plan.id);
    toast.show('Interesse na assinatura registrado. Nenhuma cobrança foi feita.');
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {BOOST_PLANS.map((plan) => {
        const localWithoutLot = plan.mode === 'local_boost' && !lotId;
        const done = interested === plan.id;
        return (
          <div key={plan.id} className="rounded-xl border border-line bg-surface p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11.5px] font-semibold">{plan.name}</p>
                <p className="mt-0.5 text-[9.5px] text-muted">
                  {plan.priceLabel} • {plan.cadence}
                </p>
              </div>
              <span className="rounded border border-line px-1.5 py-0.5 text-[8px] uppercase tracking-wide text-muted">
                {plan.mode === 'interest' ? 'pré-venda' : 'destaque'}
              </span>
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-muted">{plan.summary}</p>
            {localWithoutLot ? (
              <Link to="/anunciar" className="btn-secondary mt-2 w-full text-[10.5px]">
                <TagIcon size={12} /> Publicar anúncio para destacar
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => handle(plan)}
                disabled={done}
                className={`mt-2 w-full text-[10.5px] ${done ? 'btn-secondary' : 'btn-primary'}`}
              >
                {done ? (
                  <>
                    <CheckIcon size={12} /> Interesse registrado
                  </>
                ) : (
                  <>
                    <TagIcon size={12} /> {plan.cta}
                  </>
                )}
              </button>
            )}
          </div>
        );
      })}
      <p className="px-1 text-[9px] leading-relaxed text-faint">
        Pré-venda de visibilidade. O Arroboi não intermedeia pagamento de lotes, escrow, GTA ou
        SENACSA; a ativação local não gera cobrança.
      </p>
    </div>
  );
}
