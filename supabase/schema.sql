-- Meu Orçamento · esquema do Supabase
-- Cole tudo no SQL Editor do Supabase e clique em "Run".

create table if not exists public.orcamento (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  json       text   not null default '{}',   -- dados de todos os meses (JSON em texto)
  t          bigint not null default 0,      -- carimbo de tempo da última edição (ms)
  updated_at timestamptz not null default now()
);

-- Segurança: cada pessoa enxerga e altera somente a própria linha
alter table public.orcamento enable row level security;

drop policy if exists "orcamento_select_own" on public.orcamento;
drop policy if exists "orcamento_insert_own" on public.orcamento;
drop policy if exists "orcamento_update_own" on public.orcamento;
drop policy if exists "orcamento_delete_own" on public.orcamento;

create policy "orcamento_select_own" on public.orcamento
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "orcamento_insert_own" on public.orcamento
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "orcamento_update_own" on public.orcamento
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "orcamento_delete_own" on public.orcamento
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Atualiza updated_at automaticamente
create or replace function public.orcamento_touch() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists orcamento_touch on public.orcamento;
create trigger orcamento_touch before update on public.orcamento
  for each row execute function public.orcamento_touch();

-- Sincronização em tempo real entre aparelhos
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orcamento'
  ) then
    alter publication supabase_realtime add table public.orcamento;
  end if;
end $$;
