/**
 * Gera database/seed.sql a partir do seed TypeScript do app (fonte única de verdade).
 * Uso: npm run seed:sql
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { SEED_LOTS } from '../src/data/lots';
import { NEWS } from '../src/data/news';
import {
  SEED_ALERTS,
  SEED_BANNERS,
  SEED_COMMENTS,
  SEED_CONVERSATIONS,
  SEED_INGESTION_RUNS,
  SEED_MESSAGES,
  SEED_PRICE_HISTORY,
  SEED_PROFILES,
} from '../src/data/seed';

const q = (value?: string | null): string =>
  value === null || value === undefined || value === ''
    ? 'null'
    : `'${String(value).replace(/'/g, "''")}'`;

const text = (value?: string | null): string => `'${String(value ?? '').replace(/'/g, "''")}'`;
const n = (value?: number | null): string =>
  value === null || value === undefined || Number.isNaN(value) ? 'null' : String(value);
const b = (value: boolean): string => (value ? 'true' : 'false');
const arr = (values: string[]): string => `array[${values.map(text).join(', ')}]::text[]`;
const ts = (value?: string | null): string => (value ? `'${value}'::timestamptz` : 'null');

const chunks: string[] = [];
chunks.push(`-- ============================================================================
-- Arroboi — seed binacional (gerado por scripts/build-seed-sql.ts)
-- NÃO edite manualmente: rode \`npm run seed:sql\`.
-- Requer database/schema.sql aplicado antes.
-- ============================================================================
begin;
`);

if (SEED_PROFILES.length) {
  chunks.push('-- Perfis');
  chunks.push(
    `insert into public.profiles (id, name, type, country_code, state, city, farm_name, whatsapp, avatar_seed, bio, is_verified, created_at)
values
${SEED_PROFILES.map(
  (p) =>
    `  (${q(p.id)}, ${text(p.name)}, ${q(p.type)}, ${q(p.country_code)}, ${text(p.state)}, ${text(
      p.city,
    )}, ${q(p.farm_name)}, ${q(p.whatsapp)}, ${q(p.avatar_seed)}, ${q(p.bio)}, ${b(
      p.is_verified,
    )}, ${ts(p.created_at)})`,
).join(',\n')}
on conflict (id) do nothing;
`,
  );
}

chunks.push('-- Lotes (BR + PY)');
chunks.push(
  `insert into public.lots (
  id, title, description, category, category_label, breed, sex, quantity, avg_weight_kg,
  age_months, price, price_unit, currency, price_brl_est, country_code, state, city, region,
  lat, lng, farm_name, source_type, origin, auction_house, lot_number, auction_status,
  next_lot_minutes, media_urls, video_url, live_url, genetic_type, registration,
  reproductive_status, dg_note, semen_bull, semen_type, semen_doses, semen_shipping,
  health_notes, is_featured, featured_until,
  is_sponsored, sponsor_tier, views_count, likes_count, comments_count, owner_profile_id,
  owner_name, whatsapp, freight_brl_per_head, is_active, source_hash, raw_source_url,
  created_at, last_seen_at
) values
${SEED_LOTS.map(
  (lot) =>
    `  (${q(lot.id)}, ${text(lot.title)}, ${text(lot.description)}, ${q(lot.category)}, ${text(
      lot.category_label,
    )}, ${text(lot.breed)}, ${q(lot.sex)}, ${n(lot.quantity)}, ${n(lot.avg_weight_kg)}, ${n(
      lot.age_months,
    )}, ${n(lot.price)}, ${q(lot.price_unit)}, ${q(lot.currency)}, ${n(lot.price_brl_est)}, ${q(
      lot.country_code,
    )}, ${text(lot.state)}, ${text(lot.city)}, ${q(lot.region)}, ${n(lot.lat)}, ${n(lot.lng)}, ${q(
      lot.farm_name,
    )}, ${q(lot.source_type)}, ${q(lot.origin)}, ${q(lot.auction_house)}, ${q(lot.lot_number)}, ${q(
      lot.auction_status,
    )}, ${n(lot.next_lot_minutes)}, ${arr(lot.media_urls)}, ${q(lot.video_url)}, ${q(
      lot.live_url,
    )}, ${q(lot.genetic_type)}, ${q(lot.registration)}, ${q(lot.reproductive_status)}, ${q(
      lot.dg_note,
    )}, ${q(lot.semen_bull)}, ${q(lot.semen_type)}, ${n(lot.semen_doses)}, ${b(
      Boolean(lot.semen_shipping),
    )}, ${text(lot.health_notes)}, ${b(lot.is_featured)}, ${ts(lot.featured_until)}, ${b(
      lot.is_sponsored,
    )}, ${q(lot.sponsor_tier)}, ${n(lot.views_count)}, ${n(lot.likes_count)}, ${n(
      lot.comments_count,
    )}, ${q(lot.owner_profile_id)}, ${text(lot.owner_name)}, ${q(lot.whatsapp)}, ${n(
      lot.freight_brl_per_head,
    )}, ${b(lot.is_active)}, ${q(lot.source_hash)}, ${q(lot.raw_source_url)}, ${ts(
      lot.created_at,
    )}, ${ts(lot.last_seen_at)})`,
).join(',\n')}
on conflict (id) do nothing;
`,
);

chunks.push('-- Comentários públicos');
chunks.push(
  `insert into public.lot_comments (id, lot_id, author_id, author_name, author_country, body, reports, is_hidden, created_at)
values
${SEED_COMMENTS.map(
  (c) =>
    `  (${q(c.id)}, ${q(c.lot_id)}, ${q(c.author_id)}, ${text(c.author_name)}, ${q(
      c.author_country,
    )}, ${text(c.body)}, ${n(c.reports)}, ${b(c.is_hidden)}, ${ts(c.created_at)})`,
).join(',\n')}
on conflict (id) do nothing;
`,
);

chunks.push('-- Conversas e mensagens');
chunks.push(
  `insert into public.conversations (id, lot_id, participant_id, participant_name, participant_country, buyer_id, last_message, last_message_at, unread, blocked, reported)
values
${SEED_CONVERSATIONS.map(
  (c) =>
    `  (${q(c.id)}, ${q(c.lot_id)}, ${q(c.participant_id)}, ${text(c.participant_name)}, ${q(
      c.participant_country,
    )}, 'p_me', ${text(c.last_message)}, ${ts(c.last_message_at)}, ${n(c.unread)}, ${b(
      c.blocked,
    )}, ${b(c.reported)})`,
).join(',\n')}
on conflict (id) do nothing;
`,
);

const allMessages = Object.values(SEED_MESSAGES).flat();
chunks.push(
  `insert into public.messages (id, conversation_id, sender_id, sender_name, body, kind, created_at)
values
${allMessages
  .map(
    (m) =>
      `  (${q(m.id)}, ${q(m.conversation_id)}, ${q(m.sender_id)}, ${text(m.sender_name)}, ${text(
        m.body,
      )}, ${q(m.kind)}, ${ts(m.created_at)})`,
  )
  .join(',\n')}
on conflict (id) do nothing;
`,
);

chunks.push('-- Banners / publicidade');
chunks.push(
  `insert into public.ad_banners (id, title, description, cta, href, advertiser, category, country_code, is_active, sponsor_tier, impressions, clicks)
values
${SEED_BANNERS.map(
  (banner) =>
    `  (${q(banner.id)}, ${text(banner.title)}, ${text(banner.description)}, ${text(
      banner.cta,
    )}, ${text(banner.href)}, ${text(banner.advertiser)}, ${q(banner.category)}, ${q(
      banner.country_code,
    )}, ${b(banner.is_active)}, ${q(banner.sponsor_tier)}, ${n(banner.impressions)}, ${n(
      banner.clicks,
    )})`,
).join(',\n')}
on conflict (id) do nothing;
`,
);

chunks.push('-- Série histórica de preços');
chunks.push(
  `insert into public.price_history (id, country_code, state, category, month, avg_price_brl, avg_price_local, currency, sample_size)
values
${SEED_PRICE_HISTORY.map(
  (p) =>
    `  (${q(p.id)}, ${q(p.country_code)}, ${text(p.state)}, ${q(p.category)}, ${q(
      p.month,
    )}, ${n(p.avg_price_brl)}, ${n(p.avg_price_local)}, ${q(p.currency)}, ${n(p.sample_size)})`,
).join(',\n')}
on conflict (id) do nothing;
`,
);

chunks.push('-- Alertas e execuções de ingestão');
chunks.push(
  `insert into public.alerts (id, profile_id, label, query, country_code, state, radius_km, category, max_price, is_active, created_at)
values
${SEED_ALERTS.map(
  (a) =>
    `  (${q(a.id)}, ${q(a.profile_id)}, ${text(a.label)}, ${text(a.query)}, ${q(a.country_code)}, ${q(
      a.state,
    )}, ${n(a.radius_km)}, ${q(a.category)}, ${n(a.max_price)}, ${b(a.is_active)}, ${ts(
      a.created_at,
    )})`,
).join(',\n')}
on conflict (id) do nothing;
`,
);

chunks.push(
  `insert into public.ingestion_runs (id, connector_name, country_code, started_at, finished_at, items_found, items_inserted, items_updated, errors_count, status, notes)
values
${SEED_INGESTION_RUNS.map(
  (r) =>
    `  (${q(r.id)}, ${q(r.connector_name)}, ${q(r.country_code)}, ${ts(r.started_at)}, ${ts(
      r.finished_at,
    )}, ${n(r.items_found)}, ${n(r.items_inserted)}, ${n(r.items_updated)}, ${n(
      r.errors_count,
    )}, ${q(r.status)}, ${q(r.notes)})`,
).join(',\n')}
on conflict (id) do nothing;
`,
);

chunks.push('-- Notícias da pecuária (curadoria com fonte, data e link)');
chunks.push(
  `insert into public.news (id, slug, title, summary, theme, country_code, source_name, source_url, published_at, reading_minutes, body, is_demo)
values
${NEWS.map(
  (item) =>
    `  (${q(item.id)}, ${q(item.slug)}, ${text(item.title)}, ${text(item.summary)}, ${q(
      item.theme,
    )}, ${q(item.country_code)}, ${text(item.source_name)}, ${q(item.source_url)}, ${ts(
      item.published_at,
    )}, ${n(item.reading_minutes)}, ${text((item.body ?? []).join('\n\n'))}, ${b(false)})`,
).join(',\n')}
on conflict (id) do nothing;
`,
);

chunks.push('commit;\n');

const target = path.resolve('database/seed.sql');
writeFileSync(target, chunks.join('\n'), 'utf8');
console.log(
  `database/seed.sql gerado (${SEED_LOTS.length} lotes, ${allMessages.length} mensagens).`,
);
