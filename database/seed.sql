-- ============================================================================
-- Arroboi — seed binacional (gerado por scripts/build-seed-sql.ts)
-- NÃO edite manualmente: rode `npm run seed:sql`.
-- Requer database/schema.sql aplicado antes.
-- ============================================================================
begin;

-- Perfis
insert into public.profiles (id, name, type, country_code, state, city, farm_name, whatsapp, avatar_seed, bio, is_verified, created_at)
values
  ('p_me', 'Você', 'produtor', 'BR', 'MS', 'Campo Grande', 'Fazenda Demo', '5567999990000', 'me', 'Perfil de produtor no Arroboi. Edite seus dados em Mais → Meu perfil.', false, '2026-08-22T22:49:23.482Z'::timestamptz),
  ('p_fazenda_boa_vista', 'Fazenda Boa Vista', 'produtor', 'BR', 'MS', 'Terenos', 'Fazenda Boa Vista', '5567999910001', 'boa-vista', 'Cria e recria de Nelore em Terenos/MS. Leilões mensais.', true, '2025-11-15T22:49:23.482Z'::timestamptz),
  ('p_estancia_san_jose', 'Estancia San José', 'produtor', 'PY', 'Amambay', 'Pedro Juan Caballero', 'Estancia San José', '595981991002', 'san-jose', 'Confinamento e terminação em Pedro Juan Caballero, Paraguai.', true, '2026-02-03T22:49:23.482Z'::timestamptz),
  ('p_programa_leiloes', 'Programa Leilões', 'leiloeira', 'BR', 'MS', 'Campo Grande', null, '5567999920002', 'programa', 'Leiloeira oficial com transmissão ao vivo para MS, MT e GO.', true, '2025-04-29T22:49:23.482Z'::timestamptz),
  ('p_del_este', 'Consignataria del Este', 'leiloeira', 'PY', 'Alto Paraná', 'Ciudad del Este', null, '595981993003', 'del-este', 'Consignatária oficial no Alto Paraná. Remates e venda direta.', true, '2025-07-28T22:49:23.482Z'::timestamptz)
on conflict (id) do nothing;

