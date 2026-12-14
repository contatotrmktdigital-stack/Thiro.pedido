# Thiro.pedido — contexto do projeto

Este arquivo é lido automaticamente pelo Claude Code quando você abre uma sessão nesta pasta.
Ele resume tudo que já foi decidido e feito até agora numa conversa anterior (no Cowork), para
que a continuação aqui não perca contexto.

## O que é o projeto

Sistema de comandas para hamburgueria, rodando na internet, acessível de qualquer dispositivo
(celular, tablet, computador) com os mesmos dados sincronizados em tempo real. Não é só para uma
hamburgueria: é pensado como uma **plataforma multi-restaurante** — outros restaurantes (negócios
de terceiros) também poderão usar, cada um com dados 100% isolados dos demais.

## Decisões já fechadas (não precisam ser discutidas de novo)

- Nome do sistema: **Thiro.pedido**
- Identidade visual: cores **azul e vermelho** (já aplicadas no tema CSS)
- Modelo de atendimento: mesas no salão + balcão/retirada + delivery
- Dentro do atendimento em mesa: a **mesa é só um número digitado pelo garçom** na hora de abrir a
  comanda (não é um cadastro fixo, não tem tela de administração, "some" quando a comanda fecha).
  Já a **comanda física** (a ficha/cartão numerado que o garçom entrega ao cliente) É um cadastro
  fixo feito pela gestão (ex: fichas 1 a 30), reaproveitado assim que a comanda anterior fecha —
  uma mesma ficha não pode estar em duas comandas abertas ao mesmo tempo
- Perfis de usuário: garçom/atendente, cozinha, caixa, gestão/dono, e um "super admin" (dono da
  plataforma) que cadastra novos restaurantes
- Cadastro de novos restaurantes na plataforma: manual, feito só pelo super admin (sem cadastro
  público self-service)
- Dentro de cada restaurante, a área de administração exige uma **segunda senha (PIN)**, além do
  login normal, cadastrada pelo próprio gestor
- Porte da hamburgueria do dono: médio, ~10-25 mesas; pode abrir mais unidades no futuro, mas o
  banco de dados já foi desenhado pensando nisso
- Estoque de insumos com baixa automática por venda: **implementado na Fase 7**
- **Todos os pagamentos são feitos na mesa, não existe uma pessoa fixa no caixa.** O garçom fecha a
  conta pelo próprio celular, direto na mesa — liga/desliga a taxa de serviço (10%) vendo o total
  mudar na hora, e escolhe a forma de pagamento depois de cobrar na maquininha
  **InfinityPay** (sem integração automática/TEF — o sistema só registra qual forma foi usada)
- **Impressão física (Epson TM-T20X) fica pra depois, de propósito** — a plataforma é
  multi-restaurante e cada um teria uma impressora diferente pra configurar, não vale a pena
  complicar isso agora. No lugar, existe uma **notinha virtual** na tela (bonita, estilo cupom):
  o garçom fecha a conta na mesa pelo celular e mostra essa tela pro cliente, ou lê os itens em
  voz alta. Se um restaurante específico precisar de impressão física no futuro, isso é um
  trabalho novo a ser retomado (já existe experiência prévia com QZ Tray, documentada no
  histórico deste arquivo, caso sirva de ponto de partida)
- Stack técnica: **React (Vite)** no frontend, **Supabase** (Postgres + Auth + Realtime + Row
  Level Security) como backend, hospedagem em **Vercel ou Netlify**

## Projeto Supabase já criado

- Nome do projeto no Supabase: "Thiro.pedidos"
- Project ref: `gawkilcguovapcuevnsy`
- Project URL: `https://gawkilcguovapcuevnsy.supabase.co`
- O `.env` deste projeto já está preenchido com a URL e a chave **anon clássica (formato JWT,
  começa com `eyJ...`)** — **não usar a chave "publishable" nova (`sb_publishable_...`)**, ver o
  motivo na entrada sobre o deploy em produção logo abaixo em "Status atual"
- **Authentication → URL Configuration** no Supabase: Site URL e Redirect URLs apontando pra
  `https://thiro-pedido.vercel.app` (precisa disso pra e-mails de recuperação de senha
  funcionarem em produção)

## Produção (site no ar)

- **Site**: https://thiro-pedido.vercel.app
- **Repositório**: https://github.com/contatotrmktdigital-stack/Thiro.pedido (público — sem
  segredos no código, chaves só em variável de ambiente)
- **Hospedagem**: Vercel, time "Thiro" (conta `contato.trmktdigital-stack`), projeto
  `thiro-pedido`, deploy automático a cada push na branch `main`. Variáveis de ambiente
  (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) configuradas direto no painel da Vercel —
  **lembrar que mudar uma env var na Vercel não atualiza o site sozinho, precisa rodar
  "Redeploy"** (o Vite grava essas variáveis dentro dos arquivos na hora do build, não lê elas
  em tempo real)
- `vercel.json` na raiz faz o rewrite de todas as rotas pro `index.html` — necessário pras rotas
  client-side (React Router) como `/garcom` não darem 404 em produção

## Status atual (o que já foi feito)

- [x] Estrutura do projeto React + Vite criada, com tema azul/vermelho
- [x] Schema SQL da Fase 1 (`supabase/sql/001_fase1_fundacao.sql`) já foi rodado com sucesso no
      Supabase: tabelas `restaurants` e `profiles`, RLS de isolamento entre restaurantes, funções
      auxiliares (`my_role`, `my_restaurant_id`, `is_super_admin`), e as funções de PIN
      (`set_admin_pin`, `verify_admin_pin`)
- [x] Tabelas antigas de uma tentativa anterior (abandonada) de projeto que estavam no mesmo
      projeto Supabase (`companies`, `branches`, `roles`, `permissions`, `profile_roles`,
      `role_permissions`, `profiles` antigo) foram removidas antes de rodar o schema novo
- [x] "Enable email provider" está ligado no Supabase (Authentication > Providers > Email) — sem
      isso, ninguém consegue logar
- [x] Usuário de super admin criado: nome "Thiago", `auth.users.id` = `22f21f8b-29fe-4b57-ab01-9857abceb9af`,
      já vinculado em `public.profiles` com `role = 'super_admin'`
- [x] Projeto movido para `C:\Users\thiag\Downloads\thiro-pedido` (pasta própria, separada do
      site institucional), `npm install` rodado sem erros
- [x] Edge Function `create-user` publicada com sucesso via `npx supabase functions deploy
      create-user` (confirmado pelo Supabase: "Deployed Functions")
- [x] Login testado localmente com sucesso com o usuário de super admin. Havia um bug no
      `src/pages/Login.jsx` (faltava redirecionar após login bem-sucedido, ficava travado na
      tela de login mesmo com credenciais corretas) — corrigido adicionando `navigate("/")`
      após `signIn` sem erro
- [x] Fluxo completo da Fase 1 testado e validado: super admin criou o restaurante "restaurante
      teste" pelo painel (`/superadmin`) → deslogou → logou como gestão desse restaurante → entrou
      na área de administração → criou o PIN (segunda senha) com sucesso → tela "Área de
      administração desbloqueada" confirmada
- [x] Bug encontrado e corrigido durante o teste: `gen_salt()`/`crypt()` (funções do pgcrypto)
      ficam no schema `extensions` no Supabase, não em `public`. As funções `set_admin_pin` e
      `verify_admin_pin` davam erro `function gen_salt(unknown) does not exist` porque seu
      `search_path` só incluía `public`. Corrigido em `supabase/sql/001_fase1_fundacao.sql` (agora
      já nasce certo pra quem rodar do zero) e aplicado no banco já existente via
      `supabase/sql/002_fix_pgcrypto_search_path.sql` (rodado com sucesso no SQL Editor)
- [x] **Fase 2 (Cardápio) implementada e testada de ponta a ponta.** Tabelas `categorias` e
      `produtos` (`supabase/sql/003_fase2_cardapio.sql`, rodado com sucesso), isoladas por
      restaurante com o mesmo padrão de RLS da Fase 1 (gestão do próprio restaurante faz CRUD,
      qualquer papel do restaurante pode ler — os outros papéis vão precisar disso pra montar
      comandas nas próximas fases). Tela em `src/pages/gestao/CardapioAdmin.jsx`, acessível pelo
      hub em "Área de administração" → "Gerenciar cardápio" (`src/pages/gestao/
      AdministracaoHome.jsx` virou um hub de seções). Testado ao vivo: criar categoria, criar
      produto, editar produto, ativar/desativar — tudo funcionando
- [x] **Fase 3 (mesas e comandas — fluxo do garçom) implementada e testada de ponta a ponta,**
      depois de duas rodadas de ajuste com o usuário sobre como o modelo real funciona (ver
      decisão "mesa digitada vs. comanda física fixa" acima). Migrações
      `supabase/sql/004_fase3_mesas_comandas.sql` (tabelas `comandas` e `comanda_itens`; a
      tabela `mesas` criada aqui foi removida na migração seguinte) e
      `supabase/sql/005_comandas_fisicas.sql` (tabela `comandas_fisicas`, coluna
      `comandas.comanda_fisica_id` com índice único parcial garantindo que uma ficha não seja
      usada em duas comandas abertas ao mesmo tempo, coluna `comandas.mesa_numero` digitada
      pelo garçom, remoção da tabela `mesas`), ambas rodadas com sucesso. Telas: gestão cadastra
      as fichas de comanda física em "Área de administração" → "Comandas físicas"
      (`src/pages/gestao/ComandasFisicasAdmin.jsx`); garçom abre comanda em `/garcom`
      digitando o número da mesa e escolhendo uma ficha livre (`src/pages/garcom/GarcomHome.jsx`),
      lança itens do cardápio numa tela por comanda com ajuste de quantidade e total ao vivo
      (`src/pages/garcom/ComandaGarcom.jsx`, rota `/garcom/comanda/:comandaId`). Testado ao vivo:
      cadastrar comandas físicas, abrir comanda com mesa+ficha, ficha some da lista de livres
      enquanto em uso, adicionar item (incrementa em vez de duplicar linha ao clicar de novo no
      produto), aumentar/diminuir quantidade pelos botões +/- — tudo funcionando
- [x] **Tela de "Usuários" adicionada** (não estava nas fases originais, mas era um pré-requisito
      pra Fase 4: sem ela só dava pra testar o garçom usando o próprio login de gestão). Gestão
      cria logins de garçom/cozinha/caixa/gestão em "Área de administração" → "Usuários"
      (`src/pages/gestao/UsuariosAdmin.jsx`, rota `/gestao/administracao/usuarios`), reusando a
      Edge Function `create-user` já publicada na Fase 1 (não precisou de SQL novo — as políticas
      de RLS de `profiles` da Fase 1 já permitiam gestão listar/atualizar usuários do próprio
      restaurante). Também dá pra desativar/reativar usuários (botão de desativar a própria conta
      fica bloqueado, pra gestão não se trancar fora sem querer). Testado ao vivo: criar login de
      garçom, desativar, reativar — tudo funcionando. **Importante:** essa senha de login é
      diferente da senha de administração (PIN) — o garçom nunca precisa do PIN pra lançar pedidos
- [x] **Fase 4 (cozinha em tempo real / KDS) implementada e testada de ponta a ponta**, com
      Supabase Realtime de verdade (não é polling). Migração
      `supabase/sql/006_fase4_cozinha_realtime.sql`: cozinha entrou no grupo que pode atualizar
      `comanda_itens` (antes só garçom/gestão podiam avançar status), e a tabela `comanda_itens`
      foi adicionada à publicação `supabase_realtime`. Tela em `src/pages/cozinha/CozinhaHome.jsx`
      mostra os itens pendentes/em preparo (ordenados por horário do pedido), com botão pra avançar
      pendente → preparo → pronto; assina mudanças via `supabase.channel(...).on("postgres_changes"
      , ...)` e recarrega sozinha, sem precisar de F5. A tela do garçom
      (`src/pages/garcom/ComandaGarcom.jsx`) também passou a mostrar o status de cada item ao vivo
      (mesma assinatura Realtime, filtrada por comanda) e trava os botões +/- depois que a cozinha
      começa o preparo (evita editar item que já está sendo feito); quando o item fica "pronto",
      aparece um botão "Marcar entregue" pro garçom fechar o ciclo (status vira "entregue"). Testado
      ao vivo com duas abas abertas ao mesmo tempo (cozinha + garçom): pedido lançado aparece na
      cozinha sem reload, avanço de status na cozinha aparece no garçom sem reload, ciclo completo
      pendente → preparo → pronto → entregue confirmado
- [x] **Observação por item + itens iguais não se misturam** (ajuste pedido pelo usuário logo após
      a Fase 4). A coluna `comanda_itens.observacao` já existia desde a Fase 3 mas não tinha campo
      nenhum na interface. Adicionado um campo "Observação" acima do cardápio em
      `src/pages/garcom/ComandaGarcom.jsx`: o garçom escreve ali (ex: "sem salada") antes de clicar
      no produto, e essa observação vai só pro próximo item clicado (o campo limpa sozinho depois).
      Duas unidades do mesmo produto só somam na mesma linha (contador de quantidade) se **nenhuma
      das duas tiver observação** — assim que uma tem observação diferente, vira linha própria, pra
      não se perder no meio de um pedido maior. A observação aparece em destaque (caixa vermelha)
      tanto na tela do garçom quanto — o pedido principal do ajuste — na tela da cozinha
      (`src/pages/cozinha/CozinhaHome.jsx`). **Nota técnica:** a primeira tentativa usou
      `window.prompt()` pra pedir a observação, mas foi trocada por um campo de texto normal porque
      `prompt()` não funciona em todo navegador/contexto (não é só um detalhe do ambiente de teste
      — evitar usar `window.prompt`/`window.alert` neste projeto daqui pra frente). Não precisou de
      SQL novo. Testado ao vivo: item com observação vira linha separada, item sem observação some
      normal na linha existente, observação aparece destacada na cozinha
- [x] **Fase 5 (Caixa — fechamento de conta, pagamento) implementada e testada de ponta a ponta.**
      Migração `supabase/sql/007_fase5_caixa.sql`: novo tipo `forma_pagamento` (dinheiro/débito/
      crédito/pix) e colunas `comandas.forma_pagamento`/`comandas.valor_total`; caixa entrou no
      grupo que pode atualizar `comandas` (fechar); e — importante — depois que uma comanda é
      fechada (`status = 'fechada'`), ninguém mais consegue inserir/editar/excluir os itens dela
      (política de RLS de `comanda_itens` agora exige `comandas.status = 'aberta'`), pra não mexer
      numa conta já paga. Telas: `src/pages/caixa/CaixaHome.jsx` lista comandas abertas;
      `src/pages/caixa/FechamentoCaixa.jsx` (rota `/caixa/comanda/:comandaId`) mostra os itens,
      deixa o caixa ligar/desligar a taxa de serviço (10%, decisão já fechada — o cálculo soma na
      hora), escolher a forma de pagamento (só registra, a cobrança em si é na maquininha
      InfinityPay, fora do sistema — outra decisão já fechada) e fechar a comanda; depois de
      fechada, a mesma tela vira um recibo somente leitura (subtotal, taxa, forma de pagamento,
      total, horário do fechamento). Testado ao vivo: cálculo do subtotal/total com e sem taxa,
      validação obrigando escolher forma de pagamento antes de fechar, fechamento com sucesso,
      recibo exibido corretamente, comanda física liberada de volta pro pool assim que fecha
