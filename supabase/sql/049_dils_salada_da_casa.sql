-- ============================================================
-- Thiro.pedido — Dil's Burguer: novo lanche "Salada Especial" (antes "Salada da Casa") (R$ 34,99)
--
-- Categoria Hambúrgueres, setor Cozinha, logo DEPOIS do "DB Salada Pro"
-- (fica junto do DB Salada e do DB Salada Pro na tela do garçom).
-- Não altera nem apaga nada. Se o produto já existir (SQL rodado antes),
-- só confere preço, ativo e posição — rodar de novo não duplica.
-- ============================================================

do $$
declare
  v_rest uuid;
  v_cat uuid;
  v_quando timestamptz;
begin
  select id into v_rest from public.restaurants where name ilike '%Dil%Burg%' limit 1;
  if v_rest is null then
    raise exception 'Restaurante "Dil''s Burguer" não encontrado.';
  end if;

  select id into v_cat from public.categorias
  where restaurant_id = v_rest and lower(trim(nome)) = 'hambúrgueres'
  order by created_at limit 1;
  if v_cat is null then
    raise exception 'Categoria "Hambúrgueres" não encontrada no Dil''s.';
  end if;

  -- nome antigo do mesmo lanche: só troca o nome (mantém o mesmo produto e o histórico)
  update public.produtos p set nome = 'Salada Especial'
  where p.restaurant_id = v_rest and lower(trim(p.nome)) = 'salada da casa'
    and not exists (select 1 from public.produtos o
                    where o.restaurant_id = v_rest and lower(trim(o.nome)) = 'salada especial');

  -- posição: meio segundo depois do DB Salada Pro (o próximo lanche está 1 segundo depois)
  select created_at + interval '500 milliseconds' into v_quando
  from public.produtos
  where restaurant_id = v_rest and lower(trim(nome)) = 'db salada pro'
  order by ativo desc, created_at limit 1;

  if exists (select 1 from public.produtos
             where restaurant_id = v_rest and lower(trim(nome)) = 'salada especial') then
    update public.produtos
    set preco = 34.99, ativo = true, categoria_id = v_cat,
        created_at = coalesce(v_quando, created_at)
    where restaurant_id = v_rest and lower(trim(nome)) = 'salada especial';
  else
    insert into public.produtos (restaurant_id, categoria_id, nome, preco, ativo, setor, created_at)
    values (v_rest, v_cat, 'Salada Especial', 34.99, true, 'cozinha', coalesce(v_quando, now()));
  end if;
end $$;

select p.nome as produto, p.preco, p.setor
from public.produtos p
join public.categorias c on c.id = p.categoria_id
where p.restaurant_id = (select id from public.restaurants where name ilike '%Dil%Burg%' limit 1)
  and c.nome = 'Hambúrgueres' and p.ativo
order by p.created_at;
