-- =============================================================================
-- Saúde & Bem — 057: painel de acessos
-- Execute após 056_affiliate_ratings.sql
--
-- Permite registrar as buscas feitas no portal (event_type 'site_search').
-- O termo buscado e o número de resultados vão em metadata (sem dados pessoais).
-- Visitante anônimo, sessão, canal de origem e marcação de robô também vão em
-- metadata, então não precisam de colunas novas.
-- =============================================================================

alter table public.analytics_events
  drop constraint if exists analytics_events_event_type_check;

alter table public.analytics_events
  add constraint analytics_events_event_type_check
  check (event_type in (
    'page_view',
    'lead_submitted',
    'affiliate_click',
    'ebook_download',
    'protocol_view',
    'article_view',
    'site_search'
  ));