- [x] **Fase 6 (Balcão/retirada e delivery) implementada e testada de ponta a ponta**, depois de
      confirmar com o usuário como cada tipo funciona (balcão: só nome do cliente, sem ficha
      numerada; delivery: nome, telefone, endereço e taxa de entrega). Migração
      `supabase/sql/008_fase6_balcao_delivery.sql`: novo tipo `tipo_atendimento` ('mesa'/'balcao'/
      'delivery') e coluna `comandas.tipo`; `mesa_numero` deixou de ser obrigatório (só mesa usa);
      colunas novas `cliente_nome`/`cliente_telefone`/`endereco_entrega`/`taxa_entrega`; constraint
      `comandas_dados_por_tipo` garante que cada tipo tem os campos certos preenchidos (não dá pra
      salvar uma comanda "mesa" sem mesa_numero, nem uma "delivery" sem endereço, etc.). A migração
      também limpou a comanda de teste órfã (mesa sem comanda física) que tinha ficado de um teste
      anterior à Fase 3 ter fechado o modelo. `src/pages/garcom/GarcomHome.jsx` ganhou um seletor de
      tipo de atendimento com campos condicionais; `ComandaGarcom.jsx`, `CozinhaHome.jsx`,
      `CaixaHome.jsx` e `FechamentoCaixa.jsx` mostram o cabeçalho certo pra cada tipo (mesa+ficha,
      ou nome do cliente); o fechamento no caixa soma a taxa de entrega ao total (fora da taxa de
      serviço de 10%, que incide só sobre os itens). **Bug real encontrado e corrigido durante o
      teste** (não é só da Fase 6): fechar uma comanda no caixa nunca atualizava o status dos itens
      dela — itens que ficaram "pendente"/"em preparo" continuavam aparecendo pra sempre na fila da
      cozinha mesmo depois da comanda fechada e paga. Corrigido em `CozinhaHome.jsx` trocando o
      `comandas(...)` do select por `comandas!inner(...)` e filtrando `.eq("comandas.status",
      "aberta")`. Testado ao vivo: abrir comanda de balcão e de delivery, lançar item, ver aparecer
      certo na cozinha, fechar no caixa com taxa de entrega somada corretamente ao total, e
      confirmar que a comanda fechada não fica mais "presa" na fila da cozinha
- [x] **Fase 7 (Estoque de insumos) implementada e testada de ponta a ponta**, depois de confirmar
      com o usuário o modelo (por insumo com receita por produto, baixa no momento em que o garçom
      lança o pedido — não quando a cozinha prepara). Migração
      `supabase/sql/009_fase7_estoque.sql`: tabelas `insumos` (nome, unidade **livre** — aceita
      "un", "kg", "g", "L" etc., `quantidade_estoque` e `estoque_minimo` como `numeric(10,3)`,
      então aceita casas decimais) e `produto_insumos` (a receita: quanto de cada insumo um
      produto consome por unidade vendida). A baixa é automática via **trigger no banco**
      (`aplicar_baixa_estoque`, `security definer`) disparado em qualquer INSERT/UPDATE
      (quantidade ou status)/DELETE em `comanda_itens` — cobre lançar item, aumentar/diminuir
      quantidade, excluir item e **cancelar item** (tratado como quantidade efetiva zero). Telas:
      `src/pages/gestao/InsumosAdmin.jsx` (CRUD de insumos + ajuste manual de estoque, com aviso
      visual quando abaixo do mínimo ou negativo) e `src/pages/gestao/ReceitasAdmin.jsx` +
      `ReceitaProdutoEditor.jsx` (monta a receita de cada produto). **Limitação conhecida e
      aceita:** a baixa sempre usa a receita *atual* do produto, não uma foto de como a receita
      estava no momento do pedido — então cancelar um item lançado antes de a receita existir (ou
      antes dela mudar) pode "devolver" estoque que nunca foi baixado. Isso não trava nada, só
      pode deixar o número levemente errado num caso raro de editar a receita com pedidos antigos
      ainda em aberto; não valia a pena adicionar a complexidade de guardar snapshot da receita por
      pedido pra um caso tão raro.
- [x] **Botão "Cancelar item" adicionado à comanda do garçom** (pedido do usuário, motivado por
      "tem como tirar um produto se for necessário"): antes só dava pra remover item enquanto
      "pendente"; agora dá pra cancelar em pendente/preparo/pronto (não depois de entregue), o que
      também devolve os insumos via o mesmo trigger de estoque.
- [x] **Todos os `window.confirm()` do projeto foram substituídos por um componente próprio**
      (`src/components/ConfirmButton.jsx`, dois cliques dentro da própria tela: "Excluir" →
      "Confirmar" + "Voltar"). Motivo: descobrimos durante o teste da Fase 7 que o navegador deste
      ambiente **não suporta diálogos nativos do JS** (`confirm`/`prompt` — o `prompt()` já tinha
      dado erro "not supported" lá na Fase 3; o `confirm()` falha silenciosamente, sem erro nenhum,
      só nunca aparece e a ação nunca é confirmada) — isso travava toda ação destrutiva do sistema
      (excluir categoria/produto/comanda física/insumo, cancelar item) tanto pra mim quanto pro
      usuário. **Regra geral pra daqui pra frente: nunca usar `window.confirm`/`window.prompt`
      neste projeto — sempre usar `ConfirmButton` ou um campo de formulário normal.**
- [x] **Fase 9 (Relatórios) implementada e testada de ponta a ponta**, com gráficos (a pedido do
      usuário — usei o skill de dataviz interno pra escolher forma/cor: barras em vez de
      pizza/rosca porque comparar comprimento é mais fácil que comparar ângulo, e a paleta
      categórica usada — azul/laranja/água/amarelo — é a ordem padrão validada do skill pra
      contraste e daltonismo, não cores escolhidas de olho). Não precisou de tabela nova nem
      migração — é tudo consulta em cima de `comandas` (`status = 'fechada'`) e `comanda_itens`
      (excluindo `cancelado`), agregado no próprio navegador (volume de dados de uma hamburgueria
      não justifica view/RPC no banco). Tela em `src/pages/gestao/RelatoriosAdmin.jsx`, rota
      `/gestao/administracao/relatorios`: filtro de período com atalhos (Hoje/7 dias/30 dias/Este
      mês) + datas customizadas; cards de resumo (faturamento, comandas fechadas, ticket médio);
      gráfico de barras verticais de faturamento por dia (`src/components/charts/VerticalBars.jsx`);
      gráficos de barras horizontais por forma de pagamento, por tipo de atendimento e ranking de
      produtos mais vendidos (`src/components/charts/BarList.jsx`, reutilizável). Testado ao vivo
      com dados reais de comandas fechadas nos testes anteriores — todos os totais (faturamento,
      por forma de pagamento, por tipo, ticket médio) conferidos batendo com a soma manual, e o
      atalho "Últimos 7 dias" preenchendo os dias vazios corretamente no gráfico
- [x] **Fase 8 (Impressão física) implementada com QZ Tray, testada até onde dava sem impressora
      real — e depois desfeita a pedido do usuário.** Antes de mexer, o usuário esclareceu que não
      existe uma pessoa fixa no caixa — todo pagamento é feito na mesa, pelo próprio garçom, no
      celular — o que já tinha exigido redesenhar a Fase 5 (ver abaixo). Depois de eu montar a
      integração com QZ Tray (biblioteca `qz-tray`, `src/lib/qzPrint.js`, recibo em ESC/POS,
      confirmado funcionando até o ponto de tentar conectar nas portas certas do QZ Tray e falhar
      graciosamente sem o programa instalado), o usuário decidiu **não imprimir por enquanto**: a
      plataforma é multi-restaurante e cada um teria uma impressora diferente pra configurar, o
      que não vale a pena resolver agora. **Removido**: pacote `qz-tray` (`npm uninstall qz-tray`)
      e o módulo `src/lib/qzPrint.js`. **No lugar, criei uma "notinha virtual"** —
      `src/components/Notinha.jsx`, um componente visual bonito (cabeçalho com gradiente
      azul/vermelho da marca, borda picotada imitando papel de cupom, itens com observação em
      destaque, total grande, forma de pagamento, data/hora) que o garçom mostra na tela do
      celular pro cliente ou lê os itens em voz alta. Esse componente é usado em dois lugares:
      direto na tela do garçom (`ComandaGarcom.jsx`) assim que a comanda é fechada, e na tela de
      consulta (`FechamentoCaixa.jsx`, acessível por `/caixa`, agora chamada de "Notinhas de hoje"
      em vez de "Imprimir notinhas" no link do topo — `AppLayout.jsx`). O texto "Excluir"/"Imprimir"
      em `CaixaHome.jsx` virou "Ver notinha". **Continua tudo em vigor da mudança anterior**: o
      fechamento (taxa de serviço + forma de pagamento) acontece na tela do garçom, na mesa; o
      papel **garçom** continua com acesso a `/caixa` (útil agora pra *ver* notinhas antigas, não
      mais pra imprimir — e como não depende de programa nenhum no computador, funciona de
      qualquer aparelho, celular incluso). Se algum dia for necessário reativar impressão física
      pra um restaurante específico, isso vira um trabalho novo — o código do QZ Tray não ficou
      guardado como feature flag, foi removido de verdade para não deixar código morto.

- [x] **Deploy em produção (site no ar).** Fluxo: `git init` neste projeto (era pasta solta,
      nunca tinha sido versionada), criei `.gitignore` (baseado no projeto irmão db-agencia, mais
      a entrada extra `supabase/.temp/` — esse cache do Supabase CLI guarda a connection string do
      pooler do banco, então **nunca pode ir pro git**; cheguei a dar `git add -A` sem querer e ela
      ficou staged, percebi antes de commitar e tirei com `git rm -r --cached`). Commit inicial,
      push pro GitHub (`contatotrmktdigital-stack/Thiro.pedido`), import no Vercel (time "Thiro",
      projeto `thiro-pedido`) com as env vars `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`. Criei
      `vercel.json` com rewrite `"/(.*)" → "/index.html"` — sem isso as rotas do React Router (tipo
      `/garcom`, `/cozinha`) dão 404 ao recarregar a página ou acessar direto pela URL, porque o
      Vercel por padrão só serve arquivos estáticos existentes.
      **Bug sério pós-deploy: login em produção falhava** com "E-mail ou senha incorretos" mesmo
      com credenciais corretas (confirmado testando a API direto). Causa real: a chave salva em
      `VITE_SUPABASE_ANON_KEY` estava no formato novo "publishable key" (`sb_publishable_...`), que
      nesse projeto Supabase específico retornava 401 "Invalid API key" nas requisições feitas pelo
      bundle de produção (visto no Network tab do navegador). **Fix**: trocar pela chave clássica
      formato JWT (`eyJ...`, em Project Settings → API → o campo "anon public" legado, não o
      "publishable" novo) — atualizado tanto no `.env` local quanto na env var do Vercel, com
      **redeploy manual** depois (Vite grava as `VITE_*` dentro do bundle na hora do build, então só
      trocar a env var no painel não basta — precisa rodar o build de novo). Regra gravada:
      **sempre usar a anon key no formato JWT antigo, nunca a `sb_publishable_...`, neste projeto.**
      Durante essa investigação apareceu também outro problema separado: o link de recuperação de
      senha do Supabase abria em `localhost` (ERR_CONNECTION_REFUSED) em vez do domínio de produção
      — causa: **Authentication → URL Configuration → Site URL/Redirect URLs** ainda apontava pra
      `localhost`; corrigido apontando para `https://thiro-pedido.vercel.app`.
      **Pendência de limpeza**: durante o troubleshooting o usuário criou vários usuários
      super_admin de teste extras tentando contornar o que na real era o bug da API key — só
      `600e5580-5d98-4f7d-8ba6-83a00970d428` (`thiagor.oliveira.profissional@gmail.com`) está em
      uso; os outros (`22f21f8b-29fe-4b57-ab01-9857abceb9af`, `87ddcbc5-27aa-41b1-849b-a26c15a1a1a1`,
      `b2c1f019-93e5-4851-ac92-de72e4f2197f`, `7e00c6dd-96f8-4fa8-a65c-aa63df2799dd`) ficaram órfãos
      no banco (tabela `profiles` + Auth) e podem ser apagados quando sobrar tempo.
      **Site no ar, confirmado funcionando**: https://thiro-pedido.vercel.app — o usuário logou com
      sucesso e eu confirmei de forma independente vendo o Dashboard do Super Admin.

- [x] **Limpeza dos dados de teste (reinício do sistema).** O usuário pediu pra "reiniciar o
      sistema e tirar os testes" antes de começar a usar de verdade. Consultamos
      `public.restaurants` e havia só um registro, o "restaurante teste"
      (`ea8c14dc-8969-46d2-b806-6be63857a74b`, criado em 2026-08-17). Apagado via SQL Editor:
      `delete from public.restaurants where id = 'ea8c14dc-8969-46d2-b806-6be63857a74b';` — como
      toda tabela do sistema tem `restaurant_id ... on delete cascade`, isso já apagou sozinho tudo
      que pertencia a esse restaurante (cardápio, comandas físicas, comandas, itens, insumos/
      receitas, notinhas e os logins de equipe daquele restaurante). Confirmado no site em produção:
      a tela do super admin mostra "Nenhum restaurante cadastrado ainda." Sistema pronto, limpo, pra
      o usuário cadastrar o restaurante real da hamburgueria quando quiser.
      **Nota**: isso não apagou os logins de super_admin órfãos (ver pendência de limpeza acima) —
      são contas do `auth.users`/`profiles` sem `restaurant_id`, não afetadas pelo cascade.
      **Atualização**: esses órfãos (e mais um que sobrou dessa própria limpeza) foram apagados
      depois, junto com a Identidade Visual — ver item abaixo. Pendência encerrada.

- [x] **Identidade visual por restaurante (diferencial pós-lançamento).** Pedido do usuário: cada
      restaurante poder personalizar a aparência do app (logo, cor principal, imagem de fundo,
      nome/ícone na aba do navegador), configurável tanto por ele mesmo (gestão) quanto pelo super
      admin. Campos novos e opcionais em `restaurants` — `logo_url`, `cor_primaria`,
      `background_url` (migração `supabase/sql/010_identidade_visual.sql`, já aplicada em
      produção); restaurante sem nada preenchido continua com a aparência padrão da Thiro, então
      nada quebrou pros restaurantes existentes.
      **Como funciona**: bucket público `restaurant-assets` no Supabase Storage, um arquivo fixo
      por tipo (`{restaurant_id}/logo` e `{restaurant_id}/background`, sem extensão no nome —
      o `contentType` é gravado na hora do upload, então não precisa) com upload em cima do
      anterior (`upsert`) — assim não sobra arquivo órfão quando o restaurante troca a imagem.
      RLS do Storage: leitura pública (é só imagem de marca, não é dado sensível), escrita restrita
      à pasta do próprio restaurante (gestão) ou ao super_admin.
      **Aplicação do tema**: `src/lib/theme.js` converte a cor escolhida (um hex só) em HSL e gera
      as 4 variações que o CSS já usa (`--color-blue-900/700/600/100`), sempre travando a
      luminosidade num teto escuro (L 22–48%) e um piso de saturação — assim qualquer cor que o
      restaurante escolher continua com contraste seguro pro texto branco do cabeçalho, sem
      precisar validar cor por cor. `AppLayout.jsx` aplica essas variáveis como inline style no
      `.app-shell` (cascata automática pro app inteiro), troca o ícone "TP" pela logo quando
      existe, aplica a imagem de fundo com um overlay claro por cima (pra não atrapalhar a
      leitura dos cards) e atualiza `document.title` + o favicon (`<link rel="icon">`) pelo nome/
      logo do restaurante.
      **Onde configurar**: gestão em Área de administração → "Identidade visual"
      (`/gestao/administracao/identidade-visual`); super admin em "Personalizar" na lista de
      restaurantes do painel (`/superadmin/restaurantes/:id/visual`) — os dois usam o mesmo
      componente reaproveitado, `src/components/IdentidadeVisualForm.jsx`.
      **Testado de ponta a ponta** com um restaurante de teste temporário (criado, testado cor +
      logo + fundo + favicon/aba, confirmado tudo salvando certo no banco e no Storage, depois
      apagado — incluindo os arquivos do Storage, que precisam ser removidos pela API de Storage,
      não por SQL direto: o Supabase bloqueia `delete` direto em `storage.objects` de propósito).
      Nessa limpeza final também apagamos os logins órfãos que tinham sobrado do troubleshooting de
      login em produção (ver item acima) — banco 100% limpo de novo.
      **Publicado em produção** — commit `4bea442`, enviado com autorização do usuário.
      Depois disso o usuário testou sozinho em produção (criou dois restaurantes de teste,
      "Teste" e "Thiro") e pediu pra zerar de novo — realizado por SQL manual como das vezes
      anteriores.

