import { InfoIcon } from './Icons';

const FULL_TEXT =
  'A negociação, a documentação sanitária e fiscal (GTA, exames e laudos no Brasil; guias e SENACSA no Paraguai), o pagamento e a logística são fechados diretamente entre as partes ou com a leiloeira oficial. O Arroboi não intermedeia pagamentos e não atua como banco, escrow ou casa de leilão própria.';

export function LegalNotice({
  variant = 'detail',
  country,
}: {
  variant?: 'feed' | 'detail' | 'footer';
  country?: 'BR' | 'PY';
}) {
  if (variant === 'feed') {
    return (
      <div className="mt-3 rounded-xl border border-line bg-surface px-3 py-2">
        <div className="flex gap-2">
          <InfoIcon size={13} className="mt-0.5 shrink-0 text-muted" />
          <p className="text-[10px] leading-relaxed text-muted">
            Negociação, GTA/laudos no BR e guias/SENACSA no PY, pagamento e frete são tratados
            direto entre as partes ou com a leiloeira oficial. O Arroboi não intermedeia pagamentos.
          </p>
        </div>
      </div>
    );
  }

  if (variant === 'footer') {
    return (
      <p className="text-[10px] leading-relaxed text-faint">
        Arroboi — marketplace independente {country === 'PY' ? 'Brasil/Paraguai' : 'Brasil/Paraguai'}.
        {' '}
        {FULL_TEXT}
      </p>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-surface-2 px-3 py-2.5">
      <p className="text-[10.5px] leading-relaxed text-muted">{FULL_TEXT}</p>
    </div>
  );
}
