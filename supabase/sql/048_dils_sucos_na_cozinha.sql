-- ============================================================
-- Thiro.pedido — Dil's Burguer: os sucos são feitos pela COZINHA
--
-- Muda só o setor dos sucos do Dil's (nenhum outro restaurante, preço ou
-- nome é alterado). Pedidos já feitos continuam como estavam; vale para os
-- próximos. Pode rodar mais de uma vez.
--
-- No fim aparece a lista dos sucos com o setor atual.
-- ============================================================

update public.produtos
set setor = 'cozinha'
where restaurant_id in (select id from public.restaurants where name ilike '%Dil%Burg%')
  and nome ilike 'Suco%';

select nome as produto, setor
from public.produtos
where restaurant_id in (select id from public.restaurants where name ilike '%Dil%Burg%')
  and nome ilike 'Suco%'
order by nome;