- [x] **Super admin ver o e-mail do restaurante e apagar de vez (não só desativar).** Pedido
      direto do usuário, pra não precisar me chamar toda vez que quiser zerar um teste. Primeira
      versão que tentei usava uma Edge Function (`delete-restaurant`) pra também apagar os logins
      da equipe — mas isso exige deploy manual pelo Supabase Dashboard (Edge Functions → Via
      Editor → colar código → Deploy), e o usuário achou complicado demais e pediu pra simplificar.
      **Solução final, só com SQL** (`supabase/sql/011_restaurante_email_e_delete.sql`, já aplicada
      em produção e publicada no commit `3dfd225`):
      - Campo novo `restaurants.owner_email`, preenchido na hora de criar o restaurante
        (`SuperAdminDashboard.jsx`), mostrado como coluna na listagem.
      - Função `public.delete_restaurant(p_restaurant_id uuid)`, `security definer`, que só roda
        se `is_super_admin()` for verdadeiro: apaga primeiro os logins (`auth.users`) de toda a
        equipe daquele restaurante (a cascata do banco não alcança `auth.users`, só as tabelas
        `public`), depois apaga o restaurante (cascata cuida do resto — cardápio, comandas,
        estoque, identidade visual etc.). Chamada do frontend via `supabase.rpc("delete_restaurant",
        ...)`, sem precisar de Edge Function nem de chave de serviço no navegador.
      - Botão "Apagar" ao lado de "Desativar" na listagem do super admin, com confirmação em duas
        etapas (`ConfirmButton`).
      **Limitação aceita conscientemente**: essa função não apaga os arquivos de logo/fundo no
      Storage (bucket `restaurant-assets`) — ficam órfãos lá se o restaurante tinha identidade
      visual configurada. Apagar do Storage por SQL é bloqueado pelo Supabase de propósito
      (`storage.protect_delete()`), só dá pela API de Storage — o que voltaria a exigir código
      rodando com mais permissão. Decisão: aceitar esse resíduo pequeno (só arquivos de imagem,
      não aparecem em lugar nenhum do app) em troca de manter a solução simples de aplicar.
      **Publicado em produção**, commit `3dfd225`.

- [x] **Abrir comanda escaneando QR code (opcional, além da forma manual).** Ideia do usuário:
      colar um QR fixo em cada ficha de comanda física, gerado no momento em que a gestão cadastra
      a comanda no sistema, pra abrir na hora sem precisar escolher numa lista.
      **Decisão de design**: perguntei se o scan seria pela câmera comum do celular (o QR aponta
      pra um link do site) ou por um botão de escanear dentro do app (exigiria pedir permissão de
      câmera e uma lib de leitura, com mais risco de não funcionar direito no iPhone) — o usuário
      escolheu a câmera comum, que é a solução mais simples e funciona igual em qualquer celular
      sem exigir nenhuma biblioteca de leitura de QR.
      **Como funciona**: o QR (gerado com a lib `qrcode`, 100% no navegador, sem serviço externo)
      aponta pra `/garcom/abrir/{comanda_fisica_id}`. Essa tela nova
      (`src/pages/garcom/AbrirComandaPorQR.jsx`) verifica se já existe uma comanda aberta pra
      aquela ficha — se sim, pula direto pra ela; se não, pede só o número da mesa (o resto já é
      fixo: a comanda física escaneada) e cria a comanda, igual ao fluxo manual. Gerar/imprimir o
      QR fica em Área de administração → "Comandas físicas" → "Ver QR" em cada comanda (rótulo
      pra colar na ficha física, com botão de imprimir usando CSS de impressão puro, sem nenhuma
      biblioteca).
      **Importante**: isso não substitui nada — o fluxo manual de abrir comanda em `/garcom`
      (escolher tipo de atendimento + comanda física numa lista) continua exatamente como estava,
      porque o usuário avisou que ainda não vai usar QR code por enquanto. `GarcomHome.jsx` não foi
      tocado nessa mudança; o QR é só um atalho novo por cima, pra usar quando quiserem.
      Não precisou de nenhum SQL novo — só reaproveita `comandas_fisicas`/`comandas` e as RLS que
      já existiam.

- [x] **Cadastro de funcionário só com nome, sem inventar e-mail.** Pedido do usuário: "na hora de
      cadastrar garçons e outros funcionários tem como ser apenas o nome em vez de um email".
      O Supabase Auth exige um e-mail por baixo dos panos (não tem como tirar isso), então a
      solução foi gerar esse e-mail automaticamente, sem a gestão nunca precisar ver ou pensar
      nele: `src/lib/staffLogin.js` monta um nome de usuário sugerido a partir do nome digitado
      (`joao` → `joao.{slug-do-restaurante}`, com o slug do restaurante embutido porque o e-mail
      técnico por trás precisa ser único em toda a plataforma, não só dentro de um restaurante) e
      usa isso como e-mail interno (`{usuario}@equipe.thiropedido.app`, um domínio que nunca
      recebe e-mail de verdade, só existe pro Supabase aceitar o formato). O campo "Nome de
      usuário" em `UsuariosAdmin.jsx` vem pré-preenchido com essa sugestão mas pode ser editado
      livremente antes de criar o login.
      **Login continua funcionando dos dois jeitos**: `Login.jsx` aceita tanto um e-mail de
      verdade (o que a gestão/super admin já usavam antes dessa mudança, sem precisar recriar
      nada) quanto um nome de usuário de funcionário — se o texto digitado tem "@", trata como
      e-mail; senão, completa com o domínio interno (`toLoginEmail()` em `staffLogin.js`). Essa
      mudança só vale pro que gestão cadastra em Área de administração → Usuários (garçom,
      cozinha, caixa, ou outro login de gestão); o e-mail do PRIMEIRO login de gestão de cada
      restaurante (criado pelo super admin ao cadastrar o restaurante) continua pedindo e-mail de
      verdade — é o "dono" da conta, faz sentido continuar com e-mail real.
      **Não testado ao vivo por mim** (não tenho como logar sem senha pra validar o fluxo de
      ponta a ponta) — build passou e as funções puras (`slugifyUsername`, `toLoginEmail`) foram
      testadas isoladamente, mas pedir pro usuário criar um funcionário de teste e logar com o
      usuário gerado depois do deploy é importante antes de considerar 100% validado.
      **Atualização — bug real encontrado no teste em produção**: o usuário testou no cliente de
      verdade ("Dil's Burguer", já cadastrado e funcionando) e tentou criar um funcionário
      ("carlos", Cozinha) com senha "0000" (4 dígitos) — deu erro genérico "Edge Function returned
      a non-2xx status code". Causa real: senha menor que 6 caracteres (exigido pelo
      `create-user`), mas a mensagem de erro de verdade nunca chegava na tela porque o
      `supabase-js` só expõe um texto genérico em `fnError.message` quando uma Edge Function
      retorna erro — a mensagem real fica dentro do corpo da resposta HTTP
      (`fnError.context.json()`). Corrigido em duas frentes: `src/lib/functionError.js` (novo,
      função `readFunctionErrorMessage` que lê a mensagem de verdade) usado tanto em
      `UsuariosAdmin.jsx` quanto em `SuperAdminDashboard.jsx`; e validação da senha (mínimo 6
      caracteres) no cliente ANTES de chamar a função, pra nem deixar tentar com senha curta.
      Aproveitei pra corrigir de brinde um bug latente relacionado em
      `SuperAdminDashboard.jsx`: se o login de gestão falhasse ao criar um restaurante novo, o
      restaurante já tinha sido inserido e ficava órfão (sem login nenhum) — agora desfaz
      automaticamente chamando `delete_restaurant` nesse caso.

## Próximos passos imediatos (nesta ordem)

1. **Todas as 9 fases planejadas do sistema estão implementadas e testadas de ponta a ponta**,
   incluindo a Fase 8 — só que com notinha virtual na tela em vez de impressão física, por decisão
   do usuário (ver acima). Não há mais nenhuma fase grande pendente do roteiro original.
2. **Site já está no ar em produção** (https://thiro-pedido.vercel.app, ver detalhes acima) e **os
   dados de teste já foram apagados** — o sistema está zerado, pronto pro cadastro real.
3. **Identidade visual por restaurante e "apagar restaurante de vez" já estão publicados em
   produção** (ver acima). Banco zerado de novo depois dos testes do usuário.
4. **Lição aprendida**: o usuário prefere soluções só com SQL Editor a coisas que exigem deploy
   manual (Edge Functions pelo Dashboard) — ver `[[feedback_sql_sobre_edge_function]]` se essa
   memória existir, ou considerar esse padrão ao propor novas funcionalidades administrativas.
5. **O restaurante real já está cadastrado e em uso**: "Dil's Burguer" (não é mais teste), gestão
   é o Adilson. Cardápio completo já cadastrado via SQL (ver item abaixo). Cuidado redobrado a
   partir de agora com qualquer SQL de `delete`/limpeza — não é mais ambiente de teste.
6. Depois disso, resta só polimento/ajustes e novos diferenciais conforme o usuário for pedindo —
   não há mais fases grandes no roteiro original

- [x] **Cardápio do Dil's Burguer cadastrado via SQL** (`supabase/sql/012_cardapio_dils_burguer.sql`)
      — 8 categorias, 65 produtos, extraídos de uma imagem do cardápio que o usuário mandou. O
      script busca o restaurante pelo nome (`ilike '%Dil%Burg%'`) em vez de precisar do ID.
      **Armadilha que aconteceu na prática**: rodei o script, confirmei 8/65, mas depois o usuário
      testou e "não aparecia" no site — o restaurante tinha sido apagado/recriado em algum momento
      entre uma coisa e outra (mesmo nome, só que ID novo por trás), e como tudo é ligado por
      `restaurant_id` com cascade, o cardápio antigo sumiu junto com o restaurante antigo. Resolvido
      rodando o mesmo script de novo (idempotente o suficiente pra isso, já que busca pelo nome
      atual). **Lição**: depois de qualquer carga de dados por SQL, se o usuário disser "não
      apareceu", a explicação mais provável não é cache — é verificar se o `restaurant_id` que
      recebeu os dados ainda é o mesmo que o usuário está usando agora (`select restaurant_id from
      profiles where full_name = '...'` compara com o que o SQL de carga usou).

- [ ] **Abrir comanda aproximando um cartão NFC — cogitado e descartado.** Ideia do usuário:
      reaproveitar cartões de crédito/hotel antigos como "chave" pra abrir a comanda. Expliquei
      antes de implementar que isso só funciona em Android no Chrome (Web NFC não existe no
      iPhone/Safari — limitação da Apple, sem solução) e que cartão de crédito de verdade pode nem
      reagir (chip fechado pra pagamento). O usuário topou mesmo assim (coexistindo com QR/manual,
      sem substituir nada) e cheguei a implementar por completo (`src/lib/webNfc.js`, botão em
      `ComandasFisicasAdmin.jsx`/`GarcomHome.jsx`, migração com `comandas_fisicas.nfc_uid`) — mas
      antes de rodar o SQL ou publicar, o usuário decidiu não seguir ("deixa quieto essa ideia
      melhor só o qr code mesmo"). **Revertido por completo**: os dois arquivos `.jsx` voltaram ao
      estado anterior (`git checkout`), `src/lib/webNfc.js` e a migração `013_nfc_comandas.sql`
      foram apagados antes de qualquer commit — nada disso chegou a ir pro banco de produção nem
      pro GitHub. Só fica este registro pra não propor de novo sem necessidade.

- [x] **Separar a taxa de serviço (10%) do faturamento — "Caixinha da equipe".** Pedido do
      usuário, já com o Dil's Burguer em uso real: hoje a taxa de serviço cobrada na mesa entra
      misturada no `valor_total` da comanda, e por isso contava como faturamento normal do
      estabelecimento nos Relatórios — mas esse dinheiro é dos garçons, não da casa. Expliquei o
      comportamento atual antes de mexer (pedido explícito do usuário) e perguntei se ele queria
      só o total geral da caixinha por período ou também o detalhe por garçom — escolheu só o
      total geral por enquanto.
      **O que mudou**: campo novo `comandas.valor_taxa_servico` (migração
      `supabase/sql/014_caixinha_garcons.sql`), calculado e gravado no momento do fechamento em
      `ComandaGarcom.jsx` (`subtotal * 0.1` quando a taxa está ligada, `0` quando não está) — sem
      mexer no `valor_total` em si (continua sendo o total real cobrado do cliente, usado pro
      caixa/notinha). Em `RelatoriosAdmin.jsx`, todo "Faturamento" (total, por dia, por forma de
      pagamento, por tipo de atendimento) agora é `valor_total - valor_taxa_servico`, com uma nota
      visível na tela avisando disso. Nova tela **"Caixinha da equipe"**
      (`src/pages/gestao/CaixinhaAdmin.jsx`, rota `/gestao/administracao/caixinha`, card próprio em
      Área de administração) mostra só o total acumulado da taxa no período escolhido (mesmo
      seletor de período hoje/7 dias/30 dias/mês/personalizado) — sem quebrar por garçom por
      decisão do usuário. Extraí os helpers de período (`hojeString`/`diasAtras`/`inicioDoMes`) pra
      `src/lib/dateRanges.js`, reaproveitados pelas duas telas.
      **Dados antigos**: como o histórico de comandas do Dil's Burguer tinha acabado de ser zerado
      (pedido anterior do usuário, restaurante saindo de fase de teste), não havia nada pra
      corrigir retroativamente — a separação vale a partir de agora, pra frente.

- [x] **Gestão também lança pedidos + pode remover item já entregue.** Dois pedidos do usuário:
      1) a gestão poder fazer pedidos igual o garçom — já era **tecnicamente permitido** desde
      sempre (as rotas `/garcom`, `/garcom/comanda/:id` e as RLS de `comanda_itens` já incluíam
      `gestao` no papel liberado), só faltava um **link visível** pra chegar lá — adicionado em
      `GestaoHome.jsx` ("Fazer pedido (como garçom)"). 2) poder cancelar/remover um item da
      comanda mesmo depois de já marcado "Entregue" — hoje isso também já era permitido pelo
      banco (RLS de `comanda_itens_update`/`delete` não olha o status do ITEM, só que a comanda
      esteja `aberta`), só a **tela** que escondia o botão de cancelar assim que o item virava
      "Entregue". Deixei esse botão extra ("Remover da conta") aparecer **só pra gestão**
      (`profile.role === 'gestao'`) quando o item está entregue — garçom continua sem essa opção
      de propósito, pra não poder apagar um item já servido por conta própria; só a gestão tem
      essa autoridade. Nenhum SQL novo, nenhuma RLS nova — as duas coisas já existiam no banco,
      só faltava a tela deixar usar.

