-- ============================================================
-- Thiro.pedido — Horário de funcionamento e dia da venda nos relatórios
--
-- 1) Tabela nova "funcionamento_config": cada restaurante configura (em
--    Gestão › Horário de funcionamento) o fuso horário, os dias e horários
--    em que abre e a folga depois de fechar.
-- 2) Coluna nova "comandas.data_relatorio": só é preenchida quando uma
--    comanda é fechada em outro dia e a pessoa escolhe em qual dia ela
--    entra no relatório. Vazia = o sistema calcula pelo horário.
--
-- É ADITIVO: não altera nem apaga nenhum dado existente.
--
-- Como usar: cole este arquivo inteiro no Supabase Dashboard,
-- em "SQL Editor" > "New query", e clique em "Run".
-- ============================================================

create table if not exists public.funcionamento_config (
  restaurant_id uuid primary key references public.restaurants(id) on delete cascade,
  fuso text not null default 'America/Sao_Paulo',
  -- lista com 7 posições (0 = domingo ... 6 = sábado): { "aberto": true, "abre": "18:00", "fecha": "02:00" }
  dias jsonb not null default '[]'::jsonb,
  folga_min int not null default 120 check (folga_min between 0 and 360),
  updated_at timestamptz not null default now()
);

comment on table public.funcionamento_config is 'Fuso e horário de funcionamento de cada restaurante (define em qual dia cada venda entra).';

alter table public.funcionamento_config enable row level security;

drop policy if exists "funcionamento_config_select" on public.funcionamento_config;
create policy "funcionamento_config_select" on public.funcionamento_config
  for select
  using (public.is_super_admin() or restaurant_id = public.my_restaurant_id());

drop policy if exists "funcionamento_config_insert" on public.funcionamento_config;
create policy "funcionamento_config_insert" on public.funcionamento_config
  for insert
  with check (restaurant_id = public.my_restaurant_id() and public.my_role() = 'gestao');

drop policy if exists "funcionamento_config_update" on public.funcionamento_config;
create policy "funcionamento_config_update" on public.funcionamento_config
  for update
  using (restaurant_id = public.my_restaurant_id() and public.my_role() = 'gestao')
  with check (restaurant_id = public.my_restaurant_id());
-- (sem DELETE: a configuração só é editada)

alter table public.comandas add column if not exists data_relatorio date;

comment on column public.comandas.data_relatorio is 'Dia escolhido para a venda entrar nos relatórios (comanda fechada em outro dia). Nulo = calculado pelo horário de funcionamento.';

create index if not exists comandas_data_relatorio_idx
  on public.comandas (restaurant_id, data_relatorio)
  where data_relatorio is not null;
