-- 056 — Avaliação dos produtos recomendados (afiliados) pelos leitores
--
-- Cada pessoa logada dá de 1 a 5 estrelas a um produto, uma vez (pode mudar
-- a nota depois). Só notas de leitores reais: nada importado da Amazon nem
-- inserido pelo admin (regras do programa de afiliados).
--
-- Privacidade: a tabela só mostra a cada pessoa a própria nota. O público vê
-- apenas a média e a quantidade, pela view affiliate_rating_summary, que não
-- expõe quem avaliou.

create table if not exists public.affiliate_ratings (
  id uuid primary key default gen_random_uuid(),
  affiliate_link_id uuid not null references public.affiliate_links (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (affiliate_link_id, user_id)
);

create index if not exists affiliate_ratings_link_idx
  on public.affiliate_ratings (affiliate_link_id);

alter table public.affiliate_ratings enable row level security;

revoke all on public.affiliate_ratings from anon, authenticated;
grant select, insert, update, delete on public.affiliate_ratings to authenticated;

drop policy if exists "Users read own ratings" on public.affiliate_ratings;
create policy "Users read own ratings"
  on public.affiliate_ratings for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users add own ratings" on public.affiliate_ratings;
create policy "Users add own ratings"
  on public.affiliate_ratings for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users change own ratings" on public.affiliate_ratings;
create policy "Users change own ratings"
  on public.affiliate_ratings for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users remove own ratings" on public.affiliate_ratings;
create policy "Users remove own ratings"
  on public.affiliate_ratings for delete
  to authenticated
  using (user_id = auth.uid());

-- Resumo público: só média e quantidade, por produto ativo.
create or replace view public.affiliate_rating_summary
with (security_invoker = false, security_barrier = true)
as
select
  r.affiliate_link_id,
  count(*)::int as ratings_count,
  round(avg(r.rating)::numeric, 1) as average_rating
from public.affiliate_ratings r
join public.affiliate_links l on l.id = r.affiliate_link_id and l.active
group by r.affiliate_link_id;

revoke all on public.affiliate_rating_summary from public, anon, authenticated;
grant select on public.affiliate_rating_summary to anon, authenticated, service_role;

comment on table public.affiliate_ratings is
  'Notas de 1 a 5 dos leitores para produtos recomendados; cada pessoa vê só a própria.';
comment on view public.affiliate_rating_summary is
  'Média e quantidade de notas por produto ativo, sem identificar quem avaliou.';