- [x] **QR code Pix com o valor certo, direto no fechamento da comanda.** Pedido do usuário:
      gerar o Pix "na conta bancária da hamburgueria com o valor da compra", dentro do próprio
      app do garçom. Pesquisei a API da InfinitePay (que o usuário usa) — ela tem confirmação
      automática de pagamento via webhook, mas isso exige um "link de checkout" hospedado por
      eles e uma Edge Function só pra receber o aviso (não tem como um site estático receber um
      aviso de fora sem isso). Expliquei a troca antes de implementar; o usuário decidiu não
      seguir com a InfinitePay e pediu só o **QR code Pix "Copia e Cola" simples**, sem
      confirmação automática (o garçom confere visualmente que o cliente pagou, como já era feito
      antes com qualquer forma de pagamento).
      **Como funciona**: `src/lib/pix.js` monta o payload no formato oficial do Banco Central
      (EMV/BR Code — campos TLV + checksum CRC16) inteiramente no navegador, sem nenhum serviço
      externo. **Validei a implementação byte a byte contra o exemplo oficial do manual do Banco
      Central** (o mesmo payload, o mesmo CRC) antes de usar — não é algo que dava pra arriscar
      errado, já que um Pix mal formado simplesmente não funciona no banco do cliente. Campos
      novos `restaurants.chave_pix` e `restaurants.pix_cidade` (migração
      `supabase/sql/015_pix.sql`), configuráveis pela gestão em Área de administração →
      "Pagamento Pix" (`PagamentoPixAdmin.jsx`). Em `ComandaGarcom.jsx`, ao escolher "Pix" como
      forma de pagamento no fechamento, aparece na hora um QR code (`PixQrCode.jsx`, usa a lib
      `qrcode` já instalada) com o valor exato a cobrar — usa o id da própria comanda como txid,
      pra ajudar a gestão a conferir depois no extrato do banco qual Pix é de qual comanda, mesmo
      sem confirmação automática.
      **Se um dia quiserem a confirmação automática de verdade**: fica documentado aqui que a
      InfinitePay suporta via API de Checkout Integrado (`POST
      https://api.checkout.infinitepay.io/links`, com `handle`/`webhook_url`/`order_nsu`) — só
      precisa aceitar que o cliente finaliza numa página de checkout da InfinitePay (não um QR
      100% dentro do nosso app) e que se crie uma Edge Function pra receber o webhook.
      **Bug real encontrado no primeiro teste**: o usuário cadastrou o telefone
      (`67999014777`) como chave, e o banco do cliente acusou "chave inexistente" — causa: chave
      Pix do tipo telefone precisa do código do país na frente (`+55...`), sem isso o DICT do
      Banco Central não encontra. Corrigido em duas frentes: 1) migração
      `supabase/sql/016_pix_tipo_chave.sql` já ajusta a chave existente do Dil's Burguer pra
      `+5567999014777` e adiciona a coluna `tipo_chave_pix`; 2) `PagamentoPixAdmin.jsx` agora
      pergunta o **tipo da chave** (CPF/CNPJ/e-mail/telefone/aleatória) e
      `formatarChavePix()` (`src/lib/pix.js`) formata sozinho — telefone sempre vira `+55...`
      (aceita com ou sem formatação/código do país já digitado), CPF/CNPJ tira pontuação — pra
      esse erro específico nunca mais acontecer com nenhum restaurante novo.

- [x] **Apagar comanda fechada errada + confirmar forma de pagamento antes de fechar.** Dois
      pedidos do usuário depois do primeiro uso real do Pix: 1) numa comanda de teste ele apertou
      "Dinheiro" quando era Pix, sem querer, e não tinha como corrigir — a gestão precisa poder
      apagar uma comanda fechada errada e ver o valor sumir do faturamento na hora; 2) pra não
      repetir esse erro, quis um aviso de confirmação antes de fechar, mostrando bem visível qual
      forma de pagamento foi selecionada, com a opção de confirmar ou trocar.
      **Apagar comanda**: não existia NENHUMA política de RLS de `delete` em `comandas` até agora
      (só criar/editar) — criada em `supabase/sql/017_apagar_comanda.sql`, só pra `gestao` e só do
      próprio restaurante. Em `RelatoriosAdmin.jsx`, nova tabela "Comandas fechadas no período"
      (data/hora, identificação da comanda, forma de pagamento, valor) com botão "Apagar"
      (`ConfirmButton`) em cada linha — como todos os totais/gráficos já eram calculados ao vivo a
      partir do array de comandas carregado, apagar uma e recarregar já corrige tudo sozinho
      (faturamento, por dia, por forma de pagamento, produtos mais vendidos).
      **Confirmação antes de fechar**: em `ComandaGarcom.jsx`, o botão "Fechar comanda" agora abre
      um cartão de confirmação em vermelho mostrando bem grande a forma de pagamento escolhida,
      com dois botões — "Confirmar pagamento" (fecha de verdade) ou "Trocar forma de pagamento"
      (volta pro seletor, sem fechar nada). Trocar a forma de pagamento no seletor também reseta
      essa confirmação automaticamente, pra nunca confirmar em cima de uma escolha antiga.

- [x] **Cinco ajustes de uso real, todos no mesmo pedido — nenhum precisou de SQL.** Pedi pra
      explicar o plano antes de mexer (o usuário topou todos, só corrigindo o critério do
      histórico: por data de lançamento, não de pagamento). Nenhuma mudança de banco — só telas.
      1. **Cozinha não perde pedido quando a comanda fecha primeiro**: achei a causa exata —
         `CozinhaHome.jsx` filtrava itens por `comandas.status = 'aberta'`, então fechar a conta
         (cliente pagando antes da cozinha terminar) fazia o pedido sumir da tela da cozinha na
         hora. Tirado esse filtro; agora o item só sai da lista quando ELE MESMO chega em
         pendente/preparo→pronto/entregue, independente do status da comanda.
      2. **Histórico de pedidos** (`HistoricoPedidosAdmin.jsx`, rota
         `/gestao/administracao/historico`): lista cada item lançado no período (mesmo seletor de
         datas dos Relatórios), filtrando por `comanda_itens.created_at` — aparece mesmo se a
         comanda ainda não foi fechada/paga. É um log operacional do que foi pedido, diferente dos
         Relatórios (que só mostram dados de comandas já fechadas).
      3. **Menu lateral de categorias na tela do garçom** (`ComandaGarcom.jsx`): antes, todas as
         categorias apareciam empilhadas com todos os produtos ao mesmo tempo (rolagem longa).
         Agora é um menu lateral (`.categoria-sidebar` no `App.css`) com só os nomes das
         categorias; clicar numa mostra só os produtos dela ao lado (`.produtos-area`). Escolhe a
         primeira categoria sozinho ao abrir.
      4. **Trocar entre "Fazer pedido" e "Administração" sem sair da tela**: dois links fixos no
         topo (`AppLayout.jsx`), visíveis só pra quem é `gestao`, em qualquer tela do sistema —
         não precisa mais voltar pra tela inicial pra trocar de área.
      5. **Pedido só vai pra cozinha depois de confirmado** — a mudança mais estrutural das cinco.
         Antes, cada clique num item do cardápio já gravava na hora em `comanda_itens` (a cozinha
         via na hora). Agora `handleAddProduto` só mexe num estado local (`carrinho`, um array na
         tela, nada no banco) — clicar só acumula numa lista "Itens a enviar", com +/- pra ajustar
         quantidade, tudo local. Só quando clica em **"Enviar para a cozinha"** é que um
         `insert` em lote grava tudo de uma vez em `comanda_itens`, e SÓ AÍ a cozinha vê (via
         Realtime, como já era). Itens já enviados antes continuam com o fluxo de sempre
         (cancelar/marcar entregue). Adicionei uma trava: se sobrar item no carrinho sem enviar, o
         botão "Fechar comanda" some e aparece um aviso — não dá pra fechar a conta com pedido
         ainda preso na lista local sem a cozinha nunca ter visto.

- [x] **Menu lateral de categorias mais estiloso.** Depois de testar o item 3 acima, o usuário
      pediu um visual mais trabalhado. Adicionado: `src/lib/categoriaEmoji.js` adivinha um emoji
      pra cada categoria a partir do nome (palavras-chave tipo "hambúrguer"→🍔, "bebida"→🥤,
      "sobremesa"→🍰 etc., com prato genérico 🍽️ de fallback), contador de quantos itens tem em
      cada categoria, e a categoria ativa ganhou destaque com gradiente + sombra + leve zoom (CSS
      só, em `App.css`). O menu agora também fica "grudado" (`position: sticky`) enquanto rola a
      lista de produtos. Segue usando as variáveis de cor do tema (`--color-blue-700/900`), então
      já respeita a identidade visual de cada restaurante automaticamente.

- [x] **Busca de produto no lugar da observação prévia + pop-up de observação ao clicar.** O
      campo de "Observação" que ficava acima do cardápio (preenchido ANTES de clicar no produto —
      uma UX confusa, fácil de esquecer de limpar) virou um campo de **busca**: digitando, filtra
      produtos pelo nome em TODAS as categorias de uma vez (`produtos.filter(nome.includes(busca))`),
      sem precisar saber em qual categoria o item está — some a busca, volta o menu lateral normal.
      A observação em si agora é perguntada num **pop-up** (`.modal-backdrop`/`.modal-card`, CSS
      novo em `App.css` — primeiro uso de modal no projeto) que abre ao clicar em qualquer produto
      (do menu normal ou da busca), mostrando nome/preço, um campo de observação opcional, e os
      botões "Confirmar e adicionar ao carrinho" / "Cancelar". Só depois de confirmar no pop-up é
      que o item entra na lista local "Itens a enviar" — mantém o comportamento do item anterior
      (nada vai pro banco/cozinha até clicar em "Enviar para a cozinha").

- [x] **Atualização do cardápio do Dil's Burguer (preços e categorias novas).** O usuário mandou
      a lista atualizada do cardápio real (categorias e preços novos — ex: os "Smash" viraram
      categoria própria, entraram "Kids/Mini" e "Drinks & Doses" juntos). Como os nomes/categorias
      mudaram bastante em relação ao cardápio anterior, em vez de tentar casar item por item, o
      script `supabase/sql/018_atualizar_cardapio_dils_burguer.sql` apaga as categorias/produtos
      atuais do restaurante (`delete from categorias where restaurant_id = ...`, cascata apaga os
      produtos) e recadastra tudo do zero: 9 categorias, 71 produtos. Pedidos já lançados no
      histórico/relatórios não são afetados (guardam nome/preço da venda, não dependem do produto
      continuar existindo). Rodado pelo usuário no SQL Editor do Supabase e testado — confirmado
      funcionando.

- [x] **Investigação: comanda fechada continuava em "Comandas em atendimento"; cozinha às vezes
      não avança pedido.** O usuário suspeitou que o ajuste anterior (cozinha não perder pedido
      quando a comanda fecha antes de terminar) tinha quebrado o fechamento de comanda. Conferido
      pelo histórico do git: aquele ajuste só mexeu em `CozinhaHome.jsx` (a consulta de itens),
      não tocou em `GarcomHome.jsx`/`CaixaHome.jsx` nem na política de segurança de `comandas` —
      então não foi ele que causou isso. Diagnóstico feito via SQL direto no Supabase: contas de
      cozinha/garçom/gestão do restaurante com cargo e `restaurant_id` corretos (não é problema de
      permissão claramente errada); mas os itens ficaram inconsistentes — alguns avançaram de
      status normalmente, outros (ex: um "Abacaxi" antigo) continuaram "pendente" mesmo depois de
      clicado. Como não dá pra reproduzir ao vivo (sem sessão autenticada no ambiente do
      assistente) e os dados de teste já estavam bagunçados, a saída foi: (1) tornar o fechamento
      de comanda à prova de falha silenciosa — `handleFecharComanda` em `ComandaGarcom.jsx` agora
      usa `.select("id")` depois do `.update(...)` e, se vier 0 linhas alteradas (o que aconteceria
      se uma política de segurança bloqueasse a gravação sem gerar erro), mostra um aviso claro em
      vez de deixar a tela seguir como se tivesse dado certo — assim, se acontecer de novo, fica
      visível na hora, em vez de exigir investigação por SQL depois; (2)
      `supabase/sql/019_limpar_fila_cozinha_dils_burguer.sql` apaga só os itens "pendente"/"preparo"
      (fila atual da cozinha) do Dil's Burguer pra zerar a bagunça de testes, sem mexer em itens já
      entregues/cancelados (esses continuam valendo pro Histórico e Relatórios) nem nas comandas
      em si. Se o sintoma voltar a acontecer depois da fila limpa, o aviso novo na tela do garçom
      vai ajudar a apontar exatamente quando e onde a gravação falha.

- [x] **Causa raiz encontrada: RLS bloqueava a cozinha de avançar item de comanda já fechada.**
      Testando com um item de nome único ("fechador de comanda"), ficou claro que itens de
      comandas "abertas" avançavam de status normalmente, mas itens de comandas "fechadas" NUNCA
      avançavam (0 linhas alteradas, sem erro — o aviso do item anterior ainda não cobria esse
      caso porque é outra tabela/tela). Causa: a política `comanda_itens_update`, criada em
      `007_fase5_caixa.sql` (Fase 5 — Caixa), só permitia atualizar um item enquanto
      `comandas.status = 'aberta'`, **pra qualquer papel, inclusive cozinha**. O ajuste anterior
      (cozinha continuar vendo o pedido na tela mesmo com a comanda fechada) resolveu só a
      exibição — a gravação do avanço de status continuava travada por essa política antiga, sem
      dar erro visível (é assim que o Postgres se comporta quando RLS barra a atualização: 0
      linhas afetadas, sem exceção). Corrigido em
      `supabase/sql/020_fix_cozinha_atualizar_item_comanda_fechada.sql`: agora a cozinha pode
      atualizar o status do item mesmo com a comanda já fechada; garçom/gestão continuam só
      podendo mexer nos itens enquanto a comanda está aberta (protege uma conta já fechada/paga de
      ser alterada por engano).

- [x] **"Valor avulso" no fechamento da comanda.** O garçom pode somar um valor manual na conta
      (com descrição opcional, ex: "item fora do cardápio") — nome escolhido pelo usuário. Fica
      no fim do card "Fechar comanda" em `ComandaGarcom.jsx` (campos Valor + Descrição + botão
      "Adicionar à conta"). Sem migração nova: grava uma linha normal em `comanda_itens`
      (`produto_id` nulo, `nome_produto = "Valor avulso"`, quantidade 1, descrição em
      `observacao`) já com `status = 'entregue'` — assim NÃO aparece na fila da cozinha (que só
      mostra pendente/preparo), não mexe em estoque (sem produto) e entra sozinho no subtotal,
      taxa de serviço de 10%, notinha, relatórios e histórico. Como pode ser digitado errado,
      qualquer garçom (não só gestão) consegue "Remover valor avulso" enquanto a comanda está
      aberta. Adicionar valor durante a confirmação de pagamento cancela a confirmação pra
      forçar reconferir o total novo.

- [x] **Aba "Comandas em aberto" na Administração (fechar sem contar nos relatórios).** Nova
      página `ComandasAbertasAdmin.jsx` (rota `/gestao/administracao/comandas-abertas`, card na
      `AdministracaoHome`, atrás do PIN) lista as comandas abertas (atendimento, hora, qtd de
      itens, total lançado) com botão "Fechar sem contar" (com confirmação). Migração
      `021_fechar_comanda_fora_dos_relatorios.sql` adiciona `comandas.fora_dos_relatorios boolean
      default false` — **precisa rodar ANTES do deploy**, senão Relatórios/Caixinha/Caixa quebram
      por coluna inexistente. Ao fechar por essa aba: `status='fechada'`, `fora_dos_relatorios=true`,
      `valor_total=0`, `valor_taxa_servico=0`, sem forma de pagamento. Relatórios, Caixinha e a
      lista "fechadas hoje" do Caixa passaram a filtrar `.eq("fora_dos_relatorios", false)`. Os
      itens continuam no Histórico de pedidos (foram lançados de verdade).

