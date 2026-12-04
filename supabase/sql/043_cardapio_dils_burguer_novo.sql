-- ============================================================
-- Thiro.pedido — Novo cardápio do "Dil's Burguer" (24/11/2026)
--
-- Deixa o cardápio do Dil's com a lista nova (9 categorias, 69 produtos),
-- SEM APAGAR NADA:
--   * produtos que já existem (mesmo nome) são ATUALIZADOS (preço, categoria)
--     e mantêm o mesmo "id" — então receitas de estoque e histórico continuam
--     ligados a eles;
--   * os que mudaram de nome na lista nova são RENOMEADOS (ex.: o antigo
--     "DB Burger" de R$ 25,00 vira "DB Burger Pro"; "Suco natural" com
--     "500 ml" vira "Suco natural (500 ml)"; "Vodka (dose)" vira "Vodka");
--   * os que são novos são CRIADOS;
--   * os que NÃO estão na lista nova ficam ESCONDIDOS (ativo = false) — não
--     aparecem pro garçom, mas continuam no banco (dá pra reativar no Cardápio);
--   * antes de mexer, guarda uma CÓPIA do cardápio atual nas tabelas
--     bkp_cardapio_produtos_20261124 / bkp_cardapio_categorias_20261124
--     (a cópia é feita só na 1ª vez, então rodar de novo não a sobrescreve).
-- Pode rodar mais de uma vez sem duplicar nada.
--
-- Como usar: cole este arquivo inteiro no Supabase Dashboard (projeto
-- "Thiro.pedidos"), em "SQL Editor" > "New query", e clique em "Run".
-- No fim aparece a lista do cardápio (ATIVO) e dos itens escondidos (ESCONDIDO).
-- ============================================================

-- 1) Cópia de segurança do cardápio atual (só na primeira vez)
create table if not exists public.bkp_cardapio_categorias_20261124 as
  select c.* from public.categorias c
  where c.restaurant_id in (select id from public.restaurants where name ilike '%Dil%Burg%');

create table if not exists public.bkp_cardapio_produtos_20261124 as
  select p.* from public.produtos p
  where p.restaurant_id in (select id from public.restaurants where name ilike '%Dil%Burg%');

alter table public.bkp_cardapio_categorias_20261124 enable row level security;
alter table public.bkp_cardapio_produtos_20261124 enable row level security;

-- 2) Aplica o cardápio novo
do $$
declare
  v_rest uuid;
  v_base_cat timestamptz;
  v_base_prod timestamptz;
  r record;
  v_cat uuid;
  v_prod uuid;
  v_ids uuid[] := '{}';
