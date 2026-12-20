import { useEffect } from 'react';
import type { AdBanner } from '../types';
import { trackLead } from '../lib/actions';
import { ChevronRightIcon } from './Icons';

export function AdBannerCard({ banner }: { banner: AdBanner }) {
  useEffect(() => {
    trackLead('banner_impression', { bannerId: banner.id, countryCode: banner.country_code === 'ALL' ? null : banner.country_code });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [banner.id]);

  return (
    <a
      href={banner.href}
      onClick={() => trackLead('banner_click', { bannerId: banner.id })}
      className="block rounded-2xl border border-dashed border-line-strong bg-surface px-3.5 py-3"
      aria-label={`Publicidade: ${banner.title}`}
    >
      <div className="flex items-center gap-1.5">
        <span className="rounded border border-line px-1 py-0.5 text-[8.5px] uppercase tracking-wider text-faint">
          Publicidade
        </span>
        <span className="text-[9px] text-faint">{banner.advertiser}</span>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[12px] font-semibold">{banner.title}</p>
          <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-muted">
            {banner.description}
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-0.5 rounded-full border border-line-strong px-2 py-1 text-[10px] font-medium">
          {banner.cta}
          <ChevronRightIcon size={11} />
        </span>
      </div>
    </a>
  );
}