- [x] **"Marcar pronto" da cozinha já vira "entregue" (sem botão "Marcar entregue" no garçom).**
      Em `CozinhaHome.jsx`, `PROXIMO_STATUS.preparo` agora é `"entregue"` (antes `"pronto"`); o
      texto do botão continua "Marcar pronto". Em `ComandaGarcom.jsx` foram removidos
      `handleMarcarEntregue` e o botão "Marcar entregue". A regra de quem pode tirar item da conta
      foi mantida: garçom cancela direto só item ainda `pendente`/`preparo`; depois disso
      (`pronto`/`entregue`) o botão "Remover da conta" aparece pra todos, mas o garçom precisa
      digitar a **senha da gestão** (o mesmo PIN de administração, conferido por
      `rpc("verify_admin_pin")` — a função já aceita qualquer papel do restaurante) num pop-up;
      só com a senha certa o item vira `cancelado`. Gestão logada continua removendo só com
      confirmação simples. Exceção: "Valor avulso", que qualquer garçom remove sem senha por ser
      digitação manual. Se o restaurante ainda não criou o PIN, o pop-up avisa em vez de
      liberar. O status `pronto` ficou sem uso pra itens novos, mas itens antigos ainda em
      `pronto` são tratados igual a `entregue` na tela. Sem migração de banco.

- [x] **Notinha aparece ao clicar "Fechar comanda", antes de escolher a forma de pagamento.**
      Antes, o `<Notinha>` só era renderizado depois que `comanda.status` virava "fechada" (ou
      seja, depois do pagamento já confirmado no banco) — o cliente só via a conta depois de já
      ter sido cobrado. Agora, em `ComandaGarcom.jsx`, clicar em "Fechar comanda" liga um novo
      estado `revisandoFechamento` que mostra a Notinha ANTES de qualquer gravação no banco,
      montada com os dados ainda locais (`taxa_servico: taxaServico`, `valor_total:
      totalPrevisto`, `forma_pagamento: formaPagamento || null`) — só depois dela é que aparecem o
      seletor de forma de pagamento, o QR do Pix (se escolhido) e o mesmo aviso de "Confirmar
      pagamento / Trocar forma de pagamento" de antes (que só grava de verdade ao clicar
      "Confirmar pagamento"). Um botão "Voltar" fecha a revisão sem fechar a comanda. A Notinha em
      si (`components/Notinha.jsx`) já mostrava o nome do restaurante e já herdava as cores
      personalizadas (`--color-blue-900/700`, definidas por `buildRestaurantThemeVars` a partir da
      cor escolhida em Identidade Visual) e já tinha a linha "Taxa de serviço (10%)" com o valor —
      não precisou mexer nela, só em quando ela aparece.

- [x] **Botão "Ver em tela cheia" na notinha.** Nas duas telas que mostram a Notinha (revisão
      antes de fechar e a notinha final após fechada), um botão abre a mesma notinha num overlay
      `.notinha-fullscreen` (`position: fixed; inset: 0`, cor de fundo do tema, `App.css`) cobrindo
      a tela toda — mais fácil de virar o celular pro cliente ler. Fecha clicando em "Fechar" ou
      fora do cartão. Refatorei um `notinhaComanda` único (usa `comanda` direto se já fechada, ou
      monta o preview local se ainda em revisão) pra não duplicar essa lógica nos três lugares que
      agora renderizam `<Notinha>`.

- [x] **Delivery simplificado: só a taxa de entrega, sem nome/telefone/endereço.** O pedido em si
      já vem de fora do sistema (iFood, WhatsApp etc.), então tirei os campos de nome, telefone e
      endereço do formulário de abrir comanda delivery em `GarcomHome.jsx` — sobrou só "Taxa de
      entrega (R$, opcional)". Precisou de migração porque um CHECK constraint
      (`comandas_dados_por_tipo`, da Fase 6) EXIGIA `cliente_nome`/`cliente_telefone`/
      `endereco_entrega` preenchidos pra `tipo = 'delivery'` — sem soltar essa trava a criação
      teria dado erro direto no banco. `supabase/sql/022_simplificar_delivery.sql` recria o
      constraint deixando delivery exigir só `mesa_numero`/`comanda_fisica_id` nulos (igual balcão
      não muda). Como esses campos ficam `null` daqui pra frente, troquei todo lugar que montava
      `Delivery · ${cliente_nome}` (viraria "Delivery · null" na tela) por um fallback: mostra o
      nome se existir (comandas antigas ainda têm), senão mostra só "Delivery" — nas listas
      (`GarcomHome`, `CaixaHome`) o fallback é o horário de abertura, pra distinguir dois delivery
      abertos ao mesmo tempo. A taxa de entrega continua somando no total e aparecendo na notinha
      (isso já funcionava, não mudou). **Rodar a migração 022 antes do deploy.**

- [x] **Delivery volta a pedir o nome do cliente (só telefone/endereço ficaram de fora).** Logo
      depois do item anterior o usuário pediu pra manter o nome — só telefone e endereço mesmo
      que somem. `supabase/sql/023_delivery_manter_nome_cliente.sql` recria o
      `comandas_dados_por_tipo` exigindo `cliente_nome is not null` pra delivery de novo (igual
      balcão). `GarcomHome.jsx`: campo "Nome do cliente" de volta no formulário de delivery (usa o
      mesmo estado `clienteNome` do balcão), obrigatório, com a mesma validação de antes. Os
      fallbacks pra "Delivery" sem nome (item anterior) continuam existindo pra não quebrar
      comandas delivery antigas que ficaram sem nome nesse intervalo. **Rodar a migração 023 antes
      do deploy.**

- [x] **Home pública da plataforma (laranja e preto) em `/`, antes do login.** Início de uma
      série de mudanças maiores pedidas pelo usuário: (1) home com as cores dele (laranja/preto),
      (2) app ocupando a tela inteira e adaptável a cada aparelho, (3) super admin cadastra e
      gerencia todos os clientes, (4) **um único acesso por restaurante**, que entra num painel do
      cliente com cozinha, pedidos, comandas, administração etc. — a área do cliente continua 100%
      personalizável (logo/cores/foto do cliente); só a home é com a marca dele. Os itens 2–4
      ainda dependem de referências visuais que o usuário vai mandar. Feito até aqui, só o
      item 1: nova página `src/pages/Landing.jsx` + `Landing.css` (classes prefixadas `lp-`,
      autocontida, não usa as variáveis de tema dos restaurantes) com topo fixo + menu
      hambúrguer no celular, hero em tela cheia com mock do app, faixa de destaques,
      funcionalidades, "como funciona", telas (garçom/cozinha/gestão), "sua marca, seu jeito",
      chamada final e rodapé. `HomeRedirect` agora mostra a Landing quando NÃO há sessão (e
      redireciona por papel quando há), e a rota `/` saiu de dentro da área protegida em
      `App.jsx`. Login ganhou link "Voltar para o início". **Pendente:** (a) contato — a
      constante `CONTATO` no topo de `Landing.jsx` está vazia (`whatsapp`/`email`); enquanto
      estiver vazia os botões "Falar com a gente" não aparecem; (b) logo — o usuário mandou a
      imagem pelo chat mas o arquivo não ficou salvo no disco; falta ele colocar em
      `public/` pra eu usar no topo (a logo é fundo branco, texto escuro: precisa de um chip
      branco ou só o símbolo no topo preto). Testado no navegador (desktop, 800px e celular
      375px, sem rolagem lateral, menu abre/fecha).
      **Ajuste pedido logo depois (tela larga):** a home estava presa num miolo de 1240px, com
      faixas vazias dos lados em monitor grande. Em `Landing.css`: removido todo `max-width` fixo
      (conteúdo vai de borda a borda com margem lateral `--lp-pad = clamp(1rem, 5vw, 7rem)`), e
      o tamanho base cresce com a tela via `:root:has(.lp) { font-size: clamp(16px, 0.55vw +
      10px, 28px) }` — como quase tudo foi convertido de px pra rem, textos, ícones, cartões e o
      mock do celular escalam juntos (sem JS, só vale enquanto a home está na tela). Medido em
      1920px: topo e grade de cards de 96px a 1809px, 4 colunas de cartões, h1 com ~80px; em
      375px o rem fica 16px e continua sem rolagem lateral. Grades usam `minmax(min(Xrem, 100%),
      1fr)` pra nunca estourar em tela estreita.

- [x] **Tela de login no mesmo estilo da home (laranja e preto, tela cheia).** O `/login` é um
      só pra todo mundo (super admin e equipe dos restaurantes), então a mudança vale pros dois.
      `src/pages/Login.jsx` + novo `Login.css` (classes `lg-`, autocontido, mesmo esquema da
      Landing: `:root:has(.lg)` escala o rem em monitor grande): tela dividida — à esquerda um
      painel de marca (logo TP, "Bem-vindo de volta", 4 benefícios, fundo com brilho laranja e
      grade) e à direita o cartão escuro com o formulário e botão laranja. Em ≤900px vira uma
      coluna só: faixa fina de marca no topo e o formulário embaixo (texto promocional some).
      Lógica do login intocada (`signIn(toLoginEmail(...))` → `navigate("/")`). Erro de login
      aparece em caixa vermelha escura (`role="alert"`). **Bug de CSS corrigido de carona:** o
      reset `.lp p { margin: 0 }` (e o equivalente do login) tinha especificidade maior que as
      classes de margem (`.lp-hero-sub` etc.), então o subtítulo da home colava no título;
      trocado por `:where(...)` (especificidade zero) nos dois arquivos. Verificado: 1280x720
      sem rolagem, card centralizado, margens ok; ≤900px layout de uma coluna.

- [x] **Logo real aplicada (home, login e favicon).** O arquivo original do usuário é
      `C:\Users\thiag\Downloads\Logo Thiro Pedidos com Recibo Abstrato.png` (1254x1254, ~1 MB, fundo
      branco, sem transparência — pesado demais pra web). Gerei duas versões leves em `public/`:
      `logo.png` (logo completa, 600x600, ~200 KB — usada em grande no cartão do login) e
      `logo-simbolo.png` (só o "T" com recibo, 256x256, ~47 KB — no topo/rodapé da home, topo do
      login e como favicon em `index.html`, no lugar do ícone roxo padrão do Vite). Como a logo tem
      fundo branco e texto escuro, ela sempre aparece dentro de um quadradinho/cartão branco
      arredondado sobre os fundos pretos (`.lp-brand-mark`, `.lg-brand-mark`, `.lg-logo`). O
      original NÃO foi copiado pro repositório (só as versões leves). Se um dia quiser logo com
      fundo transparente (pra ficar direto sobre o preto), precisa de um arquivo novo do designer.

- [x] **Cadastro de restaurante pelo super admin: login livre + e-mail/telefone opcionais.**
      Pedido do usuário (parte das mudanças maiores em andamento): o acesso do restaurante deixa
      de ser obrigatoriamente um e-mail — o super admin define um "Login de acesso" livre (nome da
      hamburgueria, CPF, telefone ou e-mail) e, separado, pode preencher e-mail e telefone de
      contato (opcionais, só pra cadastro, não servem pra entrar). `SuperAdminDashboard.jsx`:
      formulário novo (Login de acesso, Senha, E-mail opcional, Telefone opcional), listagem com
      colunas "Login de acesso" e "Contato", mensagem amigável se o login já existe. Por baixo, o
      Supabase Auth continua exigindo e-mail, então `src/lib/staffLogin.js` ganhou
      `normalizarLogin()` e `toLoginEmail()` agora gera `<login-normalizado>@equipe.thiropedido.app`
      pra tudo que não tem "@": só números/separadores com ≥8 dígitos (CPF, telefone) viram só os
      dígitos; texto vira minúsculo, sem acento, espaço→"-", só `a-z 0-9 . -`. Então "Dil's
      Burguer", "dils burguer" e "DILS-BURGUER" são o mesmo login, e CPF/telefone valem com ou sem
      pontuação. Logins antigos (`carlos.dils-burguer`, e-mails reais) continuam iguais — testado.
      A tela de login usa a mesma função, então quem digita o login normal entra. **Não precisou
      mexer na Edge Function `create-user`** (ela só recebe o e-mail técnico já pronto).
      `supabase/sql/026_restaurante_contato_e_login.sql` adiciona `restaurants.email`,
      `.telefone` e `.login_acesso` — **rodar ANTES do deploy** (a listagem seleciona essas
      colunas). Fica pra depois, dentro das mudanças maiores: "um único acesso por restaurante"
      (hoje a equipe ainda tem logins separados por papel).

- [x] **Chamada final da home com fundo branco e letras pretas.** Pedido do usuário: a faixa
      "Quer o Thiro.pedido no seu restaurante?" estava toda laranja; agora `.lp-cta` em
      `Landing.css` usa `background: #ffffff` (texto continua `#0a0a0a`). Os botões `lp-btn-escuro`
      (preto com texto laranja) e `lp-btn-escuro-ghost` (contorno preto) seguem legíveis no branco.
      Conferido no navegador. A faixa "Como funciona" continua laranja.