-- Lotes (BR + PY)
insert into public.lots (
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
  ('lot_br_1402', '120 Bezerros Nelore Machos • Desmama', 'Lote de bezerros Nelore desmama, uniformes, criados a pasto em Terenos/MS. Pesagem oficial na entrada do leilão. Frete estimado para Campo Grande incluso na calculadora da IA.', 'desmama', 'Bezerros (6,5 a 8 @)', 'Nelore', 'macho', 120, 198, 9, 2450, 'cabeca', 'BRL', 2450, 'BR', 'MS', 'Terenos', 'Entorno de Campo Grande', -20.4422, -54.8606, 'Fazenda Boa Vista', 'leilao', 'programa_leiloes', 'Programa Leilões', '1402', 'live', 12, array['/media/nelore-bezerros-01.webp', '/media/nelore-lote-01.webp', '/media/nelore-bezerros-02.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'GTA emitida, exames de brucelose e tuberculose negativos. Vacinação contra aftosa em dia.', true, '2026-12-27T22:49:23.478Z'::timestamptz, false, null, 1842, 184, 3, 'p_fazenda_boa_vista', 'Fazenda Boa Vista', '5567999990000', 18, true, 'programa_leiloes:lot_br_1402', 'https://arroboi.example/ingest/lot_br_1402', '2026-12-20T22:19:23.478Z'::timestamptz, '2026-12-20T22:49:23.479Z'::timestamptz),
  ('lot_py_san_jose', '80 Novillos Nelore • Confinamento', '80 novillos Nelore terminados em confinamento na Estancia San José, Pedro Juan Caballero. Peso médio de 430 kg, prontos para embarque. Documentação SENACSA em ordem. Aceita negociação direta e vídeo atualizado.', 'novilho', 'Novilhas / Novillos', 'Nelore', 'macho', 80, 430, 24, 520, 'cabeca', 'USD', 2834, 'PY', 'Amambay', 'Pedro Juan Caballero', 'Fronteira PY/MS', -22.5472, -55.7333, 'Estancia San José', 'venda_direta', 'consignataria_py', null, null, null, null, array['/media/nelore-touro-02.webp', '/media/confinamento-01.webp', '/media/nelore-lote-01.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'Guias e SENACSA em ordem, vacinação contra aftosa em dia. Documentação sanitária conferida pela consignatária.', false, null, false, null, 967, 96, 2, 'p_estancia_san_jose', 'Estancia San José', '595981999000', 42, true, 'consignataria_py:lot_py_san_jose', 'https://arroboi.example/ingest/lot_py_san_jose', '2026-12-20T17:49:23.479Z'::timestamptz, '2026-12-20T22:49:23.479Z'::timestamptz),
  ('lot_br_ribas', '65 Bezerras Nelore • Desmama', 'Bezerras Nelore desmama, muito boa genética materna, lote fechado. Leilão virtual com transmissão oficial da leiloeira.', 'desmama', 'Bezerros (6,5 a 8 @)', 'Nelore', 'femea', 65, 186, 8, 2180, 'cabeca', 'BRL', 2180, 'BR', 'MS', 'Ribas do Rio Pardo', 'Vale do Paraná', -20.4447, -53.7639, 'Fazenda Santa Clara', 'leilao', 'leiloeira_ms', 'Leiloeira Vale do Paraná', '087', 'upcoming', null, array['/media/nelore-bezerros-01.webp', '/media/nelore-lote-01.webp', '/media/nelore-bezerros-02.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'GTA emitida, exames de brucelose e tuberculose negativos. Vacinação contra aftosa em dia.', false, null, false, null, 421, 38, 3, 'p_fazenda_santa_clara', 'Fazenda Santa Clara', '5567999990000', null, true, 'leiloeira_ms:lot_br_ribas', 'https://arroboi.example/ingest/lot_br_ribas', '2026-12-20T13:49:23.479Z'::timestamptz, '2026-12-20T22:49:23.479Z'::timestamptz),
  ('lot_br_touros_po', '40 Touros Nelore PO • Provados', 'Touros Nelore PO provados, com DEPs acima da média para crescimento e precocidade. Avaliação andrológica disponível.', 'touro_po', 'Touros PO', 'Nelore', 'macho', 40, 720, 30, 12900, 'cabeca', 'BRL', 12900, 'BR', 'MS', 'Dourados', 'Sul de MS', -22.2211, -54.8056, 'Cabaña Nelore Sul', 'leilao', 'programa_leiloes', 'Programa Leilões', '2121', 'live', 47, array['/media/nelore-touro-01.webp', '/media/nelore-touro-02.webp', '/media/nelore-lote-01.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'GTA emitida, exames de brucelose e tuberculose negativos. Vacinação contra aftosa em dia.', true, '2026-12-25T22:49:23.479Z'::timestamptz, false, null, 2310, 267, 21, 'p_cabana_sul', 'Cabaña Nelore Sul', '5567999990000', null, true, 'programa_leiloes:lot_br_touros_po', 'https://arroboi.example/ingest/lot_br_touros_po', '2026-12-20T21:49:23.479Z'::timestamptz, '2026-12-20T22:49:23.479Z'::timestamptz),
  ('lot_br_boi_gordo', '200 Boi Gordo Nelore • Pronto para abate', 'Boi gordo Nelore pronto para abate, 200 cabeças, peso médio de 545 kg. Preço por arroba com pagamento à vista. Frete FOB fazenda.', 'boi_gordo', 'Boi Gordo', 'Nelore', 'macho', 200, 545, 36, 338, 'arroba', 'BRL', 338, 'BR', 'GO', 'Rio Verde', 'Sudoeste Goiano', -17.7923, -50.9192, 'Fazenda Rio Claro', 'venda_direta', 'portal_br', null, null, null, null, array['/media/nelore-lote-01.webp', '/media/nelore-vacas-02.webp', '/media/nelore-pasto-01.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'GTA emitida, exames de brucelose e tuberculose negativos. Vacinação contra aftosa em dia.', false, null, false, null, 512, 44, 6, 'p_rio_claro', 'Fazenda Rio Claro', '5567999990000', null, true, 'portal_br:lot_br_boi_gordo', 'https://arroboi.example/ingest/lot_br_boi_gordo', '2026-12-20T08:49:23.479Z'::timestamptz, '2026-12-20T22:49:23.479Z'::timestamptz),
  ('lot_br_novilhas_aquidauana', '90 Novilhas Nelore • Prontas p/ reprodução', 'Novilhas Nelore de 20 meses, prontas para reprodução. Criadas no Pantanal, excelente rusticidade e adaptação.', 'novilha', 'Novilhas / Novillos', 'Nelore', 'femea', 90, 320, 20, 3900, 'cabeca', 'BRL', 3900, 'BR', 'MS', 'Aquidauana', 'Pantanal', -20.4711, -55.7872, 'Fazenda Pantaneira', 'venda_direta', 'portal_br', null, null, null, null, array['/media/nelore-vacas-03.webp', '/media/nelore-lote-01.webp', '/media/nelore-vacas-02.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'GTA emitida, exames de brucelose e tuberculose negativos. Vacinação contra aftosa em dia.', false, null, false, null, 388, 31, 4, 'p_pantaneira', 'Fazenda Pantaneira', '5567999990000', null, true, 'portal_br:lot_br_novilhas_aquidauana', 'https://arroboi.example/ingest/lot_br_novilhas_aquidauana', '2026-12-20T02:49:23.479Z'::timestamptz, '2026-12-20T22:49:23.479Z'::timestamptz),
  ('lot_py_concepcion', '150 Garrotes Brangus • Confinamento', 'Garrotes Brangus de confinamento em Concepción, peso médio de 480 kg. Lote fechado com guias e SENACSA prontos para embarque.', 'confinamento', 'Confinamento', 'Brangus', 'macho', 150, 480, 26, 690, 'cabeca', 'USD', 3761, 'PY', 'Concepción', 'Concepción', 'Norte do Paraguai', -23.4097, -57.4344, 'Ganadera Concepción', 'venda_direta', 'consignataria_py', null, null, null, null, array['/media/confinamento-02.webp', '/media/novilhas-angus-01.webp', '/media/touro-cruzamento-01.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'Guias e SENACSA em ordem, vacinação contra aftosa em dia. Documentação sanitária conferida pela consignatária.', false, null, true, 'prata', 702, 58, 5, 'p_ganadera_concepcion', 'Ganadera Concepción', '595981999000', null, true, 'consignataria_py:lot_py_concepcion', 'https://arroboi.example/ingest/lot_py_concepcion', '2026-12-19T20:49:23.480Z'::timestamptz, '2026-12-20T22:49:23.480Z'::timestamptz),
  ('lot_py_boqueron', '35 Vacas de Invernada • Cruzadas', 'Vacas de invernada cruzadas no Chaco Central, boas condições corporais. Ideal para recria em pastagem.', 'vaca_invernada', 'Vacas de Invernada', 'Cruzado', 'femea', 35, 380, 40, 430, 'cabeca', 'USD', 2344, 'PY', 'Boquerón', 'Loma Plata', 'Chaco Central', -22.3833, -59.8333, 'Estancia Chaco Central', 'venda_direta', 'consignataria_py', null, null, null, null, array['/media/vacas-cruzadas-01.webp', '/media/pasto-01.webp', '/media/novilhas-angus-02.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'Guias e SENACSA em ordem, vacinação contra aftosa em dia. Documentação sanitária conferida pela consignatária.', false, null, false, null, 214, 17, 2, 'p_chaco_central', 'Estancia Chaco Central', '595981999000', null, true, 'consignataria_py:lot_py_boqueron', 'https://arroboi.example/ingest/lot_py_boqueron', '2026-12-19T16:49:23.480Z'::timestamptz, '2026-12-20T22:49:23.480Z'::timestamptz),
  ('lot_br_caceres', '500 Bezerros Nelore • Lote grande', 'Lote de 500 bezerros Nelore desmama, lote grande para engorda. Leilão oficial com transmissão ao vivo.', 'bezerro', 'Bezerros (6,5 a 8 @)', 'Nelore', 'misto', 500, 192, 8, 2300, 'cabeca', 'BRL', 2300, 'BR', 'MT', 'Cáceres', 'Pantanal Norte', -16.0764, -57.6819, 'Agropecuária Pantanal Norte', 'leilao', 'leiloeira_mt', 'Leilões Pantanal Norte', '330', 'upcoming', null, array['/media/nelore-lote-01.webp', '/media/nelore-vacas-03.webp', '/media/nelore-bezerros-01.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'GTA emitida, exames de brucelose e tuberculose negativos. Vacinação contra aftosa em dia.', true, '2026-12-30T22:49:23.480Z'::timestamptz, false, null, 1204, 112, 9, 'p_pantanal_norte', 'Agropecuária Pantanal Norte', '5567999990000', null, true, 'leiloeira_mt:lot_br_caceres', 'https://arroboi.example/ingest/lot_br_caceres', '2026-12-20T11:49:23.480Z'::timestamptz, '2026-12-20T22:49:23.480Z'::timestamptz),
  ('lot_py_asuncion', '12 Touros Brahman PO', 'Touros Brahman PO registrados, com avaliação genética e sanidade comprovada. Remate transmitido pela consignatária oficial.', 'touro_po', 'Touros PO', 'Brahman', 'macho', 12, 850, 32, 4800, 'cabeca', 'USD', 26160, 'PY', 'Central', 'Asunción', 'Grande Asunción', -25.2637, -57.5759, 'Cabaña Brahman Paraguay', 'leilao', 'consignataria_py', 'Consignataria del Este', '07', 'live', 25, array['/media/touros-brahman-01.webp', '/media/touros-brahman-02.webp', '/media/vacas-brahman-01.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'Guias e SENACSA em ordem, vacinação contra aftosa em dia. Documentação sanitária conferida pela consignatária.', false, null, false, null, 640, 49, 7, 'p_brahman_py', 'Cabaña Brahman Paraguay', '595981999000', null, true, 'consignataria_py:lot_py_asuncion', 'https://arroboi.example/ingest/lot_py_asuncion', '2026-12-20T19:49:23.480Z'::timestamptz, '2026-12-20T22:49:23.480Z'::timestamptz),
  ('lot_br_maringa', '60 Novilhos Braford • Terminação', 'Novilhos Braford em terminação, 470 kg médios. Lote uniforme, pronto para abate em 45 dias.', 'confinamento', 'Confinamento', 'Braford', 'macho', 60, 470, 28, 6100, 'cabeca', 'BRL', 6100, 'BR', 'PR', 'Maringá', 'Norte do Paraná', -23.4205, -51.9331, 'Fazenda Braford Norte', 'venda_direta', 'portal_br', null, null, null, null, array['/media/novilhas-angus-01.webp', '/media/confinamento-01.webp', '/media/confinamento-03.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'GTA emitida, exames de brucelose e tuberculose negativos. Vacinação contra aftosa em dia.', false, null, false, null, 302, 22, 3, 'p_braford_norte', 'Fazenda Braford Norte', '5567999990000', null, true, 'portal_br:lot_br_maringa', 'https://arroboi.example/ingest/lot_br_maringa', '2026-12-19T10:49:23.480Z'::timestamptz, '2026-12-20T22:49:23.480Z'::timestamptz),
  ('lot_br_campo_grande', '25 Bezerros Nelore • Pequeno lote', 'Pequeno lote de 25 bezerros Nelore, ideal para quem está começando. Venda direta com o produtor, retirada em Campo Grande.', 'pequeno_lote', 'Pequenos Lotes', 'Nelore', 'misto', 25, 205, 7, 2600, 'cabeca', 'BRL', 2600, 'BR', 'MS', 'Campo Grande', 'Capital', -20.4697, -54.6201, 'Sítio Boa Esperança', 'venda_direta', 'anuncio_direto', null, null, null, null, array['/media/bezerros-01.webp', '/media/bezerros-02.webp', '/media/bezerros-angus-01.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'GTA emitida, exames de brucelose e tuberculose negativos. Vacinação contra aftosa em dia.', false, null, false, null, 156, 12, 2, 'p_boa_esperanca', 'Sítio Boa Esperança', '5567999990000', null, true, 'anuncio_direto:lot_br_campo_grande', 'https://arroboi.example/ingest/lot_br_campo_grande', '2026-12-20T15:49:23.480Z'::timestamptz, '2026-12-20T22:49:23.480Z'::timestamptz),
  ('lot_py_presidente_hayes', '180 Novilhas Nelore • Confinamento', 'Novilhas Nelore em confinamento no Chaco paraguaio. Preço em guaranis, negociação direta com a estância.', 'novilha', 'Novilhas / Novillos', 'Nelore', 'femea', 180, 380, 26, 4200000, 'cabeca', 'PYG', 3108, 'PY', 'Presidente Hayes', 'Pozo Colorado', 'Chaco Paraguayo', -23.4919, -58.7928, 'Estancia Hayes', 'venda_direta', 'consignataria_py', null, null, null, null, array['/media/nelore-vacas-03.webp', '/media/confinamento-02.webp', '/media/nelore-lote-01.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'Guias e SENACSA em ordem, vacinação contra aftosa em dia. Documentação sanitária conferida pela consignatária.', false, null, false, null, 289, 26, 3, 'p_estancia_hayes', 'Estancia Hayes', '595981999000', null, true, 'consignataria_py:lot_py_presidente_hayes', 'https://arroboi.example/ingest/lot_py_presidente_hayes', '2026-12-19T06:49:23.480Z'::timestamptz, '2026-12-20T22:49:23.480Z'::timestamptz),
  ('lot_br_tres_lagoas', '70 Bezerros Anelorados • Desmama', 'Bezerros anelorados desmama, lote de 70 cabeças. Leilão virtual com entrega em Três Lagoas/MS.', 'desmama', 'Bezerros (6,5 a 8 @)', 'Anelorado', 'misto', 70, 175, 7, 2150, 'cabeca', 'BRL', 2150, 'BR', 'MS', 'Três Lagoas', 'Leste de MS', -20.7511, -51.6783, 'Fazenda Lagoa Bonita', 'leilao', 'leiloeira_ms', 'Leiloeira Vale do Paraná', '451', 'upcoming', null, array['/media/bezerros-01.webp', '/media/bezerros-02.webp', '/media/bezerros-angus-01.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'GTA emitida, exames de brucelose e tuberculose negativos. Vacinação contra aftosa em dia.', false, null, false, null, 190, 14, 1, 'p_lagoa_bonita', 'Fazenda Lagoa Bonita', '5567999990000', null, true, 'leiloeira_ms:lot_br_tres_lagoas', 'https://arroboi.example/ingest/lot_br_tres_lagoas', '2026-12-20T06:49:23.480Z'::timestamptz, '2026-12-20T22:49:23.480Z'::timestamptz),
  ('lot_br_navirai', '45 Vacas Nelore • Prenhas', 'Vacas Nelore prenhas, 45 cabeças, excelente para reposição de matrizes. Venda direta.', 'vaca_invernada', 'Vacas de Invernada', 'Nelore', 'femea', 45, 430, 48, 5200, 'cabeca', 'BRL', 5200, 'BR', 'MS', 'Naviraí', 'Conesul de MS', -23.0619, -54.1994, 'Fazenda Naviraí', 'venda_direta', 'anuncio_direto', null, null, null, null, array['/media/nelore-matriz-01.webp', '/media/nelore-vacas-01.webp', '/media/nelore-matriz-02.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'GTA emitida, exames de brucelose e tuberculose negativos. Vacinação contra aftosa em dia.', false, null, false, null, 176, 13, 2, 'p_navirai', 'Fazenda Naviraí', '5567999990000', null, true, 'anuncio_direto:lot_br_navirai', 'https://arroboi.example/ingest/lot_br_navirai', '2026-12-18T22:49:23.480Z'::timestamptz, '2026-12-20T22:49:23.480Z'::timestamptz),
  ('lot_py_alto_parana', '100 Novillos Nelore • Pasto', '100 novillos Nelore a pasto em Alto Paraná, prontos para embarque. Consignatária oficial com documentação completa.', 'novilho', 'Novilhas / Novillos', 'Nelore', 'macho', 100, 400, 22, 480, 'cabeca', 'USD', 2616, 'PY', 'Alto Paraná', 'Ciudad del Este', 'Tríplice Fronteira', -25.5097, -54.6111, 'Consignataria del Este', 'venda_direta', 'consignataria_py', null, null, null, null, array['/media/nelore-vacas-02.webp', '/media/nelore-pasto-02.webp', '/media/nelore-pasto-01.webp']::text[], null, null, null, null, null, null, null, null, null, false, 'Guias e SENACSA em ordem, vacinação contra aftosa em dia. Documentação sanitária conferida pela consignatária.', false, null, true, 'ouro', 431, 39, 4, 'p_del_este', 'Consignataria del Este', '595981999000', null, true, 'consignataria_py:lot_py_alto_parana', 'https://arroboi.example/ingest/lot_py_alto_parana', '2026-12-20T00:49:23.480Z'::timestamptz, '2026-12-20T22:49:23.480Z'::timestamptz),
  ('lot_br_touro_nelore_ceip', '18 Touros Nelore PO • CEIP/ABCZ', 'Touros Nelore PO com CEIP/ABCZ, 30 meses e 780 kg médios. Avaliação andrológica e DEPs disponíveis; lote de reprodutores para cria e recria.', 'touro', 'Touros', 'Nelore', 'macho', 18, 780, 30, 18500, 'cabeca', 'BRL', 18500, 'BR', 'MS', 'Dourados', 'Sul de MS', -22.2211, -54.8056, 'Cabaña Nelore Sul', 'leilao', 'programa_leiloes', 'Programa Leilões', '3150', 'live', 18, array['/media/nelore-touro-01.webp', '/media/touro-cruzamento-01.webp', '/media/touros-brahman-01.webp']::text[], null, null, 'touro', 'CEIP 12.345 • ABCZ', null, null, null, null, null, false, 'GTA emitida, exames de brucelose e tuberculose negativos. Vacinação contra aftosa em dia.', true, '2026-12-27T22:49:23.480Z'::timestamptz, false, null, 1890, 203, 11, 'p_cabana_sul', 'Cabaña Nelore Sul', '5567999990000', null, true, 'programa_leiloes:lot_br_touro_nelore_ceip', 'https://arroboi.example/ingest/lot_br_touro_nelore_ceip', '2026-12-20T21:19:23.480Z'::timestamptz, '2026-12-20T22:49:23.480Z'::timestamptz),
  ('lot_br_matriz_nelore_prenhe', '40 Matrizes Nelore • Prenhes (DG 60d)', 'Matrizes Nelore prenhas, DG de 60 dias, boa condição corporal e adaptação ao Pantanal. Venda direta com GTA e exames em ordem.', 'matriz', 'Matrizes', 'Nelore', 'femea', 40, 430, 48, 8900, 'cabeca', 'BRL', 8900, 'BR', 'MS', 'Aquidauana', 'Pantanal', -20.4711, -55.7872, 'Fazenda Pantaneira', 'venda_direta', 'portal_br', null, null, null, null, array['/media/nelore-matriz-01.webp', '/media/nelore-matriz-02.webp', '/media/nelore-vacas-03.webp']::text[], null, null, 'matriz', null, 'prenhe', 'DG positiva aos 60 dias; touro Nelore PO.', null, null, null, false, 'GTA emitida, exames de brucelose e tuberculose negativos. Vacinação contra aftosa em dia.', false, null, false, null, 604, 51, 4, 'p_pantaneira', 'Fazenda Pantaneira', '5567999990000', null, true, 'portal_br:lot_br_matriz_nelore_prenhe', 'https://arroboi.example/ingest/lot_br_matriz_nelore_prenhe', '2026-12-20T18:49:23.481Z'::timestamptz, '2026-12-20T22:49:23.481Z'::timestamptz),
  ('lot_br_semen_nelore_sexado', '500 Doses Sêmen Nelore • Sexado', '500 doses de sêmen Nelore sexado de touro PO, com registro e prova. Envio em botijão nitrogenado; preço por dose.', 'semen', 'Sêmen', 'Nelore', 'misto', 500, 1, 1, 85, 'dose', 'BRL', 85, 'BR', 'SP', 'Araçatuba', 'Noroeste paulista', -21.2089, -50.4328, 'Central de Genética Nelore', 'venda_direta', 'anuncio_direto', null, null, null, null, array['/media/nelore-touro-01.webp', '/media/touros-brahman-02.webp']::text[], null, null, 'semen', null, null, null, 'Nelore PO — Touro Doador Exemplo', 'sexado', 500, true, 'GTA emitida, exames de brucelose e tuberculose negativos. Vacinação contra aftosa em dia.', false, null, false, null, 311, 27, 3, 'p_cabana_sul', 'Central de Genética Nelore', '5567999990000', null, true, 'anuncio_direto:lot_br_semen_nelore_sexado', 'https://arroboi.example/ingest/lot_br_semen_nelore_sexado', '2026-12-20T16:49:23.481Z'::timestamptz, '2026-12-20T22:49:23.481Z'::timestamptz),
  ('lot_py_touro_brahman_po', '10 Touros Brahman PO • Registro', 'Touros Brahman PO registrados, 34 meses e 860 kg médios. Avaliação genética e sanidade para cria em pasto.', 'touro', 'Touros', 'Brahman', 'macho', 10, 860, 34, 6200, 'cabeca', 'USD', 33790, 'PY', 'Amambay', 'Pedro Juan Caballero', 'Fronteira PY/MS', -22.5472, -55.7333, 'Cabaña Brahman Paraguay', 'leilao', 'consignataria_py', 'Consignataria del Este', '22', 'upcoming', null, array['/media/touros-brahman-01.webp', '/media/touros-brahman-02.webp', '/media/vacas-brahman-01.webp']::text[], null, null, 'touro', 'Registro PY 8842', null, null, null, null, null, false, 'Guias e SENACSA em ordem, vacinação contra aftosa em dia. Documentação sanitária conferida pela consignatária.', false, null, false, null, 512, 44, 6, 'p_brahman_py', 'Cabaña Brahman Paraguay', '595981999000', null, true, 'consignataria_py:lot_py_touro_brahman_po', 'https://arroboi.example/ingest/lot_py_touro_brahman_po', '2026-12-20T14:49:23.481Z'::timestamptz, '2026-12-20T22:49:23.481Z'::timestamptz),
  ('lot_py_matriz_brangus_vazia', '35 Matrizes Brangus • Vazias', 'Matrizes Brangus vazias, boas condições corporais e adaptação ao norte do Paraguai. Venda direta com guias e SENACSA.', 'matriz', 'Matrizes', 'Brangus', 'femea', 35, 410, 42, 1150, 'cabeca', 'USD', 6268, 'PY', 'Concepción', 'Concepción', 'Norte do Paraguai', -23.4097, -57.4344, 'Ganadera Concepción', 'venda_direta', 'consignataria_py', null, null, null, null, array['/media/novilhas-angus-02.webp', '/media/vacas-cruzadas-01.webp', '/media/novilhas-angus-01.webp']::text[], null, null, 'matriz', null, 'vazia', 'Aptas para nova estação de monta; sem DG recente.', null, null, null, false, 'Guias e SENACSA em ordem, vacinação contra aftosa em dia. Documentação sanitária conferida pela consignatária.', false, null, false, null, 288, 23, 2, 'p_ganadera_concepcion', 'Ganadera Concepción', '595981999000', null, true, 'consignataria_py:lot_py_matriz_brangus_vazia', 'https://arroboi.example/ingest/lot_py_matriz_brangus_vazia', '2026-12-20T10:49:23.481Z'::timestamptz, '2026-12-20T22:49:23.481Z'::timestamptz),
  ('lot_py_semen_brahman_conv', '200 Doses Sêmen Brahman • Convencional', '200 doses de sêmen Brahman convencional, doador PO registrado. Envio em botijão e documentação sanitária da consignatária.', 'semen', 'Sêmen', 'Brahman', 'misto', 200, 1, 1, 42, 'dose', 'USD', 229, 'PY', 'Central', 'Asunción', 'Grande Asunción', -25.2637, -57.5759, 'Cabaña Brahman Paraguay', 'venda_direta', 'consignataria_py', null, null, null, null, array['/media/nelore-touro-01.webp', '/media/touros-brahman-02.webp']::text[], null, null, 'semen', null, null, null, 'Brahman PO — Doador Registrado', 'convencional', 200, true, 'Guias e SENACSA em ordem, vacinação contra aftosa em dia. Documentação sanitária conferida pela consignatária.', false, null, false, null, 196, 17, 1, 'p_brahman_py', 'Cabaña Brahman Paraguay', '595981999000', null, true, 'consignataria_py:lot_py_semen_brahman_conv', 'https://arroboi.example/ingest/lot_py_semen_brahman_conv', '2026-12-20T04:49:23.481Z'::timestamptz, '2026-12-20T22:49:23.481Z'::timestamptz)
on conflict (id) do nothing;

-- Comentários públicos
insert into public.lot_comments (id, lot_id, author_id, author_name, author_country, body, reports, is_hidden, created_at)
values
  ('c1', 'lot_br_1402', 'p_comprador_joao', 'João Prado', 'BR', 'Lote muito uniforme. Tem vídeo do lote atualizado de hoje?', 0, false, '2026-12-20T20:49:23.482Z'::timestamptz),
  ('c2', 'lot_br_1402', 'p_fazenda_boa_vista', 'Fazenda Boa Vista', 'BR', 'Temos sim, o vídeo está no anúncio. Pesagem oficial amanhã às 8h.', 0, false, '2026-12-20T21:19:23.482Z'::timestamptz),
  ('c3', 'lot_br_1402', 'p_comprador_ana', 'Ana Meireles', 'BR', 'Frete para Campo Grande está incluso no valor do lance?', 0, false, '2026-12-20T22:14:23.482Z'::timestamptz),
  ('c4', 'lot_py_san_jose', 'p_comprador_carlos', 'Carlos Benítez', 'PY', 'Los novillos están listos para SENACSA? Necesito guía para exportación.', 0, false, '2026-12-20T18:49:23.482Z'::timestamptz),
  ('c5', 'lot_py_san_jose', 'p_estancia_san_jose', 'Estancia San José', 'PY', 'Sí, documentación completa. Podemos enviar el video actualizado por el chat.', 0, false, '2026-12-20T19:49:23.482Z'::timestamptz)
on conflict (id) do nothing;

-- Conversas e mensagens
insert into public.conversations (id, lot_id, participant_id, participant_name, participant_country, buyer_id, last_message, last_message_at, unread, blocked, reported)
values
  ('conv_1', 'lot_br_1402', 'p_fazenda_boa_vista', 'Fazenda Boa Vista', 'BR', 'p_me', 'Temos vídeo atualizado, acabei de enviar no anúncio.', '2026-12-20T21:59:23.482Z'::timestamptz, 1, false, false),
  ('conv_2', 'lot_py_san_jose', 'p_estancia_san_jose', 'Estancia San José', 'PY', 'p_me', 'Podemos cerrar a US$ 515 por cabeza si retiras esta semana.', '2026-12-20T16:49:23.482Z'::timestamptz, 0, false, false)
on conflict (id) do nothing;

insert into public.messages (id, conversation_id, sender_id, sender_name, body, kind, created_at)
values
  ('m1', 'conv_1', 'p_me', 'Você', 'Boa tarde! O lote #1402 ainda está disponível?', 'text', '2026-12-20T19:49:23.482Z'::timestamptz),
  ('m2', 'conv_1', 'p_fazenda_boa_vista', 'Fazenda Boa Vista', 'Boa tarde! Sim, entra no leilão hoje às 20h.', 'text', '2026-12-20T20:19:23.482Z'::timestamptz),
  ('m3', 'conv_1', 'p_me', 'Você', 'Tem vídeo atualizado?', 'quick_reply', '2026-12-20T20:49:23.482Z'::timestamptz),
  ('m4', 'conv_1', 'p_fazenda_boa_vista', 'Fazenda Boa Vista', 'Temos vídeo atualizado, acabei de enviar no anúncio.', 'text', '2026-12-20T21:59:23.482Z'::timestamptz),
  ('m5', 'conv_2', 'p_me', 'Você', 'Aceita troca ou prazo?', 'quick_reply', '2026-12-20T14:49:23.482Z'::timestamptz),
  ('m6', 'conv_2', 'p_estancia_san_jose', 'Estancia San José', 'Podemos cerrar a US$ 515 por cabeza si retiras esta semana.', 'text', '2026-12-20T16:49:23.482Z'::timestamptz)
on conflict (id) do nothing;

-- Banners / publicidade
insert into public.ad_banners (id, title, description, cta, href, advertiser, category, country_code, is_active, sponsor_tier, impressions, clicks)
values
  ('banner_1', 'Programa Leilões • Transmissão ao vivo hoje 20h', 'Nelore MS e MT com assessoria completa e transmissão oficial.', 'Assistir leilão', '/leiloes', 'Programa Leilões', 'leiloeira', 'BR', true, 'ouro', 12840, 512),
  ('banner_2', 'Frete boiadeiro MS → PY', 'Cotação na hora para lotes de 20 a 300 cabeças com documentação.', 'Cotar frete', '/ia', 'Frete Boiadeiro Pantanal', 'frete', 'ALL', true, 'prata', 8210, 190),
  ('banner_3', 'Nutrição Nelore 90', 'Ganho de 1,2 kg/dia em confinamento com suplementação mineral.', 'Falar com consultor', '/comercial?segmento=nutricao_mineral', 'NutriBoi', 'nutricao', 'BR', true, 'bronze', 5320, 88),
  ('banner_4', 'Seguro de Gado com cobertura binacional', 'Proteção para transporte e eventos sanitários BR/PY.', 'Simular seguro', '/comercial', 'Segura Agro', 'seguro', 'ALL', true, 'prata', 6110, 121)
on conflict (id) do nothing;

-- Série histórica de preços
insert into public.price_history (id, country_code, state, category, month, avg_price_brl, avg_price_local, currency, sample_size)
values
  ('ph_BR_MS_desmama_0', 'BR', 'MS', 'desmama', '2026-01', 2294, 2294.32, 'BRL', 24),
  ('ph_BR_MS_desmama_1', 'BR', 'MS', 'desmama', '2026-02', 2362, 2361.63, 'BRL', 31),
  ('ph_BR_MS_desmama_2', 'BR', 'MS', 'desmama', '2026-03', 2371, 2370.99, 'BRL', 38),
  ('ph_BR_MS_desmama_3', 'BR', 'MS', 'desmama', '2026-04', 2328, 2327.77, 'BRL', 45),
  ('ph_BR_MS_desmama_4', 'BR', 'MS', 'desmama', '2026-05', 2295, 2294.82, 'BRL', 52),
  ('ph_BR_MS_desmama_5', 'BR', 'MS', 'desmama', '2026-06', 2324, 2323.74, 'BRL', 59),
  ('ph_BR_MS_desmama_6', 'BR', 'MS', 'desmama', '2026-07', 2399, 2398.54, 'BRL', 26),
  ('ph_BR_MS_desmama_7', 'BR', 'MS', 'desmama', '2026-08', 2453, 2453.08, 'BRL', 33),
  ('ph_BR_MS_desmama_8', 'BR', 'MS', 'desmama', '2026-09', 2443, 2443.36, 'BRL', 40),
  ('ph_BR_MS_desmama_9', 'BR', 'MS', 'desmama', '2026-10', 2396, 2395.62, 'BRL', 47),
  ('ph_BR_MS_desmama_10', 'BR', 'MS', 'desmama', '2026-11', 2378, 2377.62, 'BRL', 54),
  ('ph_BR_MS_desmama_11', 'BR', 'MS', 'desmama', '2026-12', 2425, 2424.65, 'BRL', 61),
  ('ph_BR_MS_boi_gordo_0', 'BR', 'MS', 'boi_gordo', '2026-01', 324, 323.5, 'BRL', 27),
  ('ph_BR_MS_boi_gordo_1', 'BR', 'MS', 'boi_gordo', '2026-02', 325, 324.79, 'BRL', 34),
  ('ph_BR_MS_boi_gordo_2', 'BR', 'MS', 'boi_gordo', '2026-03', 319, 318.83, 'BRL', 41),
  ('ph_BR_MS_boi_gordo_3', 'BR', 'MS', 'boi_gordo', '2026-04', 314, 314.29, 'BRL', 48),
  ('ph_BR_MS_boi_gordo_4', 'BR', 'MS', 'boi_gordo', '2026-05', 318, 318.28, 'BRL', 55),
  ('ph_BR_MS_boi_gordo_5', 'BR', 'MS', 'boi_gordo', '2026-06', 329, 328.59, 'BRL', 62),
  ('ph_BR_MS_boi_gordo_6', 'BR', 'MS', 'boi_gordo', '2026-07', 336, 336.1, 'BRL', 29),
  ('ph_BR_MS_boi_gordo_7', 'BR', 'MS', 'boi_gordo', '2026-08', 335, 334.76, 'BRL', 36),
  ('ph_BR_MS_boi_gordo_8', 'BR', 'MS', 'boi_gordo', '2026-09', 328, 328.18, 'BRL', 43),
  ('ph_BR_MS_boi_gordo_9', 'BR', 'MS', 'boi_gordo', '2026-10', 326, 325.7, 'BRL', 50),
  ('ph_BR_MS_boi_gordo_10', 'BR', 'MS', 'boi_gordo', '2026-11', 332, 332.18, 'BRL', 57),
  ('ph_BR_MS_boi_gordo_11', 'BR', 'MS', 'boi_gordo', '2026-12', 343, 342.7, 'BRL', 24),
  ('ph_BR_MS_novilha_0', 'BR', 'MS', 'novilha', '2026-01', 3592, 3592.38, 'BRL', 30),
  ('ph_BR_MS_novilha_1', 'BR', 'MS', 'novilha', '2026-02', 3526, 3526.11, 'BRL', 37),
  ('ph_BR_MS_novilha_2', 'BR', 'MS', 'novilha', '2026-03', 3476, 3475.57, 'BRL', 44),
  ('ph_BR_MS_novilha_3', 'BR', 'MS', 'novilha', '2026-04', 3520, 3519.92, 'BRL', 51),
  ('ph_BR_MS_novilha_4', 'BR', 'MS', 'novilha', '2026-05', 3635, 3634.63, 'BRL', 58),
  ('ph_BR_MS_novilha_5', 'BR', 'MS', 'novilha', '2026-06', 3718, 3718.27, 'BRL', 25),
  ('ph_BR_MS_novilha_6', 'BR', 'MS', 'novilha', '2026-07', 3703, 3703.37, 'BRL', 32),
  ('ph_BR_MS_novilha_7', 'BR', 'MS', 'novilha', '2026-08', 3630, 3630.15, 'BRL', 39),
  ('ph_BR_MS_novilha_8', 'BR', 'MS', 'novilha', '2026-09', 3603, 3602.55, 'BRL', 46),
  ('ph_BR_MS_novilha_9', 'BR', 'MS', 'novilha', '2026-10', 3675, 3674.67, 'BRL', 53),
  ('ph_BR_MS_novilha_10', 'BR', 'MS', 'novilha', '2026-11', 3792, 3791.63, 'BRL', 60),
  ('ph_BR_MS_novilha_11', 'BR', 'MS', 'novilha', '2026-12', 3850, 3849.54, 'BRL', 27),
  ('ph_BR_MT_bezerro_0', 'BR', 'MT', 'bezerro', '2026-01', 2160, 2160.13, 'BRL', 33),
  ('ph_BR_MT_bezerro_1', 'BR', 'MT', 'bezerro', '2026-02', 2129, 2128.97, 'BRL', 40),
  ('ph_BR_MT_bezerro_2', 'BR', 'MT', 'bezerro', '2026-03', 2156, 2156.31, 'BRL', 47),
  ('ph_BR_MT_bezerro_3', 'BR', 'MT', 'bezerro', '2026-04', 2227, 2227.02, 'BRL', 54),
  ('ph_BR_MT_bezerro_4', 'BR', 'MT', 'bezerro', '2026-05', 2279, 2278.58, 'BRL', 61),
  ('ph_BR_MT_bezerro_5', 'BR', 'MT', 'bezerro', '2026-06', 2269, 2269.4, 'BRL', 28),
  ('ph_BR_MT_bezerro_6', 'BR', 'MT', 'bezerro', '2026-07', 2224, 2224.26, 'BRL', 35),
  ('ph_BR_MT_bezerro_7', 'BR', 'MT', 'bezerro', '2026-08', 2207, 2207.25, 'BRL', 42),
  ('ph_BR_MT_bezerro_8', 'BR', 'MT', 'bezerro', '2026-09', 2252, 2251.71, 'BRL', 49),
  ('ph_BR_MT_bezerro_9', 'BR', 'MT', 'bezerro', '2026-10', 2324, 2323.8, 'BRL', 56),
  ('ph_BR_MT_bezerro_10', 'BR', 'MT', 'bezerro', '2026-11', 2360, 2359.51, 'BRL', 63),
  ('ph_BR_MT_bezerro_11', 'BR', 'MT', 'bezerro', '2026-12', 2335, 2334.55, 'BRL', 30),
  ('ph_PY_Amambay_novilho_0', 'PY', 'Amambay', 'novilho', '2026-01', 2588, 474.81, 'USD', 36),
  ('ph_PY_Amambay_novilho_1', 'PY', 'Amambay', 'novilho', '2026-02', 2621, 480.94, 'USD', 43),
  ('ph_PY_Amambay_novilho_2', 'PY', 'Amambay', 'novilho', '2026-03', 2708, 496.81, 'USD', 50),
  ('ph_PY_Amambay_novilho_3', 'PY', 'Amambay', 'novilho', '2026-04', 2771, 508.39, 'USD', 57),
  ('ph_PY_Amambay_novilho_4', 'PY', 'Amambay', 'novilho', '2026-05', 2759, 506.32, 'USD', 24),
  ('ph_PY_Amambay_novilho_5', 'PY', 'Amambay', 'novilho', '2026-06', 2704, 496.19, 'USD', 31),
  ('ph_PY_Amambay_novilho_6', 'PY', 'Amambay', 'novilho', '2026-07', 2683, 492.38, 'USD', 38),
  ('ph_PY_Amambay_novilho_7', 'PY', 'Amambay', 'novilho', '2026-08', 2738, 502.35, 'USD', 45),
  ('ph_PY_Amambay_novilho_8', 'PY', 'Amambay', 'novilho', '2026-09', 2826, 518.53, 'USD', 52),
  ('ph_PY_Amambay_novilho_9', 'PY', 'Amambay', 'novilho', '2026-10', 2870, 526.55, 'USD', 59),
  ('ph_PY_Amambay_novilho_10', 'PY', 'Amambay', 'novilho', '2026-11', 2839, 520.95, 'USD', 26),
  ('ph_PY_Amambay_novilho_11', 'PY', 'Amambay', 'novilho', '2026-12', 2786, 511.16, 'USD', 33),
  ('ph_PY_Concepción_confinamento_0', 'PY', 'Concepción', 'confinamento', '2026-01', 3430, 629.33, 'USD', 39),
  ('ph_PY_Concepción_confinamento_1', 'PY', 'Concepción', 'confinamento', '2026-02', 3544, 650.23, 'USD', 46),
  ('ph_PY_Concepción_confinamento_2', 'PY', 'Concepción', 'confinamento', '2026-03', 3627, 665.47, 'USD', 53),
  ('ph_PY_Concepción_confinamento_3', 'PY', 'Concepción', 'confinamento', '2026-04', 3612, 662.75, 'USD', 60),
  ('ph_PY_Concepción_confinamento_4', 'PY', 'Concepción', 'confinamento', '2026-05', 3539, 649.41, 'USD', 27),
  ('ph_PY_Concepción_confinamento_5', 'PY', 'Concepción', 'confinamento', '2026-06', 3512, 644.39, 'USD', 34),
  ('ph_PY_Concepción_confinamento_6', 'PY', 'Concepción', 'confinamento', '2026-07', 3583, 657.52, 'USD', 41),
  ('ph_PY_Concepción_confinamento_7', 'PY', 'Concepción', 'confinamento', '2026-08', 3700, 678.83, 'USD', 48),
  ('ph_PY_Concepción_confinamento_8', 'PY', 'Concepción', 'confinamento', '2026-09', 3757, 689.39, 'USD', 55),
  ('ph_PY_Concepción_confinamento_9', 'PY', 'Concepción', 'confinamento', '2026-10', 3717, 682.01, 'USD', 62),
  ('ph_PY_Concepción_confinamento_10', 'PY', 'Concepción', 'confinamento', '2026-11', 3647, 669.13, 'USD', 29),
  ('ph_PY_Concepción_confinamento_11', 'PY', 'Concepción', 'confinamento', '2026-12', 3647, 669.18, 'USD', 36),
  ('ph_PY_Boquerón_vaca_invernada_0', 'PY', 'Boquerón', 'vaca_invernada', '2026-01', 2224, 408.15, 'USD', 42),
  ('ph_PY_Boquerón_vaca_invernada_1', 'PY', 'Boquerón', 'vaca_invernada', '2026-02', 2277, 417.78, 'USD', 49),
  ('ph_PY_Boquerón_vaca_invernada_2', 'PY', 'Boquerón', 'vaca_invernada', '2026-03', 2268, 416.06, 'USD', 56),
  ('ph_PY_Boquerón_vaca_invernada_3', 'PY', 'Boquerón', 'vaca_invernada', '2026-04', 2222, 407.64, 'USD', 63),
  ('ph_PY_Boquerón_vaca_invernada_4', 'PY', 'Boquerón', 'vaca_invernada', '2026-05', 2204, 404.46, 'USD', 30),
  ('ph_PY_Boquerón_vaca_invernada_5', 'PY', 'Boquerón', 'vaca_invernada', '2026-06', 2250, 412.76, 'USD', 37),
  ('ph_PY_Boquerón_vaca_invernada_6', 'PY', 'Boquerón', 'vaca_invernada', '2026-07', 2323, 426.22, 'USD', 44),
  ('ph_PY_Boquerón_vaca_invernada_7', 'PY', 'Boquerón', 'vaca_invernada', '2026-08', 2359, 432.88, 'USD', 51),
  ('ph_PY_Boquerón_vaca_invernada_8', 'PY', 'Boquerón', 'vaca_invernada', '2026-09', 2334, 428.22, 'USD', 58),
  ('ph_PY_Boquerón_vaca_invernada_9', 'PY', 'Boquerón', 'vaca_invernada', '2026-10', 2289, 420.09, 'USD', 25),
  ('ph_PY_Boquerón_vaca_invernada_10', 'PY', 'Boquerón', 'vaca_invernada', '2026-11', 2290, 420.12, 'USD', 32),
  ('ph_PY_Boquerón_vaca_invernada_11', 'PY', 'Boquerón', 'vaca_invernada', '2026-12', 2349, 431.04, 'USD', 39)
on conflict (id) do nothing;

-- Alertas e execuções de ingestão
insert into public.alerts (id, profile_id, label, query, country_code, state, radius_km, category, max_price, is_active, created_at)
values
  ('alert_1', 'p_me', 'Bezerros Nelore até 150 km', 'bezerro nelore', 'ALL', 'MS', 150, 'desmama', 2600, true, '2026-12-17T22:49:23.484Z'::timestamptz),
  ('alert_2', 'p_me', 'Novilhos no Paraguai', 'novilho', 'PY', null, null, 'novilho', null, true, '2026-12-11T22:49:23.484Z'::timestamptz)
on conflict (id) do nothing;

insert into public.ingestion_runs (id, connector_name, country_code, started_at, finished_at, items_found, items_inserted, items_updated, errors_count, status, notes)
values
  ('run_1', 'programa-leiloes-br', 'BR', '2026-12-20T20:49:23.484Z'::timestamptz, '2026-12-20T20:50:57.484Z'::timestamptz, 38, 4, 11, 0, 'success', 'HTML estático + paginação'),
  ('run_2', 'consignataria-del-este-py', 'PY', '2026-12-20T19:49:23.484Z'::timestamptz, '2026-12-20T19:50:24.484Z'::timestamptz, 21, 2, 6, 1, 'partial', 'Fallback Playwright usado em 2 páginas SPA'),
  ('run_3', 'leiloeira-vale-parana-br', 'BR', '2026-12-20T13:49:23.484Z'::timestamptz, '2026-12-20T13:50:03.484Z'::timestamptz, 17, 1, 3, 2, 'partial', '2 anúncios descartados sem localização válida'),
  ('run_4', 'ganadera-concepcion-py', 'PY', '2026-12-20T02:49:23.484Z'::timestamptz, '2026-12-20T02:49:35.484Z'::timestamptz, 9, 0, 2, 0, 'success', 'API interna JSON')
on conflict (id) do nothing;

-- Notícias da pecuária (conteúdo local/demo)
insert into public.news (id, title, summary, theme, country_code, source_name, source_url, published_at, reading_minutes, is_demo)
values
  ('news-boi-gordo-semana', 'Boi gordo: o que acompanhar na semana', 'Escala de abate, condições de pasto e câmbio são os três pontos que mais mexem com a referência da arroba. Compare a oferta regional antes de fixar preço.', 'mercado', 'BR', 'Arroboi Conteúdo (demo)', null, '2026-12-20T20:49:23.481Z'::timestamptz, 2, true),
  ('news-py-cambio-bezerros', 'Paraguai: câmbio e bezerros na fronteira', 'Negociações em PYG/USD pedem atenção ao câmbio e à logística de fronteira. Confirme guias, SENACSA e janela de embarque antes de comparar com praças brasileiras.', 'mercado', 'PY', 'Arroboi Conteúdo (demo)', null, '2026-12-20T17:49:23.481Z'::timestamptz, 2, true),
  ('news-touros-deps', 'Touros PO: como ler DEPs e CEIP antes do remate', 'DEPs ajudam a comparar crescimento, precocidade e fertilidade, mas precisam de contexto: grupo contemporâneo, idade e condições de criação. Registro e avaliação andrológica vêm antes do preço.', 'genetica', 'BR', 'Arroboi Conteúdo (demo)', null, '2026-12-20T14:49:23.481Z'::timestamptz, 3, true),
  ('news-semen-sexado', 'Sêmen sexado: dose, botijão e taxa de concepção', 'Doses sexadas exigem protocolo e manejo mais finos. Confirme touro doador, registro, tipo de sêmen, validade, transporte em botijão e suporte técnico da central.', 'genetica', 'ALL', 'Arroboi Conteúdo (demo)', null, '2026-12-20T11:49:23.481Z'::timestamptz, 3, true),
  ('news-gta-senacsa', 'GTA e SENACSA: checklist antes de fechar', 'No Brasil, GTA, exames e laudos caminham com a negociação. No Paraguai, guias e trâmites do SENACSA são exigidos no transporte. O Arroboi não emite esses documentos.', 'sanidade', 'ALL', 'Arroboi Conteúdo (demo)', null, '2026-12-20T07:49:23.481Z'::timestamptz, 2, true),
  ('news-leilao-ao-vivo', 'Leilão ao vivo: comissão, retirada e transmissão oficial', 'Antes de dar lance, confirme comissão, condição de pagamento, prazo de retirada e regulamento da leiloeira. A transmissão oficial é sempre da leiloeira, não do Arroboi.', 'leiloes', 'ALL', 'Arroboi Conteúdo (demo)', null, '2026-12-20T02:49:23.481Z'::timestamptz, 2, true),
  ('news-corredores-ms-mt-go', 'MS, MT e GO: corredores de escoamento', 'Distância até frigorífico, condição de estrada e disponibilidade de frete mudam o custo por cabeça. Compare a praça de origem com o destino antes de fechar o lote.', 'pracas', 'BR', 'Arroboi Conteúdo (demo)', null, '2026-12-19T20:49:23.481Z'::timestamptz, 3, true),
  ('news-chuva-pasto', 'Chuva e pasto: planejamento de recria', 'Volume e regularidade de chuva definem oferta de pasto e ganho diário. Ajuste taxa de lotação, suplementação e época de compra de bezerros ao calendário regional.', 'clima', 'BR', 'Arroboi Conteúdo (demo)', null, '2026-12-19T16:49:23.481Z'::timestamptz, 2, true)
on conflict (id) do nothing;

commit;
