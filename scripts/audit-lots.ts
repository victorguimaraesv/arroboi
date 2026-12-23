/**
 * Auditoria determinística dos lotes do catálogo local em duas referências:
 *  - AGORA (quando o seed foi carregado);
 *  - FIM DE 21/12/2026 (23:59:59 em America/Campo_Grande).
 * Prova que leilões encerrados/vencidos e vendas expiradas ficam fora do feed e
 * que nenhum telefone gera wa.me inválido.
 *
 * Uso: npx tsx scripts/audit-lots.ts
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { SEED_LOTS } from '../src/data/lots';
import { SEED_PRICE_HISTORY } from '../src/data/seed';
import { isClosed, isExpired, isFeaturedActive, isLotVisible } from '../src/lib/lotStatus';
import { normalizeWhatsApp } from '../src/lib/commercial';
import { diverseLotCovers, lotCover, lotFallbackPhoto } from '../src/lib/media';
import {
  buildCategorySeries,
  priceLockLabel,
  priceUnitOf,
  summarizeSeries,
} from '../src/lib/prices';

const REF_LABEL = '2026-12-21T23:59:59-04:00';
const REF = Date.parse(REF_LABEL);

function report(title: string, now: number) {
  console.log(`\n=== ${title} → ${new Date(now).toISOString()} ===`);
  let visible = 0;
  let hidden = 0;
  for (const lot of SEED_LOTS) {
    const ok = isLotVisible(lot, now);
    ok ? visible++ : hidden++;
    if (ok) continue;
    const why = isClosed(lot) ? 'closed' : isExpired(lot, now) ? 'expired' : 'inactive';
    console.log(
      `HIDDEN  ${lot.id.padEnd(30)} ${lot.source_type.padEnd(12)} ${why.padEnd(8)} ` +
        `event=${lot.event_at ?? '-'} expires=${lot.expires_at ?? '-'}`,
    );
  }
  console.log(`Lotes: ${SEED_LOTS.length} • visíveis: ${visible} • ocultos: ${hidden}`);
  const divergent = SEED_LOTS.filter(
    (lot) => isLotVisible(lot, now) !== (Boolean(lot.is_active) && !isExpired(lot, now)),
  );
  console.log(`Coerência isLotVisible ↔ isExpired/is_active: ${divergent.length === 0 ? 'OK' : 'DIVERGIU'}`);
}

report('AGORA', Date.now());
report(`FIM DE 21/12/2026 (${REF_LABEL})`, REF);

const phones = SEED_LOTS.map((lot) => ({ id: lot.id, raw: lot.whatsapp, normalized: normalizeWhatsApp(lot.whatsapp) }));
const brokenPhones = phones.filter((item) => item.raw && !item.normalized);
const placeholderPhones = phones.filter((item) => /9{4,}|0{4,}/.test((item.raw ?? '').replace(/\D/g, '')));
const sponsored = SEED_LOTS.filter((lot) => lot.is_sponsored || lot.sponsor_tier);

console.log(`\nTelefones preenchidos: ${phones.filter((p) => p.raw).length} (válidos ${phones.filter((p) => p.normalized).length}, quebrados ${brokenPhones.length})`);
for (const item of brokenPhones) console.log(`  BROKEN ${item.id} → ${item.raw}`);
console.log(`Placeholders (9999/0000): ${placeholderPhones.length}`);
console.log(`Destaques ativos agora: ${SEED_LOTS.filter((lot) => isFeaturedActive(lot)).length}`);
console.log(`Patrocinados/tier: ${sponsored.length}`);

// ---------------------------------------------------------------- mídia
const covers = diverseLotCovers(SEED_LOTS);
const coverUrls = SEED_LOTS.map((lot) => covers[lot.id] ?? lotCover(lot));
const uniqueCovers = new Set(coverUrls).size;
const adjacentRepeats = coverUrls.filter(
  (url, index) => index > 0 && url === coverUrls[index - 1],
).length;
const missingMedia = [...new Set(coverUrls)].filter(
  (url) => !existsSync(path.join('public', url.replace(/^\//, ''))),
);
const fallbackSeed = SEED_LOTS[0];
const fallbackRepeat = lotFallbackPhoto(fallbackSeed) === lotFallbackPhoto({ ...fallbackSeed });

console.log('\n=== Mídia (diversidade no feed) ===');
console.log(
  `${SEED_LOTS.length} lotes • ${uniqueCovers} capas únicas • repetições adjacentes: ${adjacentRepeats} • arquivos ausentes: ${missingMedia.length}`,
);
for (const url of missingMedia) console.log(`  MISSING ${url}`);
console.log(`Fallback determinístico (id+categoria+raça+faixa): ${fallbackRepeat ? 'OK' : 'DIVERGIU'}`);

// ---------------------------------------------------------------- preços
const priceSeries = new Set(
  SEED_PRICE_HISTORY.map((point) => `${point.country_code}:${point.state}:${point.category}:${point.currency}`),
);
const priceMonths = [...new Set(SEED_PRICE_HISTORY.map((point) => point.month))].sort();
const boiSeries = buildCategorySeries(SEED_PRICE_HISTORY, 'boi_gordo', 'BR');
const boiSummary = boiSeries ? summarizeSeries(boiSeries, '12m') : null;
const boiLock =
  boiSeries && boiSummary
    ? priceLockLabel(boiSummary.currency, priceUnitOf(boiSeries.category))
    : '—';

console.log('\n=== Preços (trava unidade × moeda) ===');
console.log(
  `${priceSeries.size} séries • ${priceMonths.length} meses (${priceMonths[0]}–${priceMonths[priceMonths.length - 1]})`,
);
console.log(
  boiSummary
    ? `boi_gordo BR: ${boiSummary.months} meses • ${boiLock} • média ${boiSummary.averageBrl} • faixa ${boiSummary.minBrl}–${boiSummary.maxBrl} • n=${boiSummary.sample}`
    : 'boi_gordo BR: sem série',
);

// ---------------------------------------------------------------- catálogo × seed.sql
const seedSqlPath = 'database/seed.sql';
const seedSql = existsSync(seedSqlPath) ? readFileSync(seedSqlPath, 'utf8') : '';
const seedSqlLots = (seedSql.match(/^  \('lot_/gm) ?? []).length;
console.log('\n=== Catálogo (preview/staging × produção) ===');
console.log(
  `SEED_LOTS=${SEED_LOTS.length} • database/seed.sql lotes=${seedSqlLots} • Supabase lots: populada só por seed.sql (demo) ou ingestão com URL real + APROVADO_WRITE`,
);