- [x] **Nomes de exemplo do mock da home sem a marca "DB".** Pedido do usuário: no celular de
      exemplo do hero, "DB Burger" (item real do Dil's Burguer) virou "X Burger"; aproveitei pra
      trocar também o "DB King" do aviso flutuante por "X Bacon", pra a home não exibir produto de
      um cliente específico. Só texto em `Landing.jsx`.

- [x] **Painel do super admin totalmente redesenhado (laranja e preto, com logo) + novas funções.**
      Layout próprio `src/components/SuperAdminLayout.jsx` (topo com logo, selo "Painel do dono",
      nome e Sair) usado pelas rotas `/superadmin` e `/superadmin/restaurantes/:id/visual`, que
      saíram de dentro do `AppLayout` azul (rotas movidas em `App.jsx`). Estilo todo em
      `src/pages/superadmin/SuperAdmin.css` (classes `sa-`, rem escalável igual à home); dentro
      dele as variáveis globais (`--color-*`) viram a versão escura/laranja, então a tela de
      identidade visual do cliente também ficou no tema sem mexer nela. `SuperAdminDashboard.jsx`
      reescrito: título + botão "+ Novo restaurante" (formulário recolhível), 4 cartões de resumo
      (total, ativos, inativos, novos em 30 dias), **busca** (nome, login, e-mail, telefone) e
      **filtro** Todos/Ativos/Inativos, cartões de cliente (avatar com logo ou inicial, login,
      e-mail, telefone, cliente desde, status) com Gerenciar / Personalizar / Ativar-Desativar /
      Apagar. **Funções novas:** (1) caixa "Dados de acesso para enviar ao cliente" com botão
      *Copiar dados de acesso* (site + login + senha) logo após criar; (2) janela **Gerenciar**:
      editar nome/e-mail/telefone, **redefinir a senha de login** do restaurante
      (`supabase/sql/027_super_admin_redefinir_senha.sql`, função
      `admin_reset_restaurant_password`, security definer, só super admin, mexe na conta de gestão
      mais antiga — **rodar antes do deploy**, senão só esse botão falha) e **zerar a senha de
      administração** (`admin_pin_hash = null`). Corrigido de carona: `AppLayout` voltava o
      favicon pro `/favicon.svg` antigo (raio roxo do Vite) — agora usa `/logo-simbolo.png`.
      Verificado no navegador com dados de exemplo (desktop 1280px e celular 375px, sem rolagem
      lateral; formulário e janela Gerenciar abrem); a prévia temporária foi removida do código.

- [x] **Novo modelo de acesso (em andamento): 1 login por restaurante, áreas separadas.** Decisão
      do usuário: cada restaurante passa a ter um único login; dentro dele ficam áreas separadas
      (Garçom, Cozinha e Gestão) pra não misturar, e a Gestão é protegida pela senha de
      administração que o dono cria no primeiro acesso (já existia: `AdminPinGate`). Sem nome por
      garçom: o sistema só registra **se o pedido veio do atendente ou da gestão**. Feito nesta
      etapa: (1) `028_origem_do_pedido.sql` — coluna `origem` ('atendente'|'gestao') em `comandas`
      e `comanda_itens`; (2) `src/lib/origem.js` (`useOrigem`): a origem vem da rota — qualquer
      coisa em `/gestao/...` é "gestao", o resto "atendente"; `GarcomHome`/`ComandaGarcom`
      gravam `origem` e navegam relativo à área (`/garcom` ou `/gestao/pedidos`); (3) novas rotas
      `/gestao/pedidos` e `/gestao/pedidos/comanda/:comandaId` reaproveitando as mesmas telas do
      garçom, só que dentro da Gestão; (4) **regra de remover item já feito**: antes dependia de
      `profile.role === "gestao"`, mas agora o login único é sempre gestao, então passou a
      depender da `origem` — na área do atendente sempre pede a senha da gestão, na Gestão só
      confirma; (5) módulo **Usuários removido** (página, rota e bloco); (6) Histórico de pedidos
      ganhou a coluna "Lançado por"; (7) **tela da Gestão no estilo "blocos"** (referência: grade
      de botões grandes de um sistema desktop): `AdministracaoHome.jsx` virou uma grade de blocos
      (ícone + nome) que preenche a tela inteira (`.gestao-*` em `App.css`, `page-content--cheia`
      no `AppLayout` só pra essa rota), 2 colunas no celular, ícones e destaque na cor do
      restaurante; blocos: Lançar pedido, Comandas em aberto, Notinhas de hoje, Histórico,
      Relatórios, Caixinha, Cardápio, Estoque, Comandas físicas, Pix, Identidade visual. **Rodar a
      028 antes do deploy.** **Pendente (aguarda aprovação do usuário do modelo visual):** tela de
      escolha de área depois do login, novas telas do Garçom e da Cozinha, e o menu do topo
      (hoje não cabe bem no celular), e liberar a cozinha pro login único atualizar item de
      comanda já fechada (ajuste de RLS da `comanda_itens_update`: incluir `gestao`).

- [x] **Telas do modelo aprovado: escolha de área, topo por área, Garçom e Cozinha novos.** O
      usuário aprovou o modelo (sem responder 2 e 3 das perguntas; usei o que estava no modelo:
      "Notinhas de hoje" tem botão no início do Garçom e bloco na Gestão; os 3 atalhos de área
      aparecem pra todo mundo). Feito: (1) `GestaoHome.jsx` virou a tela **"Para onde vamos?"**
      (3 cartões: Garçom, Cozinha, Gestão com "pede a senha"); (2) `AppLayout.jsx`: topo só com
      nome do restaurante + Sair, e uma barra **sticky de atalhos Garçom | Cozinha | Gestão**
      (`.area-nav`, vale pro login único = papel gestao; contas antigas de outros papéis não
      veem os atalhos); os botões antigos "Fazer pedido/Administração/Notinhas" do topo saíram
      (cabiam mal no celular); (3) `GarcomHome.jsx`: botão grande **+ Nova comanda** abre o
      formulário (antes ficava sempre aberto) + botão "Notinhas de hoje", lista de comandas
      vira cartões com **qtd de itens, total e situação** (N pendentes / N em preparo / tudo
      entregue / sem itens) e atualiza sozinha por Realtime quando a cozinha avança; (4)
      `ComandaGarcom.jsx`: **total no topo** e **barra fixa embaixo** (com itens a enviar:
      "Enviar para a cozinha"; sem carrinho: "Total da comanda" + "Fechar comanda" que abre e
      rola até o fechamento), categorias do cardápio viram **faixa horizontal no celular**;
      (5) `CozinhaHome.jsx` reescrito: contadores, **abas Novos/Em preparo** no celular (duas
      colunas lado a lado ≥900px), **tempo de espera** ("há 6 min", atualiza a cada 30s),
      cartão com **borda vermelha após 10 min**, observação em destaque, botão grande por
      pedido; passou a conferir 0 linhas atualizadas (aviso em vez de falhar calado);
      (6) `029_cozinha_login_unico.sql`: política `comanda_itens_update` passa a deixar
      `gestao` (login único) avançar item mesmo com comanda fechada — **rodar antes do
      deploy**, senão a cozinha trava quando o cliente paga antes do pedido sair. Cores dos
      botões novos seguem a cor do restaurante (variáveis `--color-blue-*`). Verificado no
      navegador com dados de exemplo (desktop e celular 375px, sem rolagem lateral).

- [x] **Só Mesa e Delivery pra abrir comanda (Balcão/retirada saiu).** Pedido do usuário. Em
      `GarcomHome.jsx` o tipo "balcao" saiu da lista, do formulário e da validação; o tipo
      continua existindo no banco e nas telas de histórico/relatórios/notinha, então comandas
      antigas de balcão seguem aparecendo normalmente (só não dá mais pra abrir novas).

- [x] **QR da comanda também para o cliente (sem login): consumo ao vivo + cardápio.** Pedido do
      usuário: o QR deixa de ser só do garçom; o cliente escaneia e vê (1) tudo que foi lançado na
      comanda dele, que **zera quando a comanda é paga/fechada**, e (2) uma aba Cardápio que leva
      direto ao link do cardápio que o dono cadastra. Como funciona: o QR impresso continua o
      mesmo (`/garcom/abrir/:comandaFisicaId`) — `QrEntrada.jsx` decide: com sessão (garçom)
      redireciona pro fluxo antigo, agora em `/garcom/abrir-qr/:id`; sem sessão (cliente)
      redireciona pra `/c/:id` (`pages/cliente/ComandaCliente.jsx`, página pública própria, usa a
      cor do restaurante). **QR já impressos continuam valendo.** Segurança: nada é liberado nas
      tabelas pro anônimo; `030_comanda_publica_cliente.sql` cria duas funções `security definer`
      (`comanda_publica` e `cardapio_publico`, `grant execute` pra `anon`) que partem do UUID da
      ficha física e devolvem só nome/logo/cor/link do restaurante, itens da comanda ABERTA
      daquela ficha (sem cancelados) e o cardápio ativo. Restaurante inativo ou ficha inexistente
      devolve nulo. Fechou/pagou = volta "Comanda livre". Atualiza sozinha a cada 15s (e ao voltar
      pra aba); sem Realtime porque anônimo não lê as tabelas. Cardápio: se `restaurants.cardapio_url`
      existir, a aba mostra botão "Abrir cardápio" (nova aba — muitos cardápios digitais bloqueiam
      iframe); senão lista o cardápio do sistema (categorias e preços). Configuração: bloco
      **"Cardápio digital"** na Gestão (`CardapioDigitalAdmin.jsx`, `/gestao/administracao/cardapio-digital`)
      com salvar/testar/remover o link. Etiqueta do QR agora diz "para ver sua comanda e o cardápio".
      Observação: quem tem o QR (ou a URL) vê o consumo daquela ficha — igual a alguém olhando a
      comanda de papel; valor mostrado é parcial. **Rodar a 030 antes do deploy.** Verificado no
      navegador com dados de exemplo (celular 375px, sem rolagem lateral, redirecionamento do QR antigo).

- [x] **Cardápio digital liga/desliga por restaurante (e sempre é um link).** Pedido do usuário:
      alguns clientes dele usam cardápio digital, outros físico. `restaurants.cardapio_ativo`
      (padrão desligado; quem já tinha link fica ligado) — migração
      `031_cardapio_digital_ativar_desativar.sql`, que também **redefine `comanda_publica`** (devolve
      `cardapio_ativo` e só entrega o link quando ligado) e **remove `cardapio_publico`** (o
      cardápio do sistema deixou de ser exposto ao cliente; ficou só o link, como ele definiu).
      `CardapioDigitalAdmin.jsx` ganhou um **botão de liga/desliga** (`.troca` em `App.css`) +
      campo do link; ligar exige link válido; botão Salvar só habilita quando algo mudou.
      `ComandaCliente.jsx`: com o cardápio desligado (ou sem link) a barra de abas nem aparece —
      o cliente vê só a comanda; ligado, a aba "Cardápio" abre o link em nova aba. Removidos a
      lista interna de cardápio e o CSS dela. Está no bloco "Cardápio digital" da Gestão.
      **Rodar a 031 antes do deploy** (a tela de configuração lê a coluna nova).

- [x] **Página do cliente simplificada: um botão "Abrir cardápio" direto, sem abas.** Pedido do
      usuário (achou "muito botão"). `ComandaCliente.jsx`: removidas as abas "Minha comanda" /
      "Cardápio" e o estado de aba; quando o cardápio digital está ligado e tem link, aparece **um
      botão grande "Abrir cardápio" no topo** (abre o link em nova aba) e a comanda logo abaixo,
      tudo na mesma tela assim que escaneia o QR. Desligado: só a comanda. CSS das abas removido;
      `.cc-botao-grande` novo. Sem mudança de banco. Verificado no navegador (celular 375px).

- [x] **Cardápio atual do Dil's Burguer (lista nova do site dele).** Script
      `supabase/sql/032_cardapio_dils_burguer_atualizado.sql`: 9 categorias e 69 produtos, achando o
      restaurante por `ilike '%Dil%Burg%'` e SUBSTITUINDO o cardápio dele (idempotente). Mudanças
      em relação à 018: fritas média e com bacon/cheddar em 500 g, DB Burguinho R$ 9,90, sem
      Salsicha nos adicionais, sobremesas com Mousse R$ 12 (consulte sabores) no lugar de Brownie e
      Taça de sorvete. O restaurante precisa existir (criar pelo painel do dono antes).

- [x] **Nome do cliente opcional na comanda de mesa (pra chamar pelo nome na entrega).** Pedido do
      usuário: campo opcional na abertura da comanda; número da comanda e da mesa continuam iguais.
      `033_nome_cliente_opcional_na_mesa.sql` solta o CHECK `comandas_dados_por_tipo`, que
      PROIBIA `cliente_nome` em mesa (delivery segue exigindo). Campo "Nome do cliente (opcional)"
      no formulário de `GarcomHome.jsx` (mesa) e em `AbrirComandaPorQR.jsx`; vazio = não grava.
      O nome aparece junto de "Mesa X · Comanda Y" no garçom (lista e cabeçalho), cozinha, notinha,
      caixa, comandas em aberto, histórico e relatórios. Depois de aberta, o garçom pode **editar/adicionar o nome**
      na própria comanda (link "Editar nome do cliente" em `ComandaGarcom.jsx`, só enquanto aberta;
      mesa aceita vazio, delivery exige nome). Não há cadastro de clientes (fica só na comanda); o "Olá, Fulano" na página do QR do cliente não foi feito
      (exigiria redefinir `comanda_publica`). **Rodar a 033 antes do deploy.**

- [x] **Boas-vindas com o nome do cliente na página do QR (com animação).** Pedido do usuário.
      `034_comanda_publica_nome_cliente.sql` redefine `comanda_publica` pra devolver também
      `comanda.cliente_nome` (resto igual à 031). `ComandaCliente.jsx`: (1) **tela de boas-vindas em
      tela cheia** ao escanear — logo do restaurante com "pop", ondas, "Olá, Maria!" (primeiro nome)
      e "Seja bem-vindo ao <restaurante>", dura ~4s, sai sozinha ou ao tocar; aparece **uma vez por
      visita/comanda** (flag em `sessionStorage`, não repete no refresh de 15s) e respeita
      `prefers-reduced-motion` (pula); sem nome vira "Olá, seja bem-vindo!"; (2) saudação fixa no
      topo da página ("Olá, Maria!" + frase). Fases `espera → mostrando → saindo → fim`, cada fase
      agenda a próxima num effect próprio (um primeiro desenho cancelava os temporizadores na troca
      de fase e a tela travava — pego na verificação). Verificado no navegador de teste (celular
      375px). **Rodar a 034 antes do deploy.**

- [x] **Cliente chama o garçom / pede a conta pelo QR; equipe vê num sininho.** Pedido do
      usuário; entre as opções mostradas ele escolheu a **2 (sininho com número + lista, sem faixa)**.
      Cliente (`ComandaCliente.jsx`): botões "Chamar garçom" e "Pedir a conta" (este só aparece com
      consumo na comanda); ao tocar viram "Garçom avisado ✓"/"Conta solicitada ✓" até a equipe
      atender. Equipe: `components/SinoChamados.jsx` no topo de `AppLayout` (vale pras 3 áreas — o
      login é único): sino amarelo (garçom) ou verde (conta), contador vermelho, painel com
      "Mesa 5 · Maria — chamou o garçom / pediu a conta · há N min" e botão **Atender** (qualquer um
      da equipe). Atualiza por Realtime + sondagem de 30s; **som** (Web Audio, bipe simples pra
      garçom, duplo e mais agudo pra conta) e vibração — só com o app aberto e depois do primeiro
      toque na página (limite dos navegadores; push com tela bloqueada NÃO foi feito). Banco:
      `035_chamados_cliente.sql` — tabela `chamados` (RLS: equipe do restaurante lê e atualiza),
      índice único = no máximo 1 pendente por ficha+tipo, Realtime ligado, função
      `chamar_atendimento` (security definer, `anon`; valida ficha/restaurante ativo; conta exige
      consumo; não duplica), trigger que marca os chamados como atendidos quando a comanda
      fecha, e `comanda_publica` redefinida pra devolver `chamados` (cliente vê o estado). Pego na
      verificação: o painel do sino saía da tela no celular — corrigido ancorando no topo.
      Verificado no navegador de teste. **Rodar a 035 antes do deploy.**

- [x] **Fase 1 — Notificações push (web push) para pedidos novos e chamados do cliente.**
      Equipe recebe aviso no celular/computador mesmo com o site fechado: **pedido novo → aparelhos
      da área Cozinha**; **cliente chamou o garçom / pediu a conta → Garçom, Cozinha e Gestão**.
      Peças: `public/sw.js` (service worker só para push, sem cache — não toca nas telas do QR);
      tabela `push_subscriptions` (aparelho por restaurante e área, RLS por restaurante);
      `api/push.js` (função serverless da Vercel com `web-push`; só aceita chamada com o
      cabeçalho `x-push-secret`); SQL `036_notificacoes_push.sql` (pg_net + gatilhos em
      `comanda_itens` — um aviso por lançamento — e `chamados`; nunca derrubam o pedido se o
      aviso falhar). O banco manda a lista de aparelhos junto, então a função não precisa de chave
      do Supabase. Botão **“Ativar avisos neste aparelho”** fica escondido: dentro do painel do
      sininho e como link discreto na tela da Cozinha (permissão pedida só no toque). iPhone só recebe
      com o site adicionado à Tela de Início (iOS 16.4+) — a tela explica. Bipe com a aba aberta
      agora também na Cozinha (`src/lib/som.js`, compartilhado com o sininho). `vercel.json`:
      o rewrite do SPA ignora `/api/`. **Segredos:** chaves VAPID + `PUSH_SECRET` só no `.env`
      e nas Environment Variables da Vercel (Production/Preview/Development); a chave pública vai
      como `VITE_VAPID_PUBLIC_KEY`. O SQL que liga os avisos com o segredo
      (`036b_ligar_avisos.sql.local`) é ignorado pelo Git. Aparelhos antigos/expirados ficam na
      tabela até a pessoa reativar (não atrapalha). **Decisão Bar/Cozinha: Opção A** (setor só
      separa relatórios e “pedidos de hoje”; fila única) — fica para a fase dos extras.
      **Rodar a 036 e depois a 036b antes de testar.**

- [x] **Fase 2 — "10% da casa" + desconto + Fidelidade por CPF.** SQL `037_fidelidade_10_da_casa.sql`
      (aditivo, re-executável; testado num Postgres em memória com 30+ cenários).
      **Conta do fechamento** (`src/lib/fechamento.js`, usada por garçom, caixa, notinha e tela do
      cliente): produtos − desconto → **10% da casa sobre o valor já com desconto** → + entrega.
      Ex.: R$ 50 → desconto R$ 5 → R$ 45 → 10% da casa R$ 4,50 → **R$ 49,50**. Só os **rótulos**
      mudaram de "taxa de serviço/Caixinha" para **"10% da casa"** (colunas `taxa_servico` e
      `valor_taxa_servico` continuam; a rota interna `/gestao/administracao/caixinha` também; o
      faturamento dos relatórios continua = total − 10% da casa).
      **Fidelidade** (DESLIGADA por padrão em cada restaurante; liga em Gestão › Fidelidade):
      cliente se cadastra no QR (`/c/:id`, `FidelidadeCliente.jsx`) com nome completo, CPF validado,
      telefone, e-mail e aceite LGPD (versão `v1-2026-10` + data/hora gravadas). 1º cadastro no
      restaurante = **10% de desconto só nos produtos, uma vez por CPF**, e conta como **visita nº 1**.
      CPF **nunca em texto puro**: carimbo HMAC (`cpf_hash`, único por restaurante), CPF criptografado
      (`cpf_cifrado`) e máscara `***.123.456-**` (chave em `fidelidade_config`, que o app não lê).
      Tabelas `fidelidade_clientes/visitas/premios/resgates` — clientes/visitas/resgates só por funções
      `security definer` (sem policies). Visitas seguintes: **garçom** lança pelo link discreto
      "Cliente de fidelidade? Lançar visita" no fechamento (`VisitaFidelidade.jsx`; fica **pendente**,
      grava nome do garçom); **Gestão** lança já aprovada; máx. **1 visita por cliente por dia**.
      Gestão (`FidelidadeAdmin.jsx`): ligar/desligar, link do Google (convite opcional; desconto não
      depende e o sistema não confere), visitas pendentes (aprovar/recusar uma a uma ou todas, com
      histórico de quem decidiu), prêmios por nº de visitas (só desativa, nunca apaga), busca por
      CPF/nome/telefone/e-mail, ficha completa, resgates (1 por prêmio por cliente). Cliente consulta
      suas visitas informando o CPF. `comanda_publica` só **ganhou** campos (`fidelidade`,
      `comanda.desconto_pct`) — QR/rotas intactos. Novas colunas em `comandas`:
      `cliente_fidelidade_id`, `desconto_pct`, `valor_desconto`. **LGPD:** anonimizar só sob pedido,
      com aprovação, nunca automático — `select public.fidelidade_anonimizar('ID-DO-CLIENTE')` no SQL
      Editor (ID aparece na ficha); apaga nome/CPF/telefone/e-mail e mantém só as contagens.
      **Rodar a 037 ANTES do deploy** (o app passa a ler as colunas novas).

- [x] **Extra A (parte 1) — Troco no pagamento em dinheiro.** SQL `038_troco_pagamento_em_dinheiro.sql`
      (só 2 colunas novas em `comandas`: `valor_recebido`, `troco`; vazias nas antigas). Quando a forma
      de pagamento é **Dinheiro** (garçom/Gestão em `ComandaGarcom.jsx` e caixa em `FechamentoCaixa.jsx`)
      aparece o campo **"Valor recebido"** (`ValorRecebido.jsx`, contas em `src/lib/dinheiro.js`) com
      botão "Valor exato", **troco em destaque** (verde) ou "Faltam R$ X" (vermelho). **Não deixa fechar**
      se o valor for menor que o total ou estiver vazio. Troco acompanha mudanças no total (ex.: desmarcar
      10% da casa). Grava `valor_recebido` e `troco`; aparecem na **notinha** ("Recebido X · Troco Y") e
      nos **relatórios** (por comanda e card "Troco dado"). Outras formas de pagamento gravam os dois
      campos como vazios. **Pagamento dividido** fica para a próxima etapa (vai ganhar uma tabela de
      pagamentos; as colunas `forma_pagamento/valor_recebido/troco` seguem valendo para o pagamento único).
      **Rodar a 038 antes do deploy.**

- [x] **Extra A (parte 2) — Pagamento dividido.** SQL `039_pagamento_dividido.sql` (aditivo, re-executável,
      testado num Postgres em memória): valor novo `dividido` no enum `forma_pagamento`, tabela
      `comanda_pagamentos` (uma linha por parte: forma, valor, valor_recebido, troco; RLS por restaurante;
      sem UPDATE/DELETE) e função `fechar_comanda_dividida(...)` que confere soma = total, grava as partes e
      fecha a comanda **tudo ou nada** (se algo falhar nada é salvo). Pagamento único segue como antes
      (colunas da própria comanda). No fechamento (garçom/Gestão e caixa) há o link discreto **"Dividir
      pagamento"** abaixo da forma de pagamento → painel `PagamentoDividido.jsx`: partes com forma + valor,
      botão "Restante", **"Dividir igualmente entre N pessoas"**, dinheiro com valor recebido/troco só da
      parte, Pix com QR do valor da parte, remover parte, aviso "Falta lançar / Passou" e **só fecha com a
      soma exata**. Comanda dividida grava `forma_pagamento='dividido'` e `troco` = soma dos trocos.
      **Notinha** lista as partes; **relatórios** contam cada parte na sua forma, **proporcionalmente ao
      faturamento da comanda** (desconta 10% da casa e desconto de fidelidade, assim a soma por forma
      bate com o faturamento) e mostram "Dinheiro R$ X + Pix R$ Y" na tabela. Contas em `src/lib/dinheiro.js`
      (`validarPartes`, `dividirIgualmente`). **Rodar a 039 antes do deploy.**

- [x] **Telas ocupam a largura toda no notebook.** O conteúdo (`.page-content`) não tem mais limite de
      1100px: usa a largura inteira com o mesmo respiro lateral do menu do topo
      (`padding: 24px clamp(0.75rem, 2vw, 2rem)`). No **fechamento do garçom**, a partir de 1000px de
      largura, a **notinha fica de um lado e o pagamento do outro** (`.fechamento-grade`; a notinha
      acompanha a rolagem). No celular nada muda. Só CSS/layout, sem SQL.

- [x] **Extra B — Setor Cozinha / Bar (Opção A: fila única, setor só separa números).** SQL
      `040_setor_cozinha_bar.sql` (aditivo, re-executável, testado num Postgres em memória): `produtos.setor`
      (`cozinha`|`bar`, padrão cozinha; nos produtos existentes sugerido pela categoria — Bebidas/Drinks/Doses →
      bar — **só na 1ª execução**, rodar de novo não desfaz o que foi mudado) e `comanda_itens.setor`
      (cópia do setor do produto **no momento do pedido**, via gatilho `comanda_itens_setor`; histórico não muda
      se o produto trocar de setor; itens sem produto = valor avulso ficam sem setor; o backfill não aciona a
      baixa de estoque porque o gatilho de estoque só dispara em `quantidade`/`status`). Cardápio (Gestão):
      campo **Setor** no produto, sugerido ao escolher a categoria (editável) e etiqueta na lista.
      **Relatórios:** cards "Vendas Cozinha/Bar" e duas listas "Mais vendidos · Cozinha/Bar" com subtotal
      (valores dos produtos, sem 10% da casa nem desconto); "Outros (valor avulso)" só aparece se existir.
      **Histórico de pedidos:** itens em dois grupos (Cozinha, Bar, + Outros) com subtotal. **Cozinha:** fila
      continua única; itens de bar ganham a etiqueta "🍹 Bar". Helpers em `src/lib/setor.js`.
      **Rodar a 040 antes do deploy.**

- [x] **Extra C — Dividir / transferir item entre comandas.** SQL `041_dividir_item_entre_comandas.sql`
      (aditivo, re-executável, testado num Postgres em memória **com o gatilho real de estoque**): coluna
      `comanda_itens.divisao_de`, tabela de registro `comanda_item_divisoes` (quem, quando, de/para, valor;
      sem UPDATE/DELETE) e funções `dividir_item_unidades` e `dividir_item_igual` (tudo ou nada, rodam com as
      permissões de quem chama). No item da comanda aberta há o botão **"Dividir / transferir"** (`DividirItem.jsx`):
      **Mover unidades** (para 1 comanda; item inteiro vale em qualquer status; só PARTE das unidades vale para
      item pronto/entregue — item na cozinha só vai inteiro) e **Dividir igualmente** (1 unidade já entregue,
      entre N comandas, com a opção "Esta comanda também paga uma parte" marcada por padrão; centavos que sobram
      vão para as primeiras partes e a soma fecha no valor original). Destino: comanda de **mesa, aberta, do mesmo
      restaurante**, achada pelo **número da comanda** com confirmação "Mesa X · Comanda Y · Nome". Nome do garçom
      pedido e lembrado no aparelho. **Estoque não muda** (reduzir devolve, a cópia tira; nas partes da divisão
      igual a cópia não tem produto). **Cozinha:** cópias entram como `entregue` → não vão para a fila nem geram
      push. Partes da divisão igual ficam marcadas (`divisao_de`) e **não contam como unidades extras** nos
      relatórios/histórico (valor conta). A comanda mostra o card "Itens divididos ou transferidos".
      **Rodar a 041 antes do deploy.**

- [x] **Extra D — Relatórios para baixar (PDF + CSV).** Sem SQL e sem chaves: tudo é gerado no navegador
      (`src/lib/relatorioExport.js`; bibliotecas `jspdf` + `jspdf-autotable`, carregadas só ao clicar). Card
      **"Baixar relatório"** em Gestão › Relatórios (atrás da senha da Gestão), usando o **período já escolhido**
      na tela. Conteúdo: resumo (faturamento sem 10% da casa, comandas, ticket médio, 10% da casa, descontos de
      fidelidade, total recebido, troco), vendas (1 linha por comanda: data, comanda, tipo, pagamento — dividido
      mostra as partes —, produtos, desconto, 10% da casa, entrega, total, troco), formas de pagamento e produtos
      vendidos por setor (Cozinha/Bar/Outros, com subtotal; partes de divisão igual não contam como unidades).
      **CSV simples:** um arquivo só, seções separadas por linha em branco, separador `;`, decimais com vírgula e
      BOM UTF-8 (abre direto no Excel em português). PDF em paisagem, com número de páginas. Mesmos números da
      tela (só comandas fechadas, sem as "fora dos relatórios").

- [x] **Extra E — Site vitrine (página inicial `/`).** Sem SQL. `Landing.jsx` atualizada: destaques e lista de
      17 funcionalidades com o que existe hoje (avisos no celular, cardápio digital, troco e pagamento dividido,
      dividir itens, 10% da casa opcional, fidelidade, Cozinha e Bar, relatórios em PDF/planilha, mesa e
      delivery); nova seção **"Para o seu cliente"** (QR com consumo ao vivo, chamar garçom, cardápio, desconto
      de fidelidade); textos de Garçom/Cozinha/Gestão corrigidos (sai "balcão" e "equipe"). **Botão "Baixe na
      Google Play" pronto mas ESCONDIDO**: aparece (hero, chamada final e rodapé) assim que a constante
      `GOOGLE_PLAY_URL` no topo de `Landing.jsx` receber o link da loja. Botões "Falar com a gente" seguem
      escondidos até `CONTATO` (WhatsApp e/ou e-mail) ser preenchido — dado público, só com confirmação do dono.
      `index.html`: título, descrição, `theme-color` e prévia ao compartilhar o link (Open Graph, imagem
      `/logo.png`; se o domínio mudar, trocar a URL do `og:image`). Rotas do app e do QR intactas.

- [x] **Extra F — Rádio Talk (walkie-talkie com LiveKit).** Sem SQL. Nova área **"Rádio"** (`/radio`,
      `RadioHome.jsx`) no menu do topo. Uma sala por restaurante (`thiro-<restaurant_id>`), todos os acessos do
      restaurante se ouvem. Botão **"Segure para falar"** (toque/mouse com captura do ponteiro) e **barra de espaço**
      no computador (ignora quando digitando em campo; solta ao perder o foco). Mostra "Cozinha online ✓/offline",
      quem está no canal e quem fala; ponto verde no chip "Rádio" quando conectado; `wakeLock` para a tela não
      apagar; aviso de limitações antes do 1º uso (tela ligada, Bluetooth sem botão de PTT, qualidade de ligação,
      permissão do microfone). Banner "Toque para ativar o som" quando o navegador bloqueia áudio. **Cozinha sempre
      conectada** enquanto a tela da Cozinha está aberta, com a chavinha "Rádio da cozinha ligado" (desligar ali
      desliga o rádio do aparelho todo) — escolha do dono (opção A), ciente de que consome minutos do plano do
      LiveKit. A conexão mora em `RadioContext.jsx` (dentro do `AppLayout`), então segue ligada ao trocar de
      área; reconecta sozinha se cair; mic só é pedido na 1ª vez que aperta. `livekit-client` é carregado só
      quando o rádio conecta. **Servidor:** `api/radio-token.js` (Vercel) confere o login do Supabase, descobre o
      restaurante da pessoa e gera o token da SALA DELE (sala nunca vem do navegador; área inválida vira "garcom").
      **Segredos:** `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` só no `.env` e na Vercel
      (Production/Preview/Development, via CLI); a API Secret nunca vai ao front-end nem ao GitHub. Testado com o
      servidor real do LiveKit (região Brasil): chaves aceitas, conexão de duas abas (garçom vê "Cozinha online"),
      toggle e erro de microfone. **Não testado aqui:** captura de microfone e áudio de ponta a ponta (o navegador de
      teste bloqueia o microfone) — testar em dois aparelhos.
      **Correção pós-teste (áudio não saía):** `comecar`/`parar` da tela Rádio mudavam a cada atualização do
      contexto (dependiam de `r`), então o efeito da barra de espaço rodava de novo e SOLTAVA o botão sozinho logo
      depois de apertar — o microfone abria e fechava em milissegundos. Agora usam `falarRef` (funções estáveis).
      Verificado com microfone simulado + servidor real do LiveKit: apertar 5 s mantém a trilha de áudio ABERTA,
      a outra aba recebe o `<audio>` tocando, e soltar deixa a trilha muda. A Cozinha também ganhou o banner
      "Toque aqui para ativar o som do rádio" (navegador pode bloquear áudio até o 1º toque).
      **2ª correção (relato do dono: "do notebook para o celular não saía"):** o notebook estava na tela da
      **Cozinha, que só ouvia — não tinha botão de falar** (só a tela Rádio tinha). Agora a Cozinha tem
      "🎙 Segure para falar" (`FalarDaCozinha`, barra de espaço vale na Cozinha quando o foco não está em botão/
      link/campo) via hook `src/lib/usePushToTalk.js` (também usado em `RadioHome`). No celular o som só libera
      com toque real: o desbloqueio agora tenta em `click/touchend/pointerup/keydown` até liberar, o
      `<audio>` recebe `playsinline` e o aviso "Toque aqui para ativar o som do rádio" aparece no topo de
      QUALQUER tela (`AvisoSomRadio` no `AppLayout`). Testado: Cozinha fala (Space) → servidor mostra trilha
      aberta → a outra aba recebe o áudio e mostra "Cozinha 🎙 falando".

- [x] **Área do garçom: letras maiores no computador (retomada do pendente guardado no stash).** Só CSS +
      uma classe: `AppLayout` marca `<main>` com `page-content--garcom` em `/garcom*`, `/gestao/pedidos*` e
      `/caixa*`; a partir de 900px de tela o conteúdo ganha `zoom` 1.25 (≥1400px: 1.4; ≥1800px: 1.6) —
      textos, botões e espaços crescem juntos; **celular não muda**. A largura toda já vinha de `.page-content`.
      Entre 1000 e 1249px a notinha do fechamento fica em cima do pagamento (com a ampliação não cabem lado a
      lado). Modais continuam centralizados. Testado a 1366px com dados simulados. **Fora desta retomada:** o
      botão "QR da comanda" para o garçom (do stash; o componente `QrComandaModal` não existe mais) — só se o
      dono pedir de novo, e como link discreto dentro da comanda (regra de telas limpas).

- [x] **Rádio "fora do ar" — diagnóstico e reforço (30/10).** Relato do dono: tela Rádio mostrando "Sem conexão —
      Não foi possível conectar ao rádio". Checagens: função `/api/radio-token` no ar, 3 variáveis LiveKit na
      Vercel, LiveKit aceita as chaves e conecta em <1 s (região Brasil), Supabase saudável. Os **logs da Vercel**
      mostraram os aparelhos do dono chamando `/api/radio-token` a cada ~4 s e levando **401** (login recusado)
      — um laço de reconexão. Causa raiz do 401 ainda não confirmada (token de login do aparelho inválido/velho é
      a hipótese). Reforço: o cliente agora **renova o login (`refreshSession`) e tenta de novo** ao receber 401;
      se continuar recusado, mostra "Acesso ao rádio recusado… (código: …)" e **para de insistir** (antes
      insistia sem fim); outras falhas esperam 8 s, 16 s, 32 s… até 1 min; sem sessão no aparelho avisa para
      entrar de novo. `api/radio-token.js` devolve `detalhe` (status do Supabase) e registra o motivo no log da
      Vercel (sem o token). Ver motivo real: `vercel logs https://thiro-pedido.vercel.app --no-follow --since 1h`.
      Contorno imediato para o dono: Sair e entrar de novo no sistema no aparelho que não conecta.

- [x] **Impressão térmica — etapa 1 (impressão comum pelo navegador).** Pedido do dono (04/11): qualquer
      impressora térmica, cada restaurante configura a sua em **Gestão › Impressão** (atrás da senha da Gestão),
      com perfil por modelo e escolha do que imprimir. Impressora do Dil's Burguer: **Epson TM-T20X (M352A)**.
      SQL `042_impressao_config.sql` (aditivo): tabela `impressao_config` (1 linha por restaurante; RLS: todos
      do restaurante leem, só `gestao` grava): modelo, `largura_papel_mm`, `area_impressao_mm`, `colunas`,
      `tamanho_letra`, `codepage`, `metodo` (navegador|direta), cabeçalho/rodapé, `imprimir_conta`,
      `conta_ao_fechar`, `vias_conta`, `imprimir_cozinha`, `imprimir_bar`, `vias_pedido`. Código em
      `src/lib/impressao/`: `perfis.js` (Epson TM-T20X: 80 mm, 72 mm úteis, 48 colunas, PC860 = ESC t 3 — fonte:
      especificação da Epson; Genérica 80/58 mm; Personalizada), `cupom.js` (cupom em BLOCOS neutros: conta do
      cliente, pedido cozinha/bar, teste com régua de colunas e acentos; mesmos blocos servirão para ESC/POS),
      `imprimir.js` (HTML no tamanho do rolo, `@page size: Nmm auto; margin: 0`, quadro invisível + `print()`,
      vias com quebra de página), `useImpressaoConfig.js`. Tela `ImpressaoAdmin.jsx`: modelo, papel, letras
      por linha, tamanho da letra, o que imprimir, vias, cabeçalho/rodapé, **Imprimir teste** e **prévia** do
      cupom. Botão **"🖨 Imprimir conta"** (`BotaoImprimirConta.jsx`) no fechamento do garçom, na comanda
      fechada e no caixa; opção **"imprimir a conta sozinha ao fechar"**. **Ainda NÃO feito (próximas
      etapas):** pedido sozinho na impressora da cozinha/bar (liga com os interruptores "em breve", por
      aparelho) e **impressão direta ESC/POS** por USB/Bluetooth/serial (WebUSB/Web Serial; não funciona no
      iPhone; USB no Windows pode exigir trocar o driver). Impressora de rede só pelo caminho do navegador.
      Não testado com impressora real (sem hardware aqui) — conferir papel, margens e acentos no teste do dono.
      **Rodar a 042 antes de usar.**

- [x] **Novo cardápio do Dil's Burguer (24/11).** SQL `043_cardapio_dils_burguer_novo.sql` — 9 categorias / 69
      produtos, **sem apagar nada** (regra inviolável): produtos de mesmo nome são atualizados (mantêm o `id`,
      logo receitas de estoque e histórico seguem ligados); os que mudaram de nome são **renomeados** (DB Burger
      25 → "DB Burger Pro", DB Salada 29 → "Pro", DB Chicken 34 → "Pro" (o dono trocou "2.0" por "Pro" em
      25/11; o script aceita também o nome "2.0" de uma execução anterior), Fritas/Mousse/Sucos/Refri 2 L ganham
      gramas/ml no nome, doses perdem "(dose)"); os novos são criados (setor Bar para Bebidas e Drinks & Doses;
      subgrupos de Drinks vão na descrição: "Sem álcool", "Aditivado (com álcool)", "Dose"); o que saiu da lista
      (DB Burguinho, DB Saladinha, DB Mini Chicken — categoria "Kids / Mini") fica **escondido** (`ativo=false`),
      não excluído. Cria cópia `bkp_cardapio_produtos_20261124`/`bkp_cardapio_categorias_20261124` (RLS ligado,
      só na 1ª execução). A ordem da lista vira a ordem na tela via `created_at`. Re-executável. Testado num
      Postgres em memória rodando antes o 032: 0 divergências contra a lista do dono, ids preservados, outro
      restaurante intacto. Garçom (`ComandaGarcom.jsx`): **categoria sem produto ativo não aparece** e a categoria
      selecionada é sempre uma válida. Observação: "Refil de Refrigerante (17,99)" ficou em Hambúrgueres, como na
      lista do dono.

- [x] **Relatórios certos: dia da venda por fuso e horário de funcionamento (04/12).** Causa do erro relatado: as
      telas filtravam e agrupavam por data em **UTC** (em Cuiabá, o dia "04/12" ia das 20h de 03/12 às 19h59 de
      04/12). Agora o dia é calculado em `src/lib/diaComercial.js` (fuso do restaurante + horário por dia da
      semana + folga depois de fechar; sem configuração, usa o fuso do aparelho e vira à meia-noite). Vale para
      Relatórios (e PDF/CSV, com colunas "Dia da venda" e "Fechada em"), 10% da casa, Histórico de pedidos e
      Notinhas de hoje (`vendas.js`, `dateRanges.js`). Consultas **paginadas** (`buscarTudo.js`) porque o
      Supabase corta em 1.000 linhas. Tela nova **Gestão › Horário de funcionamento** (`FuncionamentoAdmin.jsx`).
      **Comanda fechada em outro dia comercial** pergunta "Em qual dia entra no relatório?" (dia da abertura
      marcado, hoje ou outro entre eles; `DiaDoRelatorio.jsx`, no garçom e no caixa) e grava
      `comandas.data_relatorio` ainda com a comanda aberta. SQL `044_funcionamento_relatorios.sql` (aditivo:
      tabela `funcionamento_config` + coluna); sem ele o app segue funcionando (sem pergunta, dia à meia-noite).
      Nenhum dado antigo é alterado. Regras são **por restaurante** (o sistema atende vários).
      **Próximas fases aprovadas em conversa, aguardando início:** 2) visual tecnológico da equipe (estilo D com
      animações; barra do pedido muda de cor a cada 5 min: azul até 5, amarela 5–10, vermelha 10+; cozinha escura);
      3) tela do cliente mais elegante (mostrar desenho antes; QR iguais); 4) sistema mais intuitivo e páginas
      reorganizadas com cara de site profissional (pedido do dono em 04/12); 5) chatbot na Gestão que responde sobre
      o próprio restaurante (a confirmar: perguntas prontas sem custo ou IA paga).