begin
  select id into v_rest from public.restaurants where name ilike '%Dil%Burg%' limit 1;
  if v_rest is null then
    raise exception 'Restaurante "Dil''s Burguer" não encontrado.';
  end if;

  -- a ordem da lista vira a ordem na tela: usa datas ANTES das atuais (a ordem do app é por data de criação)
  select coalesce(min(created_at), now()) - interval '2 days' into v_base_cat
    from public.categorias where restaurant_id = v_rest;
  select coalesce(min(created_at), now()) - interval '2 days' into v_base_prod
    from public.produtos where restaurant_id = v_rest;

  create temp table novo_cardapio (
    ordem int, cat_ordem int, categoria text, nome text, preco numeric(10,2), descricao text, setor text
  ) on commit drop;

  insert into novo_cardapio (ordem, cat_ordem, categoria, nome, preco, descricao, setor) values
    -- Hambúrgueres
    (1, 1, 'Hambúrgueres', 'DB Burger', 11.99, null, 'cozinha'),
    (2, 1, 'Hambúrgueres', 'DB Burger Pro', 25.00, null, 'cozinha'),
    (3, 1, 'Hambúrgueres', 'DB Salada', 13.99, null, 'cozinha'),
    (4, 1, 'Hambúrgueres', 'DB Salada Pro', 29.00, null, 'cozinha'),
    (5, 1, 'Hambúrgueres', 'DB Bacon', 36.00, null, 'cozinha'),
    (6, 1, 'Hambúrgueres', 'DB Onion Rings', 34.00, null, 'cozinha'),
    (7, 1, 'Hambúrgueres', 'DB Viajando na Maionese', 42.00, null, 'cozinha'),
    (8, 1, 'Hambúrgueres', 'DB King', 40.00, null, 'cozinha'),
    (9, 1, 'Hambúrgueres', 'DB Gourmet Chef', 49.00, null, 'cozinha'),
    (10, 1, 'Hambúrgueres', 'DB Sensação', 56.00, null, 'cozinha'),
    (11, 1, 'Hambúrgueres', 'DB Yasui', 15.00, null, 'cozinha'),
    (12, 1, 'Hambúrgueres', 'DB Vegetariano', 30.00, null, 'cozinha'),
    (13, 1, 'Hambúrgueres', 'Refil de Refrigerante', 17.99, null, 'cozinha'),
    -- Taxas e opções
    (14, 2, 'Taxas e opções', 'Copo completo', 2.50, null, 'cozinha'),
    (15, 2, 'Taxas e opções', 'Embalagem para viagem', 2.00, null, 'cozinha'),
    (16, 2, 'Taxas e opções', 'Hambúrguer servido no prato', 2.00, null, 'cozinha'),
    -- Smashs
    (17, 3, 'Smashs', 'DB Smash Original', 22.00, null, 'cozinha'),
    (18, 3, 'Smashs', 'Dil''s Double Cheese', 32.00, null, 'cozinha'),
    (19, 3, 'Smashs', 'DB Bacon Smash', 34.00, null, 'cozinha'),
    (20, 3, 'Smashs', 'DB Oklahoma Onion', 25.00, null, 'cozinha'),
    -- Frango
    (21, 4, 'Frango', 'DB Chicken', 15.00, null, 'cozinha'),
    (22, 4, 'Frango', 'DB Chicken Pro', 34.00, null, 'cozinha'),
    (23, 4, 'Frango', 'DB Filé de Frango', 30.00, null, 'cozinha'),
    -- Adicionais
    (24, 5, 'Adicionais', 'Ovo', 4.00, null, 'cozinha'),
    (25, 5, 'Adicionais', 'Muçarela', 6.00, null, 'cozinha'),
    (26, 5, 'Adicionais', 'Bacon', 8.00, null, 'cozinha'),
    (27, 5, 'Adicionais', 'Alface', 3.00, null, 'cozinha'),
    (28, 5, 'Adicionais', 'Abacaxi', 3.00, null, 'cozinha'),
    (29, 5, 'Adicionais', 'Tomate', 2.50, null, 'cozinha'),
    (30, 5, 'Adicionais', 'Banana', 3.00, null, 'cozinha'),
    (31, 5, 'Adicionais', 'Rúcula', 3.50, null, 'cozinha'),
    (32, 5, 'Adicionais', 'Batata palha', 3.00, null, 'cozinha'),
    (33, 5, 'Adicionais', 'Cebola empanada', 6.00, null, 'cozinha'),
    (34, 5, 'Adicionais', 'Hambúrguer 130 g', 8.00, null, 'cozinha'),
    (35, 5, 'Adicionais', 'Hambúrguer 200 g', 15.00, null, 'cozinha'),
    (36, 5, 'Adicionais', 'Hambúrguer vegetariano adicional', 3.00, null, 'cozinha'),
    -- Porções
    (37, 6, 'Porções', 'Fritas da casa — Pequena (150 g)', 15.00, null, 'cozinha'),
    (38, 6, 'Porções', 'Fritas da casa — Média (500 g)', 25.00, null, 'cozinha'),
    (39, 6, 'Porções', 'Fritas da casa — Grande (1 kg)', 45.00, null, 'cozinha'),
    (40, 6, 'Porções', 'Fritas com bacon e cheddar (500 g)', 40.00, null, 'cozinha'),
    (41, 6, 'Porções', 'Fritas com bacon e cheddar (1 kg)', 60.00, null, 'cozinha'),
    (42, 6, 'Porções', 'Mini pastéis de queijo e carne', 20.00, null, 'cozinha'),
    (43, 6, 'Porções', 'Onion rings', 25.00, null, 'cozinha'),
    -- Sobremesas
    (44, 7, 'Sobremesas', 'Petit Gateau', 30.00, null, 'cozinha'),
    (45, 7, 'Sobremesas', 'Mousse (consultar sabores)', 12.00, null, 'cozinha'),
    (46, 7, 'Sobremesas', 'Limonada Suíça', 18.00, null, 'cozinha'),
    (47, 7, 'Sobremesas', 'Limonada Italiana', 14.00, null, 'cozinha'),
    -- Bebidas
    (48, 8, 'Bebidas', 'Refrigerante lata', 7.00, null, 'bar'),
    (49, 8, 'Bebidas', 'Água sem gás', 4.00, null, 'bar'),
    (50, 8, 'Bebidas', 'Água com gás', 6.00, null, 'bar'),
    (51, 8, 'Bebidas', 'Suco natural (500 ml)', 14.00, null, 'bar'),
    (52, 8, 'Bebidas', 'Suco de polpa (500 ml)', 12.00, null, 'bar'),
    (53, 8, 'Bebidas', 'Cerveja Original', 14.00, null, 'bar'),
    (54, 8, 'Bebidas', 'Heineken', 13.00, null, 'bar'),
    (55, 8, 'Bebidas', 'Cerveja lata', 7.00, null, 'bar'),
    (56, 8, 'Bebidas', 'Refrigerante 1 litro', 11.00, null, 'bar'),
    (57, 8, 'Bebidas', 'Refrigerante 2 litros (exclusivo delivery)', 15.00, null, 'bar'),
    -- Drinks & Doses
    (58, 9, 'Drinks & Doses', 'Camaro (Maracujá)', 25.00, 'Sem álcool', 'bar'),
    (59, 9, 'Drinks & Doses', 'Ferrari (Groselha)', 30.00, 'Sem álcool', 'bar'),
    (60, 9, 'Drinks & Doses', 'Lamborghini (Tangerina)', 25.00, 'Sem álcool', 'bar'),
    (61, 9, 'Drinks & Doses', 'Caipirinha', 20.00, 'Aditivado (com álcool)', 'bar'),
    (62, 9, 'Drinks & Doses', 'Caipiroska', 25.00, 'Aditivado (com álcool)', 'bar'),
    (63, 9, 'Drinks & Doses', 'Camaro Aditivado', 32.00, 'Aditivado (com álcool)', 'bar'),
    (64, 9, 'Drinks & Doses', 'Ferrari Aditivado', 27.00, 'Aditivado (com álcool)', 'bar'),
    (65, 9, 'Drinks & Doses', 'Lamborghini Aditivado', 32.00, 'Aditivado (com álcool)', 'bar'),
    (66, 9, 'Drinks & Doses', 'Vodka', 5.00, 'Dose', 'bar'),
    (67, 9, 'Drinks & Doses', 'Cachaça 51', 5.00, 'Dose', 'bar'),
    (68, 9, 'Drinks & Doses', 'Velho Barreiro', 5.00, 'Dose', 'bar'),
    (69, 9, 'Drinks & Doses', 'Whisky', 20.00, 'Dose', 'bar');

  -- 2a) Renomeia os produtos antigos que na lista nova têm outro nome (mantém o id, a receita e o histórico).
  --     antigo, preço antigo (null = não confere), descrição antiga (null = não confere), nome novo, limpa descrição?
  for r in
    select * from (values
      ('DB Burger', 25.00::numeric, null::text, 'DB Burger Pro', false),
      ('DB Salada', 29.00, null, 'DB Salada Pro', false),
      ('DB Chicken', 34.00, null, 'DB Chicken Pro', false),
      ('DB Burger 2.0', null, null, 'DB Burger Pro', false),
      ('DB Salada 2.0', null, null, 'DB Salada Pro', false),
      ('DB Chicken 2.0', null, null, 'DB Chicken Pro', false),
      ('Fritas da casa — Pequena', null, '150 g', 'Fritas da casa — Pequena (150 g)', true),
      ('Fritas da casa — Média', null, '500 g', 'Fritas da casa — Média (500 g)', true),
      ('Fritas da casa — Grande', null, '1 kg', 'Fritas da casa — Grande (1 kg)', true),
      ('Fritas com bacon e cheddar', null, '500 g', 'Fritas com bacon e cheddar (500 g)', true),
      ('Fritas com bacon e cheddar', null, '1 kg', 'Fritas com bacon e cheddar (1 kg)', true),
      ('Mousse', null, 'Consulte os sabores', 'Mousse (consultar sabores)', true),
      ('Suco natural', null, '500 ml', 'Suco natural (500 ml)', true),
      ('Suco de polpa', null, '500 ml', 'Suco de polpa (500 ml)', true),
      ('Refrigerante 2 litros', null, 'Exclusivo delivery', 'Refrigerante 2 litros (exclusivo delivery)', true),
      ('Vodka (dose)', null, null, 'Vodka', false),
      ('Cachaça 51 (dose)', null, null, 'Cachaça 51', false),
      ('Velho Barreiro (dose)', null, null, 'Velho Barreiro', false),
      ('Whisky (dose)', null, null, 'Whisky', false)
    ) as t(antigo, preco_antigo, desc_antiga, novo, limpar)
  loop
    update public.produtos p
    set nome = r.novo,
        descricao = case when r.limpar then null else p.descricao end
    where p.restaurant_id = v_rest
      and lower(trim(p.nome)) = lower(trim(r.antigo))
      and (r.preco_antigo is null or p.preco = r.preco_antigo)
      and (r.desc_antiga is null or p.descricao = r.desc_antiga)
      and not exists (
        select 1 from public.produtos o
        where o.restaurant_id = v_rest and lower(trim(o.nome)) = lower(trim(r.novo))
      );
  end loop;

  -- 2b) Categorias (cria as que faltam) e ordem delas na tela
  for r in select distinct cat_ordem, categoria from novo_cardapio order by cat_ordem loop
    select id into v_cat from public.categorias
    where restaurant_id = v_rest and lower(trim(nome)) = lower(trim(r.categoria))
    order by created_at limit 1;

    if v_cat is null then
      insert into public.categorias (restaurant_id, nome, created_at)
      values (v_rest, r.categoria, v_base_cat + r.cat_ordem * interval '1 minute');
    else
      update public.categorias set created_at = v_base_cat + r.cat_ordem * interval '1 minute' where id = v_cat;
    end if;
  end loop;

  -- 2c) Produtos: atualiza os que existem, cria os que faltam
  for r in select * from novo_cardapio order by ordem loop
    select id into v_cat from public.categorias
    where restaurant_id = v_rest and lower(trim(nome)) = lower(trim(r.categoria))
    order by created_at limit 1;

    select id into v_prod from public.produtos
    where restaurant_id = v_rest and lower(trim(nome)) = lower(trim(r.nome))
    order by ativo desc, created_at limit 1;

    if v_prod is null then
      insert into public.produtos (restaurant_id, categoria_id, nome, descricao, preco, ativo, setor, created_at)
      values (v_rest, v_cat, r.nome, r.descricao, r.preco, true, r.setor, v_base_prod + r.ordem * interval '1 second')
      returning id into v_prod;
    else
      update public.produtos
      set categoria_id = v_cat,
          preco = r.preco,
          ativo = true,
          descricao = coalesce(r.descricao, descricao),
          created_at = v_base_prod + r.ordem * interval '1 second'
      where id = v_prod;
    end if;

    v_ids := v_ids || v_prod;
  end loop;

  -- 2d) O que não está na lista nova fica escondido (NÃO é apagado)
  update public.produtos set ativo = false
  where restaurant_id = v_rest and ativo and id <> all (v_ids);
end $$;

-- 3) Resultado: o cardápio ativo na ordem da tela, e os itens escondidos
select situacao, categoria, produto, preco, descricao from (
  select 'ATIVO' as situacao, c.nome as categoria, p.nome as produto, p.preco, coalesce(p.descricao, '') as descricao,
         0 as grupo, c.created_at as o1, p.created_at as o2
  from public.produtos p
  join public.categorias c on c.id = p.categoria_id
  where p.restaurant_id = (select id from public.restaurants where name ilike '%Dil%Burg%' limit 1) and p.ativo
  union all
  select 'ESCONDIDO', c.nome, p.nome, p.preco, coalesce(p.descricao, ''), 1, c.created_at, p.created_at
  from public.produtos p
  join public.categorias c on c.id = p.categoria_id
  where p.restaurant_id = (select id from public.restaurants where name ilike '%Dil%Burg%' limit 1) and not p.ativo
) x
order by grupo, o1, o2;
