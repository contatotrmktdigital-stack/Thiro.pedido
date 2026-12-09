-- ============================================================
-- Thiro.pedido — Tela separada para o Bar
--
-- 1) Coluna nova "restaurants.bar_separado": cada restaurante liga (em
--    Gestão › Cardápio › Cozinha e Bar) se quer o Bar em uma tela própria.
--    Começa DESLIGADO: nada muda para quem não ligar.
-- 2) Os avisos no aparelho passam a aceitar a área "bar".
-- 3) Aviso de pedido novo: com o Bar separado, bebida avisa só o bar e
--    comida avisa só a cozinha.
--
-- É ADITIVO: não altera nem apaga nenhum dado existente.
--
-- Como usar: cole este arquivo inteiro no Supabase Dashboard (projeto
-- "Thiro.pedidos"), em "SQL Editor" > "New query", e clique em "Run".
-- ============================================================

alter table public.restaurants
  add column if not exists bar_separado boolean not null default false;

comment on column public.restaurants.bar_separado is 'Quando ligado, os itens do setor Bar saem em uma tela própria (/bar) e não na da Cozinha.';

-- A regra que lista as áreas permitidas é trocada por uma igual + "bar" (nenhum registro muda).
alter table public.push_subscriptions drop constraint if exists push_subscriptions_area_check;
alter table public.push_subscriptions
  add constraint push_subscriptions_area_check check (area in ('garcom', 'cozinha', 'bar', 'gestao'));

create or replace function public.trg_push_itens_novos()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
  v_local text;
begin
  for r in
    select n.restaurant_id,
           n.comanda_id,
           rest.bar_separado as separado,
           (rest.bar_separado and coalesce(n.setor, 'cozinha') = 'bar') as do_bar,
           count(*)::int as qtd,
           string_agg(n.quantidade || 'x ' || n.nome_produto, ', ' order by n.created_at) as resumo
      from novos n
      join public.restaurants rest on rest.id = n.restaurant_id
     where n.status = 'pendente'
     group by 1, 2, 3, 4
  loop
    select case
             when c.tipo = 'mesa' then 'Mesa ' || coalesce(c.mesa_numero::text, '?')
             else 'Delivery' || coalesce(' · ' || c.cliente_nome, '')
           end
      into v_local
      from public.comandas c
     where c.id = r.comanda_id;

    perform public.push_enviar(
      r.restaurant_id,
      case
        when r.do_bar then array['bar']
        when r.separado then array['cozinha']
        else array['cozinha', 'bar']
      end,
      case when r.qtd = 1 then 'Novo pedido' else r.qtd || ' itens novos' end,
      coalesce(v_local, 'Comanda') || ': ' || left(r.resumo, 140),
      '@area',
      'pedido-' || r.comanda_id || case when r.do_bar then '-bar' else '' end
    );
  end loop;
  return null;
exception when others then
  raise warning 'trg_push_itens_novos falhou: %', sqlerrm;
  return null;
end;
$$;