- [x] **Fase 2: visual tecnológico das telas da equipe (04/12).** Sem mudar rotas, dados ou comandas/QR; o único SQL é o
      `045_cores_degrade.sql` (duas colunas opcionais). Tudo fica em `src/equipe.css`, preso à classe `.equipe` do `AppLayout` (tela do cliente,
      página inicial, login e super admin **não mudam**). **Todas as telas da equipe são escuras** (a notinha
      continua branca como papel e a etiqueta de QR sai preta no branco); a cor de destaque continua a de cada restaurante (`buildStaffThemeVars` em `theme.js`). Fontes
      Space Grotesk + JetBrains Mono (Google Fonts, carregadas só nas telas da equipe). Referência de gosto do
      dono: paysec.com.br (fundo escuro azulado, bordas finas, ícone em quadradinho, botão com brilho suave).
      Cozinha: cronômetro correndo, **barra que muda de cor a cada 5 min** (azul até 5, amarela 5–10, vermelha
      10+; enche em 15), pedido novo entra piscando, pronto sai deslizando, contadores Novos/Preparando/
      Atrasados, selo "ao vivo" ligado ao tempo real. Garçom: total que conta (`ValorAnimado.jsx`), etiquetas
      de situação; no celular os itens da comanda viram bloquinhos (sem rolar de lado). Gestão em grupos
      **Vendas / Cardápio e estoque / Configurações**. Emojis trocados por ícones de linha (`Icone.jsx`),
      sem emoji nas categorias (`categoriaEmoji.js` removido). Quem desliga animações no aparelho vê tudo
      parado (só o pedido novo ainda pisca a borda). Testado no navegador com banco de mentira (computador e
      375 px); não testado com o banco real.
      **Tela inicial refeita (04/12, o dono achou "muito IA"; escolheu a opção B):** dois blocos grandes,
      Garçom (nº de comandas abertas) e Cozinha (pedidos na fila e atrasados),
      faixa **Gestão** (pede senha) e link **Rádio**; data e hora no alto. Os atalhos do topo ficam escondidos
      só em `/gestao`. **Sem valores de venda nessa tela** (dinheiro só depois da senha). Limites de tempo do
      pedido em `src/lib/tempoPedido.js`. O dono não quer cara genérica de IA (cartões iguais com ícone e
      frase): preferir informação real do restaurante na tela.
      **Fundo em degradê em todas as telas da equipe, escolhido por restaurante (04/12):** grade fina com
      uma luz em cima à esquerda e outra embaixo à direita. Gestão › Identidade visual › "Cores do fundo":
      combinações prontas ou duas cores livres (`CoresDoFundo.jsx`, `lib/cores.js`); vazio = cor principal +
      verde-água. Imagem de fundo cadastrada continua valendo no lugar do degradê. `lib/restaurante.js` busca o
      restaurante sem essas colunas se o SQL 045 ainda não rodou. Cores claras fixas do `App.css` ganharam
      versão escura no fim do `equipe.css`: **cor nova no `App.css` precisa ser conferida no fundo escuro.**
      SQL testado no PGlite; telas testadas com banco de mentira.

