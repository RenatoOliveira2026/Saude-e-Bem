-- Teste da migração 056 (avaliação dos produtos). Rodar no SQL Editor do Supabase.
-- Nada é gravado: o bloco termina com um erro proposital ("RESULTADO 056")
-- que desfaz tudo. Usa dois usuários existentes e um produto ativo.
--
-- Esperado: duplicada=bloqueada | nota9=bloqueada | em nome de outro=bloqueado |
--           u2 ve linhas=1 | u2 altera nota de u1=0 | visitante le tabela=bloqueado |
--           resumo count=2 | visitante avalia=bloqueado
do $$
declare
  n int; res text := ''; a uuid; u1 uuid; u2 uuid;
begin
  select id into a from public.affiliate_links where active limit 1;
  select id into u1 from auth.users order by created_at limit 1;
  select id into u2 from auth.users where id <> u1 order by created_at limit 1;
  if a is null or u2 is null then raise exception 'RESULTADO 056: faltam produto ativo ou 2 usuarios'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role','authenticated')::text, true);
  execute 'set local role authenticated';
  delete from public.affiliate_ratings where affiliate_link_id = a and user_id = u1;
  insert into public.affiliate_ratings (affiliate_link_id, rating) values (a, 5);
  begin insert into public.affiliate_ratings (affiliate_link_id, rating) values (a, 4); res := res || 'duplicada=PERMITIDA | ';
  exception when unique_violation then res := res || 'duplicada=bloqueada | '; end;
  begin insert into public.affiliate_ratings (affiliate_link_id, rating) values (a, 9); res := res || 'nota9=PERMITIDA | ';
  exception when check_violation then res := res || 'nota9=bloqueada | '; end;
  begin insert into public.affiliate_ratings (affiliate_link_id, user_id, rating) values (a, u2, 1); res := res || 'em nome de outro=PERMITIDO | ';
  exception when insufficient_privilege then res := res || 'em nome de outro=bloqueado | '; end;
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub', u2, 'role','authenticated')::text, true);
  execute 'set local role authenticated';
  delete from public.affiliate_ratings where affiliate_link_id = a and user_id = u2;
  insert into public.affiliate_ratings (affiliate_link_id, rating) values (a, 3);
  select count(*) into n from public.affiliate_ratings where affiliate_link_id = a; res := res || 'u2 ve linhas=' || n || ' | ';
  update public.affiliate_ratings set rating = 1 where user_id = u1; get diagnostics n = row_count; res := res || 'u2 altera nota de u1=' || n || ' | ';
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('role','anon')::text, true);
  execute 'set local role anon';
  begin select count(*) into n from public.affiliate_ratings; res := res || 'visitante le tabela=' || n || ' | ';
  exception when insufficient_privilege then res := res || 'visitante le tabela=bloqueado | '; end;
  select ratings_count into n from public.affiliate_rating_summary where affiliate_link_id = a; res := res || 'resumo count=' || coalesce(n, 0);
  begin insert into public.affiliate_ratings (affiliate_link_id, rating) values (a, 5); res := res || ' | visitante avalia=PERMITIDO';
  exception when insufficient_privilege then res := res || ' | visitante avalia=bloqueado'; end;
  execute 'reset role';

  raise exception 'RESULTADO 056: %', res;
end $$;
