-- ============================================================
-- Thiro.pedido — Cores do fundo (degradê) por restaurante
--
-- Cada restaurante escolhe as duas cores do degradê das telas
-- da equipe, em Gestão > Identidade visual.
--
-- Só ACRESCENTA duas colunas opcionais. Nada é apagado nem
-- alterado: quem não escolher continua com o fundo padrão
-- (a cor principal do restaurante + verde-água).
--
-- Quem pode gravar: a regra que já existe na tabela
-- restaurants (gestão do próprio restaurante ou super admin).
--
-- Como usar: cole este arquivo inteiro no Supabase Dashboard
-- (projeto Thiro.pedidos), em "SQL Editor" > "New query", e
-- clique em "Run". Pode rodar mais de uma vez.
-- ============================================================

alter table public.restaurants
  add column if not exists cor_degrade_1 text,
  add column if not exists cor_degrade_2 text;

-- Só aceita cor no formato #rrggbb (cria a regra apenas se ainda não existir).
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'restaurants_cor_degrade_1_hex') then
    alter table public.restaurants add constraint restaurants_cor_degrade_1_hex
      check (cor_degrade_1 is null or cor_degrade_1 ~ '^#[0-9a-fA-F]{6}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'restaurants_cor_degrade_2_hex') then
    alter table public.restaurants add constraint restaurants_cor_degrade_2_hex
      check (cor_degrade_2 is null or cor_degrade_2 ~ '^#[0-9a-fA-F]{6}$');
  end if;
end $$;

comment on column public.restaurants.cor_degrade_1 is 'Cor da luz de cima no fundo das telas da equipe (#rrggbb). Vazio = segue a cor principal.';
comment on column public.restaurants.cor_degrade_2 is 'Cor da luz de baixo no fundo das telas da equipe (#rrggbb). Vazio = verde-água.';