- [x] **Fase 3: visual novo também fora das telas da equipe (04/12).** Pedido: "mude todas as telas
      inclusive a do cliente, sem mudar os QR codes". Rotas, links, IDs e dados **não mudam**.
      **Tela do cliente (QR, `/c/:id`) é clara** (opção B escolhida pelo dono): topo escuro com grade e o
      degradê do restaurante, total em destaque que conta, cardápio na cor principal, chamar garçom/pedir
      conta, fidelidade, pedidos com barra de andamento (Recebido / Em preparo / Entregue); telas de
      comanda livre, boas-vindas e "comanda não encontrada" na mesma linguagem. A cor do texto sobre o
      botão se ajusta para cor clara (`--cc-sobre`). **Página inicial, login e super admin continuam
      laranja e preto**, no mesmo estilo (mesmos textos na página inicial; funcionalidades agrupadas em
      Salão/Cozinha/Caixa/Gestão). Fontes carregadas por `src/lib/fontes.js`.
      SQL `046_comanda_publica_cores.sql`: mesma `comanda_publica` da 037 devolvendo também
      `cor_degrade_1/2` (precisa do 045; sem rodar o 046 a tela do cliente usa as cores padrão).
      **Quem mudar `comanda_publica` depois deve partir da 046.** SQL testado no PGlite; telas testadas
      no navegador com banco de mentira (computador e 375 px), não testadas com o banco real.

- [x] **Fase 4: sistema mais fácil de usar (08/12).** Sem SQL, sem mudar rotas, dados ou QR.
      **Resumo do dia no topo da Gestão** (`ResumoDoDia.jsx`, só depois da senha): vendas sem o 10% no dia
      comercial, comparação com o mesmo dia da semana passada, comandas pagas, média, em aberto, formas de
      pagamento, 3 mais vendidos e "Precisa da sua atenção" (comanda de outro dia, estoque baixo,
      fidelidade pendente). Conta única com os Relatórios (`faturamentoDe`/`totalPorForma` em
      `lib/vendas.js`). **Garçom:** a barra de baixo é o único "Enviar para a cozinha"/"Fechar comanda"
      (fechar → Continuar → Confirmar pagamento); dividir/transferir/cancelar/remover aparecem ao tocar no
      item; valor avulso é um link. **Avisos de "deu certo"** com `avisar()` (`lib/avisos.js`) nas telas da
      equipe. **Confirmações dizem o que vai acontecer** (`ConfirmButton` aceita `aviso`): excluir categoria
      **apaga os produtos dela** (cascade no banco) e excluir comanda física **mata o QR impresso**.
      Textos curtos: manter assim em tela nova. Testado no navegador com banco de mentira (computador e
      375 px); não testado com o banco real.

- [x] **Tela separada para o Bar (08/12).** Pedido do dono antes da Fase 5. Cada restaurante liga em
      **Gestão › Cardápio › aba "Cozinha e Bar"** (`restaurants.bar_separado`, padrão **desligado** = tudo na
      Cozinha, como antes). Ligado: rota **/bar** (mesma tela da Cozinha, `CozinhaHome tela="bar"`), aba "Bar" no
      topo, bloco Bar na tela inicial, Cozinha sem os itens do Bar (item sem setor é da Cozinha), botão do garçom
      vira "Enviar pedido", avisos push por setor (área `bar`) e nome "Bar" no rádio. A mesma aba tem as duas
      listas de produtos com um toque para mudar de lado (vale para os próximos pedidos). Valor lido do login e
      reconferido a cada 60 s (`useBarSeparado`, passado pelo `Outlet context` do `AppLayout`). SQL
      `047_tela_do_bar.sql` (aditivo; troca a regra de áreas do push e a função do aviso de pedido novo) e
      `048_dils_sucos_na_cozinha.sql` (só Dil's: sucos são feitos pela cozinha). Substitui a antiga "Opção A:
      fila única". Aparelho que já tinha avisos ligados e virar o do bar precisa desligar e ligar de novo na aba Bar.

- [x] **Nova marca: ALP.pdv — Soluções Inteligentes (14/12).** O sistema deixou de se chamar Thiro.pedido.
      Cores da logo (`lib/theme.js`, `ALP`): laranja `#f47824`, azul-marinho `#0a2842`. **Logo do sistema (opção escolhida pelo dono): ALP + notinha com visto.** Artes em `public/`
      (`alp-logo-negativa.png`, `logo.png`, `logo-simbolo.png` = ícone, `alp-compartilhar.png`),
      desenhadas em vetor a partir da logo ALP (`Downloads/agencia-marketing/public/marca`). Restaurante **sem cor, degradê ou imagem próprios**
      (`usaVisualAlp`) usa o visual ALP (fundo marinho, classe `.equipe.alp`); quem personalizou continua igual.
      O azul antigo `#1d4ed8` gravado no banco conta como "não escolheu" (`corEscolhida`); salvar sem cor própria
      grava vazio. Gestão › Identidade visual ganhou **temas prontos** (`TEMAS` em `lib/cores.js`).
      **Endereço:** `alppdv.vercel.app` (aprovado pelo dono em 14/12). `vercel.json` encaminha (307) tudo de
      `thiro-pedido.vercel.app` para o mesmo caminho no novo, **menos `/api/`** (o banco envia os avisos para lá)
      e `/sw.js`. **Nunca remover o domínio antigo nem esse encaminhamento: os QR impressos dependem deles.**
      **Não mudam:** as rotas dos QR, o domínio
      interno dos logins da equipe (`equipe.thiropedido.app`), chaves de `localStorage` e nome das salas do rádio.

## Como trabalhar neste projeto

- O usuário (Thiago) não é técnico — explique passos em português simples, sem jargão
  desnecessário, e confirme antes de rodar comandos que ele não pediu
- Sempre que uma fase for concluída, resuma o que foi feito e o que falta, do jeito que está
  documentado aqui, para manter esse arquivo atualizado como fonte de verdade do projeto
- Já existe um cardápio de exemplo (enviado separadamente ao usuário) com hambúrgueres,
  acompanhamentos, bebidas e sobremesas — pode ser usado como base pra Fase 2, mas o cardápio real
  da hamburgueria ainda não foi fornecido
