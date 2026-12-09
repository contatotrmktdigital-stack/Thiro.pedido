import { useEffect, useState } from "react";
import { useParams, Link, useOutletContext } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../context/AuthContext";
import ConfirmButton from "../../components/ConfirmButton";
import DiaDoRelatorio from "../../components/DiaDoRelatorio";
import { diasParaEscolher, gravarDiaDoRelatorio } from "../../lib/funcionamento";
import Notinha from "../../components/Notinha";
import PixQrCode from "../../components/PixQrCode";
import ValorAnimado from "../../components/ValorAnimado";
import Icone from "../../components/Icone";
import { avisar } from "../../lib/avisos";
import { useOrigem } from "../../lib/origem";
import { calcularFechamento } from "../../lib/fechamento";
import VisitaFidelidade from "../../components/VisitaFidelidade";
import ValorRecebido from "../../components/ValorRecebido";
import PagamentoDividido from "../../components/PagamentoDividido";
import DividirItem from "../../components/DividirItem";
import BotaoImprimirConta from "../../components/BotaoImprimirConta";
import { useImpressaoConfig } from "../../lib/impressao/useImpressaoConfig";
import { montarConta } from "../../lib/impressao/cupom";
import { imprimirCupom } from "../../lib/impressao/imprimir";
import { mensagemErroDividido, novaParte, situacaoDinheiro, validarPartes } from "../../lib/dinheiro";

function formatMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

const LABEL_PAGAMENTO = {
  dinheiro: "Dinheiro",
  debito: "Cartão de débito",
  credito: "Cartão de crédito",
  pix: "Pix",
};

export default function ComandaGarcom() {
  const { comandaId } = useParams();
  const { barSeparado } = useOutletContext();
  const { restaurant } = useAuth();
  const { origem, basePedidos } = useOrigem();
  const { config: cfgImpressao } = useImpressaoConfig();

  const [comanda, setComanda] = useState(null);
  const [itens, setItens] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [buscaProduto, setBuscaProduto] = useState("");
  const [carrinho, setCarrinho] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState(null);
  const [produtoParaObservacao, setProdutoParaObservacao] = useState(null);
  const [observacaoModal, setObservacaoModal] = useState("");

  const [taxaServico, setTaxaServico] = useState(true);
  const [formaPagamento, setFormaPagamento] = useState("");
  const [valorRecebido, setValorRecebido] = useState("");
  const [dividindo, setDividindo] = useState(false);
  const [partes, setPartes] = useState([]);
  const [pagamentos, setPagamentos] = useState([]);
  const [itemParaDividir, setItemParaDividir] = useState(null);
  const [divisoes, setDivisoes] = useState([]);
  const [fechando, setFechando] = useState(false);
  const [escolhaDeDia, setEscolhaDeDia] = useState(null);
  const [confirmandoPagamento, setConfirmandoPagamento] = useState(false);
  const [revisandoFechamento, setRevisandoFechamento] = useState(false);
  const [editandoNome, setEditandoNome] = useState(false);
  const [nomeEdit, setNomeEdit] = useState("");
  const [salvandoNome, setSalvandoNome] = useState(false);
  const [notinhaTelaCheia, setNotinhaTelaCheia] = useState(false);
  const [valorAvulso, setValorAvulso] = useState("");
  const [descricaoAvulso, setDescricaoAvulso] = useState("");
  const [lancandoAvulso, setLancandoAvulso] = useState(false);
  const [itemParaRemover, setItemParaRemover] = useState(null);
  const [senhaRemocao, setSenhaRemocao] = useState("");
  const [erroSenhaRemocao, setErroSenhaRemocao] = useState("");
  const [verificandoSenha, setVerificandoSenha] = useState(false);
  // O que fica escondido até precisar: opções de um item e o valor avulso.
  const [itemAberto, setItemAberto] = useState(null);
  const [avulsoAberto, setAvulsoAberto] = useState(false);

  const loadTudo = async () => {
    setLoading(true);
    setError("");

    const [comandaResult, itensResult, categoriasResult, produtosResult] = await Promise.all([
      supabase
        .from("comandas")
        .select(
          "id, status, tipo, mesa_numero, cliente_nome, cliente_telefone, endereco_entrega, taxa_entrega, taxa_servico, desconto_pct, valor_desconto, forma_pagamento, valor_total, fechada_at, created_at, comandas_fisicas(numero)"
        )
        .eq("id", comandaId)
        .single(),
      supabase
        .from("comanda_itens")
        .select("id, nome_produto, preco_unitario, quantidade, produto_id, status, observacao")
        .eq("comanda_id", comandaId)
        .order("created_at"),
      supabase.from("categorias").select("id, nome").order("created_at"),
      supabase
        .from("produtos")
        .select("id, nome, preco, categoria_id, ativo")
        .eq("ativo", true)
        .order("created_at"),
    ]);

    if (comandaResult.error) setError(comandaResult.error.message);
    else if (itensResult.error) setError(itensResult.error.message);
    else if (categoriasResult.error) setError(categoriasResult.error.message);
    else if (produtosResult.error) setError(produtosResult.error.message);
    else {
      setComanda(comandaResult.data);
      setTaxaServico(comandaResult.data.taxa_servico);
      setItens(itensResult.data || []);
      // só mostra categorias que têm produto ativo (categoria vazia some da tela do garçom)
      const categoriasComProduto = (categoriasResult.data || []).filter((c) =>
        (produtosResult.data || []).some((p) => p.categoria_id === c.id)
      );
      setCategorias(categoriasComProduto);
      setProdutos(produtosResult.data || []);
      setCategoriaSelecionada((atual) =>
        categoriasComProduto.some((c) => c.id === atual) ? atual : (categoriasComProduto[0]?.id ?? null)
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    loadTudo();

    const channel = supabase
      .channel(`comanda-${comandaId}-itens`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "comanda_itens", filter: `comanda_id=eq.${comandaId}` },
        () => loadTudo()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comandaId]);

  // Clicar num item do cardápio abre um pop-up perguntando a observação (opcional). Só depois
  // de confirmar ali é que o item entra na lista local "a enviar" — nada é gravado ainda, e a
  // cozinha não vê nada até o garçom clicar em "Enviar para a cozinha".
  const handleAddProduto = (produto) => {
    setProdutoParaObservacao(produto);
    setObservacaoModal("");
  };

  const handleConfirmarAdicionarAoCarrinho = () => {
    const produto = produtoParaObservacao;
    if (!produto) return;
    const observacao = observacaoModal.trim() || null;

    setCarrinho((atual) => {
      // Só junta na mesma linha (soma quantidade) se nenhum dos dois tiver observação —
      // itens com observação diferente ficam em linhas separadas de propósito, pra cozinha
      // não perder o pedido especial de um item específico.
      if (!observacao) {
        const indice = atual.findIndex((linha) => linha.produto_id === produto.id && !linha.observacao);
        if (indice >= 0) {
          const copia = [...atual];
          copia[indice] = { ...copia[indice], quantidade: copia[indice].quantidade + 1 };
          return copia;
        }
      }
      return [
        ...atual,
        {
          chave: `${produto.id}-${Date.now()}-${Math.random()}`,
          produto_id: produto.id,
          nome_produto: produto.nome,
          preco_unitario: produto.preco,
          quantidade: 1,
          observacao,
        },
      ];
    });
    setProdutoParaObservacao(null);
    setObservacaoModal("");
  };

  const handleAlterarQuantidadeCarrinho = (chave, delta) => {
    setCarrinho((atual) =>
      atual
        .map((linha) => (linha.chave === chave ? { ...linha, quantidade: linha.quantidade + delta } : linha))
        .filter((linha) => linha.quantidade > 0)
    );
  };

  const handleEnviarParaCozinha = async () => {
    if (!restaurant?.id || carrinho.length === 0) return;

    setEnviando(true);
    setError("");

    const { error: insertError } = await supabase.from("comanda_itens").insert(
      carrinho.map((linha) => ({
        restaurant_id: restaurant.id,
        comanda_id: comandaId,
        produto_id: linha.produto_id,
        nome_produto: linha.nome_produto,
        preco_unitario: linha.preco_unitario,
        quantidade: linha.quantidade,
        observacao: linha.observacao,
        origem,
      }))
    );

    setEnviando(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    const enviados = carrinho.reduce((soma, l) => soma + l.quantidade, 0);
    setCarrinho([]);
    const destino = barSeparado ? "" : " para a cozinha";
    avisar(enviados === 1 ? `1 item enviado${destino}` : `${enviados} itens enviados${destino}`);
    await loadTudo();
  };

  const handleLancarValorAvulso = async () => {
    const valor = Math.round(Number(String(valorAvulso).replace(",", ".")) * 100) / 100;
    if (!Number.isFinite(valor) || valor <= 0) {
      setError("Informe um valor avulso maior que zero.");
      return;
    }

    setLancandoAvulso(true);
    setError("");

    // Entra já como "entregue" pra não aparecer na fila da cozinha (não tem preparo).
    const { error: insertError } = await supabase.from("comanda_itens").insert({
      restaurant_id: restaurant.id,
      comanda_id: comandaId,
      produto_id: null,
      nome_produto: "Valor avulso",
      preco_unitario: valor,
      quantidade: 1,
      observacao: descricaoAvulso.trim() || null,
      status: "entregue",
      origem,
    });

    setLancandoAvulso(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setValorAvulso("");
    setDescricaoAvulso("");
    setAvulsoAberto(false);
    avisar(`${formatMoeda(valor)} adicionado à conta`);
    setConfirmandoPagamento(false);
    setRevisandoFechamento(false);
    await loadTudo();
  };

  const handleAlterarQuantidade = async (item, delta) => {
    const novaQuantidade = item.quantidade + delta;
    setBusy(true);
    setError("");

    const { error: saveError } =
      novaQuantidade <= 0
        ? await supabase.from("comanda_itens").delete().eq("id", item.id)
        : await supabase.from("comanda_itens").update({ quantidade: novaQuantidade }).eq("id", item.id);

    setBusy(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    if (novaQuantidade <= 0) avisar(`${item.nome_produto} saiu da conta`);
    await loadTudo();
  };

  const handleConfirmarRemocaoComSenha = async (e) => {
    e.preventDefault();
    if (!restaurant?.admin_pin_hash) {
      setErroSenhaRemocao("A gestão ainda não criou a senha de administração.");
      return;
    }

    setVerificandoSenha(true);
    setErroSenhaRemocao("");
    const { data: senhaOk, error: rpcError } = await supabase.rpc("verify_admin_pin", {
      p_restaurant_id: restaurant.id,
      p_pin: senhaRemocao,
    });
    setVerificandoSenha(false);

    if (rpcError) {
      setErroSenhaRemocao(rpcError.message);
      return;
    }
    if (!senhaOk) {
      setErroSenhaRemocao("Senha da gestão incorreta.");
      setSenhaRemocao("");
      return;
    }

    const item = itemParaRemover;
    setItemParaRemover(null);
    setSenhaRemocao("");
    await handleCancelarItem(item);
  };

  const handleSalvarNome = async (e) => {
    e.preventDefault();
    const nome = nomeEdit.trim();
    // Na mesa o nome é opcional (vazio = sem nome); no delivery ele identifica o pedido.
    if (comanda.tipo === "delivery" && !nome) {
      setError("No delivery o nome do cliente é obrigatório.");
      return;
    }

    setSalvandoNome(true);
    setError("");
    const { data, error: updateError } = await supabase
      .from("comandas")
      .update({ cliente_nome: nome || null })
      .eq("id", comandaId)
      .select("id");
    setSalvandoNome(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }
    if (!data || data.length === 0) {
      setError("Não foi possível salvar o nome (nenhuma alteração foi salva). Tente de novo.");
      return;
    }
    setEditandoNome(false);
    avisar("Nome salvo");
    await loadTudo();
  };

  const handleCancelarItem = async (item) => {
    setBusy(true);
    setError("");
    const { error: updateError } = await supabase
      .from("comanda_itens")
      .update({ status: "cancelado" })
      .eq("id", item.id);
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setItemAberto(null);
    avisar(`${item.nome_produto} saiu da conta`);
    await loadTudo();
  };

  const LABEL_STATUS = {
    pendente: "Pendente",
    preparo: "Em preparo",
    pronto: "Pronto",
    entregue: "Entregue",
    cancelado: "Cancelado",
  };

  // Pagamento dividido já fechado: busca as partes pra mostrar na notinha.
  useEffect(() => {
    if (comanda?.status !== "fechada" || comanda?.forma_pagamento !== "dividido") {
      setPagamentos([]);
      return;
    }
    supabase
      .from("comanda_pagamentos")
      .select("forma, valor, valor_recebido, troco")
      .eq("comanda_id", comandaId)
      .order("created_at")
      .then(({ data }) => setPagamentos(data || []));
  }, [comanda?.status, comanda?.forma_pagamento, comandaId]);

  // Registro dos itens movidos/divididos que entraram ou saíram desta comanda.
  useEffect(() => {
    supabase
      .from("comanda_item_divisoes")
      .select("id, tipo, nome_produto, quantidade, valor, origem_rotulo, destino_rotulo, comanda_origem_id, garcom_nome, created_at")
      .or(`comanda_origem_id.eq.${comandaId},comanda_destino_id.eq.${comandaId}`)
      .order("created_at")
      .then(({ data }) => setDivisoes(data || []));
  }, [comandaId, itens]);

  if (loading) {
    return <p>Carregando comanda...</p>;
  }

  if (!comanda) {
    return <div className="error-box">Comanda não encontrada.</div>;
  }

  const itensValidos = itens.filter((item) => item.status !== "cancelado");
  const subtotal = itensValidos.reduce((soma, item) => soma + item.preco_unitario * item.quantidade, 0);
  const fechamento = calcularFechamento({
    subtotal,
    dezPorCentoDaCasa: taxaServico,
    descontoPct: comanda.status === "fechada" ? 0 : comanda.desconto_pct,
    taxaEntrega: comanda.tipo === "delivery" ? Number(comanda.taxa_entrega) || 0 : 0,
  });
  const { desconto: valorDesconto, taxaEntrega } = fechamento;
  const totalPrevisto = fechamento.total;
  const valorTaxaServico = fechamento.dezPorCento;
  // Pagamento em dinheiro: valor recebido -> troco (ou quanto falta).
  const dinheiro = formaPagamento === "dinheiro";
  const sd = situacaoDinheiro(valorRecebido, totalPrevisto);
  const msgDinheiro = "Informe o valor recebido em dinheiro (igual ou maior que o total).";
  // Pagamento dividido: várias partes que precisam somar o total.
  const vp = dividindo ? validarPartes(partes, totalPrevisto) : null;
  const msgDividido = "Confira as partes: cada uma precisa de forma e valor, e a soma tem de ser igual ao total.";
  const pagamentosNotinha = comanda.status === "fechada" ? pagamentos : dividindo && vp.ok ? vp.linhas : null;

  const notinhaComanda =
    comanda.status === "fechada"
      ? comanda
      : {
          ...comanda,
          taxa_servico: taxaServico,
          valor_desconto: valorDesconto,
          valor_total: totalPrevisto,
          forma_pagamento: dividindo && vp.ok ? "dividido" : formaPagamento || null,
          valor_recebido: dinheiro && sd.ok ? sd.recebido : null,
          troco: dinheiro && sd.ok ? sd.troco : null,
          fechada_at: null,
        };

  const alternarTaxaServico = async (ligado) => {
    setTaxaServico(ligado);
    if (comanda.status !== "aberta") return;
    const { data, error: updateError } = await supabase
      .from("comandas")
      .update({ taxa_servico: ligado })
      .eq("id", comandaId)
      .select("id");
    if (updateError || !data || data.length === 0) {
      setTaxaServico(!ligado);
      setError("Não foi possível atualizar o 10% da casa. Tente de novo.");
    }
  };

  // Se o restaurante ligou "imprimir a conta sozinha ao fechar", manda pra impressora logo após fechar.
  const imprimirAoFechar = (pagamentosDaConta) => {
    if (!cfgImpressao.imprimir_conta || !cfgImpressao.conta_ao_fechar) return;
    const conta = { ...notinhaComanda, fechada_at: new Date().toISOString() };
    imprimirCupom(
      montarConta({ restaurante: restaurant, comanda: conta, itens, pagamentos: pagamentosDaConta, config: cfgImpressao }),
      cfgImpressao,
      cfgImpressao.vias_conta
    );
  };

  // Comanda aberta em outro dia: antes de fechar, pergunta em qual dia ela entra no relatório.
  // Devolve true quando pode seguir com o fechamento.
  const resolverDia = async (diaEscolhido) => {
    setFechando(true);
    setError("");
    try {
      if (!diaEscolhido) {
        const dias = await diasParaEscolher(restaurant.id, comanda.created_at);
        if (!dias) return true;
        setEscolhaDeDia(dias);
        setFechando(false);
        return false;
      }
      const falha = await gravarDiaDoRelatorio(comandaId, diaEscolhido);
      if (!falha) {
        setEscolhaDeDia(null);
        return true;
      }
      setError(falha);
    } catch (e) {
      setError(`Não foi possível conferir o dia da comanda: ${e.message}`);
    }
    setEscolhaDeDia(null);
    setFechando(false);
    return false;
  };

  const handleFecharComanda = async (diaEscolhido) => {
    if (dividindo) {
      if (!vp.ok) {
        setError(msgDividido);
        return;
      }
      if (!(await resolverDia(diaEscolhido))) return;
      const { error: rpcError } = await supabase.rpc("fechar_comanda_dividida", {
        p_comanda_id: comandaId,
        p_taxa_servico: taxaServico,
        p_valor_desconto: valorDesconto,
        p_valor_taxa_servico: valorTaxaServico,
        p_valor_total: totalPrevisto,
        p_partes: vp.linhas.map((l) => ({ forma: l.forma, valor: l.valor, valor_recebido: l.valor_recebido })),
      });
      setFechando(false);
      if (rpcError) {
        setError(mensagemErroDividido(rpcError.message));
        return;
      }
      setDividindo(false);
      setPartes([]);
      setConfirmandoPagamento(false);
      avisar(`Comanda fechada · ${formatMoeda(totalPrevisto)} · pagamento dividido`);
      await loadTudo();
      imprimirAoFechar(vp.linhas);
      return;
    }

    if (!formaPagamento) {
      setError("Escolha a forma de pagamento.");
      return;
    }
    if (dinheiro && !sd.ok) {
      setError(msgDinheiro);
      return;
    }

    if (!(await resolverDia(diaEscolhido))) return;

    const { data: fechada, error: updateError } = await supabase
      .from("comandas")
      .update({
        status: "fechada",
        taxa_servico: taxaServico,
        forma_pagamento: formaPagamento,
        valor_recebido: dinheiro ? sd.recebido : null,
        troco: dinheiro ? sd.troco : null,
        valor_desconto: valorDesconto,
        valor_total: totalPrevisto,
        valor_taxa_servico: valorTaxaServico,
        fechada_at: new Date().toISOString(),
      })
      .eq("id", comandaId)
      .select("id");

    setFechando(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    if (!fechada || fechada.length === 0) {
      setError(
        "Não foi possível confirmar o fechamento (nenhuma alteração foi salva). Tente novamente e, se continuar, avise o suporte."
      );
      return;
    }
    avisar(`Comanda fechada · ${formatMoeda(totalPrevisto)} · ${LABEL_PAGAMENTO[formaPagamento]}`);
    await loadTudo();
    imprimirAoFechar(null);
  };

  return (
    <div>
      <p>
        <Link to={basePedidos}>&larr; Voltar</Link>
      </p>

      {error && <div className="error-box">{error}</div>}

      {escolhaDeDia && (
        <DiaDoRelatorio
          abertura={escolhaDeDia.abertura}
          hoje={escolhaDeDia.hoje}
          ocupado={fechando}
          onConfirmar={(dia) => handleFecharComanda(dia)}
          onCancelar={() => setEscolhaDeDia(null)}
        />
      )}

      <div className="card">
        {comanda.status === "aberta" && (
          <div className="comanda-total-topo">
            <span>Total</span>
            <strong>
              <ValorAnimado valor={subtotal} />
            </strong>
          </div>
        )}
        {comanda.tipo === "mesa" && (
          <>
            <h2>Mesa {comanda.mesa_numero}</h2>
            <p style={{ color: "var(--color-text-muted)", marginTop: -8 }}>
              Comanda {comanda.comandas_fisicas?.numero}
              {comanda.cliente_nome ? ` · ${comanda.cliente_nome}` : ""}
            </p>
          </>
        )}
        {comanda.tipo === "balcao" && (
          <>
            <h2>Balcão</h2>
            <p style={{ color: "var(--color-text-muted)", marginTop: -8 }}>{comanda.cliente_nome}</p>
          </>
        )}
        {comanda.tipo === "delivery" && (
          <>
            <h2>Delivery{comanda.cliente_nome ? ` — ${comanda.cliente_nome}` : ""}</h2>
            {(comanda.cliente_telefone || comanda.endereco_entrega) && (
              <p style={{ color: "var(--color-text-muted)", marginTop: -8 }}>
                {[comanda.cliente_telefone, comanda.endereco_entrega].filter(Boolean).join(" · ")}
              </p>
            )}
          </>
        )}

        {comanda.status === "aberta" && ["mesa", "delivery"].includes(comanda.tipo) && (
          <div className="comanda-nome">
            {editandoNome ? (
              <form onSubmit={handleSalvarNome} className="comanda-nome-form">
                <input
                  value={nomeEdit}
                  onChange={(e) => setNomeEdit(e.target.value)}
                  placeholder="Nome do cliente"
                  maxLength={60}
                  autoFocus
                />
                <button className="btn-primary" type="submit" disabled={salvandoNome}>
                  {salvandoNome ? "Salvando..." : "Salvar"}
                </button>
                <button
                  className="btn-secondary"
                  type="button"
                  disabled={salvandoNome}
                  onClick={() => setEditandoNome(false)}
                >
                  Cancelar
                </button>
              </form>
            ) : (
              <button
                type="button"
                className="comanda-nome-link"
                onClick={() => {
                  setNomeEdit(comanda.cliente_nome || "");
                  setEditandoNome(true);
                }}
              >
                {comanda.cliente_nome ? "Editar nome do cliente" : "+ Adicionar nome do cliente"}
              </button>
            )}
          </div>
        )}

        {itens.length === 0 ? (
          <p style={{ color: "var(--color-text-muted)" }}>Nenhum item lançado ainda.</p>
        ) : (
          <table className="table-list itens-tabela">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qtd.</th>
                <th>Subtotal</th>
                <th>Status</th>
                {comanda.status === "aberta" && <th></th>}
              </tr>
            </thead>
            <tbody>
              {itens.map((item) => (
                <tr key={item.id} style={item.status === "cancelado" ? { opacity: 0.55 } : undefined}>
                  <td style={item.status === "cancelado" ? { textDecoration: "line-through" } : undefined}>
                    {comanda.status === "aberta" && item.status !== "cancelado" ? (
                      <button
                        type="button"
                        className="item-toque"
                        aria-expanded={itemAberto === item.id}
                        onClick={() => setItemAberto((atual) => (atual === item.id ? null : item.id))}
                      >
                        <span>
                          {item.nome_produto}
                          {item.observacao && <small className="item-obs">Obs: {item.observacao}</small>}
                        </span>
                        <Icone nome="seta" tamanho={16} />
                      </button>
                    ) : (
                      <>
                        {item.nome_produto}
                        {item.observacao && <small className="item-obs">Obs: {item.observacao}</small>}
                      </>
                    )}
                  </td>
                  <td>{item.quantidade}</td>
                  <td>{formatMoeda(item.preco_unitario * item.quantidade)}</td>
                  <td>
                    <span
                      className={`status-pill ${["pronto", "entregue"].includes(item.status) ? "active" : "inactive"}`}
                    >
                      {LABEL_STATUS[item.status] || item.status}
                    </span>
                  </td>
                  {comanda.status === "aberta" && (
                    <td>
                      <div className="item-acoes">
                      {item.status === "pendente" && (
                        <>
                          <button
                            className="btn-secondary"
                            disabled={busy}
                            onClick={() => handleAlterarQuantidade(item, -1)}
                            style={{ width: "auto", padding: "4px 10px" }}
                          >
                            -
                          </button>
                          <button
                            className="btn-secondary"
                            disabled={busy}
                            onClick={() => handleAlterarQuantidade(item, 1)}
                            style={{ width: "auto", padding: "4px 10px" }}
                          >
                            +
                          </button>
                        </>
                      )}
                      {itemAberto === item.id && item.status !== "cancelado" && (
                        <button
                          className="btn-secondary"
                          disabled={busy}
                          onClick={() => setItemParaDividir(item)}
                          style={{ padding: "4px 10px" }}
                        >
                          Dividir / transferir
                        </button>
                      )}
                      {itemAberto === item.id && ["pendente", "preparo"].includes(item.status) && (
                        <ConfirmButton
                          disabled={busy}
                          onConfirm={() => handleCancelarItem(item)}
                          style={{ padding: "4px 10px" }}
                          confirmLabel={`Cancelar ${item.quantidade}x ${item.nome_produto}?`}
                        >
                          Cancelar item
                        </ConfirmButton>
                      )}
                      {itemAberto === item.id && ["pronto", "entregue"].includes(item.status) &&
                        (origem === "gestao" || item.nome_produto === "Valor avulso" ? (
                          <ConfirmButton
                            disabled={busy}
                            onConfirm={() => handleCancelarItem(item)}
                            style={{ padding: "4px 10px" }}
                            confirmLabel={
                              item.nome_produto === "Valor avulso"
                                ? "Remover valor avulso?"
                                : "Já foi entregue — remover mesmo assim?"
                            }
                          >
                            Remover da conta
                          </ConfirmButton>
                        ) : (
                          <button
                            className="btn-secondary"
                            disabled={busy}
                            onClick={() => {
                              setItemParaRemover(item);
                              setSenhaRemocao("");
                              setErroSenhaRemocao("");
                            }}
                            style={{ padding: "4px 10px" }}
                          >
                            Remover da conta
                          </button>
                        ))}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {comanda.status === "aberta" && itens.some((item) => item.status !== "cancelado") && (
          <p className="item-dica">Toque no item para mais opções.</p>
        )}
      </div>

      {divisoes.length > 0 && (
        <div className="card">
          <h2>Itens divididos ou transferidos</h2>
          <ul className="di-registro">
            {divisoes.map((d) => {
              const saiu = d.comanda_origem_id === comandaId;
              return (
                <li key={d.id}>
                  {saiu ? "↪" : "↩"} {d.quantidade}x {d.nome_produto}
                  {d.tipo === "igual" ? " (parte)" : ""} {saiu ? "→" : "←"} {saiu ? d.destino_rotulo : d.origem_rotulo} ·{" "}
                  {formatMoeda(d.valor)}
                  {d.garcom_nome ? ` · por ${d.garcom_nome}` : ""} ·{" "}
                  {new Date(d.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {itemParaDividir && (
        <DividirItem
          item={itemParaDividir}
          comandaId={comandaId}
          onClose={() => setItemParaDividir(null)}
          onDone={async () => {
            setItemParaDividir(null);
            avisar("Item dividido ou transferido");
            await loadTudo();
          }}
        />
      )}

      {itemParaRemover && (
        <div className="modal-backdrop" onClick={() => setItemParaRemover(null)}>
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleConfirmarRemocaoComSenha}
          >
            <h2 style={{ marginTop: 0 }}>Remover da conta</h2>
            <p style={{ color: "var(--color-text-muted)", marginTop: -8 }}>
              {itemParaRemover.quantidade}x {itemParaRemover.nome_produto} já foi preparado.
              Peça a senha da gestão para remover.
            </p>
            {erroSenhaRemocao && <div className="error-box">{erroSenhaRemocao}</div>}
            <div className="field">
              <label>Senha da gestão</label>
              <input
                type="password"
                inputMode="numeric"
                value={senhaRemocao}
                onChange={(e) => setSenhaRemocao(e.target.value)}
                autoFocus
                required
              />
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <button
                className="btn-primary btn-accent"
                type="submit"
                disabled={verificandoSenha}
                style={{ width: "auto", padding: "10px 18px" }}
              >
                {verificandoSenha ? "Verificando..." : "Remover da conta"}
              </button>
              <button
                className="btn-secondary"
                type="button"
                onClick={() => setItemParaRemover(null)}
                style={{ width: "auto", padding: "10px 18px" }}
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {comanda.status === "fechada" ? (
        <div className="card">
          <p style={{ textAlign: "center", color: "var(--color-text-muted)", marginTop: -4 }}>
            Mostre ao cliente.
          </p>
          <Notinha restaurantName={restaurant?.name} comanda={notinhaComanda} itens={itens} pagamentos={pagamentosNotinha} />
          <button
            className="btn-secondary"
            onClick={() => setNotinhaTelaCheia(true)}
            style={{ width: "auto", padding: "8px 16px", margin: "12px auto 0", display: "block" }}
          >
            Ver em tela cheia
          </button>
          <BotaoImprimirConta comanda={notinhaComanda} itens={itens} pagamentos={pagamentosNotinha} style={{ margin: "8px auto 0", display: "block" }} />
        </div>
      ) : (
        <>
          <div className="card">
            <h2>Cardápio</h2>

            <div className="field">
              <label>Buscar produto</label>
              <input
                value={buscaProduto}
                onChange={(e) => setBuscaProduto(e.target.value)}
                placeholder="Digite o nome do item (ex: coca, x-bacon...)"
              />
            </div>

            {categorias.length === 0 ? (
              <p style={{ color: "var(--color-text-muted)" }}>Nenhum item no cardápio ainda.</p>
            ) : buscaProduto.trim() ? (
              (() => {
                const encontrados = produtos.filter((p) =>
                  p.nome.toLowerCase().includes(buscaProduto.trim().toLowerCase())
                );
                return encontrados.length === 0 ? (
                  <p style={{ color: "var(--color-text-muted)" }}>
                    Nenhum produto encontrado com "{buscaProduto}".
                  </p>
                ) : (
                  <div className="role-grid">
                    {encontrados.map((produto) => (
                      <button
                        key={produto.id}
                        className="btn-secondary produto-botao"
                        onClick={() => handleAddProduto(produto)}
                        style={{ width: "100%", textAlign: "left", padding: "12px 14px" }}
                      >
                        <strong>{produto.nome}</strong>
                        <span className="produto-preco">
                          {Number(produto.preco).toLocaleString("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          })}
                        </span>
                      </button>
                    ))}
                  </div>
                );
              })()
            ) : (
              <div className="cardapio-layout">
                <div className="categoria-sidebar">
                  {categorias.map((categoria) => {
                    const quantidade = produtos.filter((p) => p.categoria_id === categoria.id).length;
                    return (
                      <button
                        key={categoria.id}
                        type="button"
                        className={`categoria-sidebar-item${categoriaSelecionada === categoria.id ? " ativa" : ""}`}
                        onClick={() => setCategoriaSelecionada(categoria.id)}
                      >
                        <span>{categoria.nome}</span>
                        <span className="categoria-contagem">{quantidade} {quantidade === 1 ? "item" : "itens"}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="produtos-area">
                  {produtos.filter((p) => p.categoria_id === categoriaSelecionada).length === 0 ? (
                    <p style={{ color: "var(--color-text-muted)" }}>Nenhum item nessa categoria.</p>
                  ) : (
                    <div className="role-grid">
                      {produtos
                        .filter((p) => p.categoria_id === categoriaSelecionada)
                        .map((produto) => (
                          <button
                            key={produto.id}
                            className="btn-secondary produto-botao"
                            onClick={() => handleAddProduto(produto)}
                            style={{ width: "100%", textAlign: "left", padding: "12px 14px" }}
                          >
                            <strong>{produto.nome}</strong>
                            <span className="produto-preco">
                              {Number(produto.preco).toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                              })}
                            </span>
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {produtoParaObservacao && (
            <div className="modal-backdrop" onClick={() => setProdutoParaObservacao(null)}>
              <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <h2 style={{ marginTop: 0 }}>{produtoParaObservacao.nome}</h2>
                <p style={{ color: "var(--color-text-muted)", marginTop: -8 }}>
                  {formatMoeda(produtoParaObservacao.preco)}
                </p>
                <div className="field">
                  <label>Observação (opcional)</label>
                  <input
                    value={observacaoModal}
                    onChange={(e) => setObservacaoModal(e.target.value)}
                    placeholder="Ex: sem salada, bem passado"
                    autoFocus
                  />
                </div>
                <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                  <button
                    className="btn-primary btn-accent"
                    onClick={handleConfirmarAdicionarAoCarrinho}
                    style={{ width: "auto", padding: "10px 18px" }}
                  >
                    Adicionar
                  </button>
                  <button
                    className="btn-secondary"
                    onClick={() => setProdutoParaObservacao(null)}
                    style={{ width: "auto", padding: "10px 18px" }}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          )}

          {carrinho.length > 0 && (
            <div className="card">
              <h2>Itens a enviar ({carrinho.length})</h2>
              <p style={{ color: "var(--color-text-muted)", marginTop: -8 }}>Ainda não foi enviado.</p>
              <table className="table-list">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qtd.</th>
                    <th>Subtotal</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {carrinho.map((linha) => (
                    <tr key={linha.chave}>
                      <td>
                        {linha.nome_produto}
                        {linha.observacao && <small className="item-obs">Obs: {linha.observacao}</small>}
                      </td>
                      <td>{linha.quantidade}</td>
                      <td>{formatMoeda(linha.preco_unitario * linha.quantidade)}</td>
                      <td style={{ display: "flex", gap: 6 }}>
                        <button
                          className="btn-secondary"
                          onClick={() => handleAlterarQuantidadeCarrinho(linha.chave, -1)}
                          style={{ width: "auto", padding: "4px 10px" }}
                        >
                          -
                        </button>
                        <button
                          className="btn-secondary"
                          onClick={() => handleAlterarQuantidadeCarrinho(linha.chave, 1)}
                          style={{ width: "auto", padding: "4px 10px" }}
                        >
                          +
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {itensValidos.length > 0 && (
            <div className="card" id="fechar-comanda">
              <h2>Conta</h2>

              <div className="field">
                <label>
                  <input
                    type="checkbox"
                    checked={taxaServico}
                    onChange={(e) => alternarTaxaServico(e.target.checked)}
                    style={{ marginRight: 8 }}
                  />
                  Cobrar 10% da casa
                </label>
              </div>

              <p style={{ margin: "8px 0 4px" }}>
                Total da compra: <strong>{formatMoeda(subtotal)}</strong>
              </p>
              {valorDesconto > 0 && (
                <p style={{ margin: "0 0 4px", color: "var(--color-text-muted)", fontSize: "0.9rem" }}>
                  Desconto de fidelidade ({Number(comanda.desconto_pct)}% nos produtos): −{formatMoeda(valorDesconto)}
                </p>
              )}
              {taxaServico && (
                <p style={{ margin: "0 0 4px", color: "var(--color-text-muted)", fontSize: "0.9rem" }}>
                  10% da casa: +{formatMoeda(valorTaxaServico)}
                </p>
              )}
              {comanda.tipo === "delivery" && (
                <p style={{ margin: "0 0 4px", color: "var(--color-text-muted)", fontSize: "0.9rem" }}>
                  Taxa de entrega: {formatMoeda(taxaEntrega)}
                </p>
              )}
              <p style={{ fontWeight: 700, fontSize: "1.2rem", margin: "8px 0 16px" }}>
                {taxaServico ? "Total a ser pago" : "Total a ser pago sem 10%"}: {formatMoeda(totalPrevisto)}
              </p>
              <VisitaFidelidade origem={origem} />

              {carrinho.length > 0 ? (
                <p style={{ color: "var(--color-red-700)", fontWeight: 600 }}>
                  Envie o pedido antes de fechar.
                </p>
              ) : revisandoFechamento && (
                <div className="fechamento-grade">
                  <div className="fechamento-notinha" style={{ margin: "16px 0" }}>
                    <p style={{ textAlign: "center", color: "var(--color-text-muted)", marginBottom: 10 }}>
                      Mostre ao cliente para conferir.
                    </p>
                    <Notinha restaurantName={restaurant?.name} comanda={notinhaComanda} itens={itens} pagamentos={pagamentosNotinha} />
                    <button
                      className="btn-secondary"
                      onClick={() => setNotinhaTelaCheia(true)}
                      style={{ width: "auto", padding: "8px 16px", margin: "12px auto 0", display: "block" }}
                    >
                      Ver em tela cheia
                    </button>
                    <BotaoImprimirConta comanda={notinhaComanda} itens={itens} pagamentos={pagamentosNotinha} style={{ margin: "8px auto 0", display: "block" }} />
                  </div>

                  <div className="fechamento-pagamento">
                  {!dividindo && (
                  <>
                  <div className="field">
                    <label>Forma de pagamento</label>
                    <select
                      value={formaPagamento}
                      onChange={(e) => {
                        setFormaPagamento(e.target.value);
                        setValorRecebido("");
                        setConfirmandoPagamento(false);
                      }}
                    >
                      <option value="">Selecione...</option>
                      <option value="dinheiro">Dinheiro</option>
                      <option value="debito">Cartão de débito (na maquininha)</option>
                      <option value="credito">Cartão de crédito (na maquininha)</option>
                      <option value="pix">Pix</option>
                    </select>
                  </div>

                  {dinheiro && (
                    <ValorRecebido
                      total={totalPrevisto}
                      valor={valorRecebido}
                      onChange={(v) => {
                        setValorRecebido(v);
                        setConfirmandoPagamento(false);
                      }}
                    />
                  )}

                  {formaPagamento === "pix" && (
                    <div className="card" style={{ background: "var(--color-bg)" }}>
                      <PixQrCode
                        chavePix={restaurant?.chave_pix}
                        cidade={restaurant?.pix_cidade}
                        nomeRecebedor={restaurant?.name}
                        valor={totalPrevisto}
                        txid={comandaId}
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    className="fid-link"
                    onClick={() => {
                      setDividindo(true);
                      setPartes([novaParte(), novaParte()]);
                      setFormaPagamento("");
                      setValorRecebido("");
                      setConfirmandoPagamento(false);
                    }}
                  >
                    Dividir pagamento
                  </button>
                  </>
                  )}

                  {dividindo && (
                    <>
                      <PagamentoDividido
                        total={totalPrevisto}
                        partes={partes}
                        onChange={(p) => {
                          setPartes(p);
                          setConfirmandoPagamento(false);
                        }}
                        restaurant={restaurant}
                        comandaId={comandaId}
                        disabled={fechando}
                      />
                      <button
                        type="button"
                        className="fid-link"
                        onClick={() => {
                          setDividindo(false);
                          setPartes([]);
                          setConfirmandoPagamento(false);
                        }}
                      >
                        Voltar para pagamento único
                      </button>
                    </>
                  )}

                  {confirmandoPagamento ? (
                    <div className="card" style={{ background: "var(--color-red-100)" }}>
                      <p style={{ margin: "0 0 4px", fontSize: "0.9rem" }}>
                        Confira a forma de pagamento:
                      </p>
                      <p
                        style={{
                          margin: "0 0 14px",
                          fontSize: "1.3rem",
                          fontWeight: 800,
                          color: "var(--color-red-700)",
                        }}
                      >
                        {dividindo ? "Pagamento dividido" : LABEL_PAGAMENTO[formaPagamento]}
                      </p>
                      {dividindo && vp.ok && (
                        <ul style={{ margin: "-8px 0 14px", paddingLeft: 18 }}>
                          {vp.linhas.map((l, i) => (
                            <li key={i}>
                              {LABEL_PAGAMENTO[l.forma]}: {formatMoeda(l.valor)}
                              {l.forma === "dinheiro" &&
                                ` (recebido ${formatMoeda(l.valor_recebido)} · troco ${formatMoeda(l.troco)})`}
                            </li>
                          ))}
                        </ul>
                      )}
                      {dinheiro && sd.ok && (
                        <p style={{ margin: "-8px 0 14px", fontSize: "1rem" }}>
                          Recebido {formatMoeda(sd.recebido)} · <strong>Troco {formatMoeda(sd.troco)}</strong>
                        </p>
                      )}
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        <button
                          className="btn-primary btn-accent"
                          disabled={fechando}
                          onClick={() => handleFecharComanda()}
                          style={{ width: "auto", padding: "10px 20px" }}
                        >
                          {fechando ? "Fechando..." : "Confirmar pagamento"}
                        </button>
                        <button
                          className="btn-secondary"
                          disabled={fechando}
                          onClick={() => setConfirmandoPagamento(false)}
                          style={{ width: "auto", padding: "10px 20px" }}
                        >
                          Trocar forma de pagamento
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <button
                        className="btn-primary btn-accent"
                        disabled={fechando}
                        onClick={() => {
                          if (dividindo) {
                            if (!vp.ok) {
                              setError(msgDividido);
                              return;
                            }
                            setError("");
                            setConfirmandoPagamento(true);
                            return;
                          }
                          if (!formaPagamento) {
                            setError("Escolha a forma de pagamento.");
                            return;
                          }
                          if (dinheiro && !sd.ok) {
                            setError(msgDinheiro);
                            return;
                          }
                          setError("");
                          setConfirmandoPagamento(true);
                        }}
                        style={{ width: "auto", padding: "10px 20px" }}
                      >
                        Continuar
                      </button>
                      <button
                        className="btn-secondary"
                        disabled={fechando}
                        onClick={() => setRevisandoFechamento(false)}
                        style={{ width: "auto", padding: "10px 20px" }}
                      >
                        Voltar
                      </button>
                    </div>
                  )}
                  </div>
                </div>
              )}

              {!avulsoAberto ? (
                <button type="button" className="fid-link" onClick={() => setAvulsoAberto(true)}>
                  + Valor avulso
                </button>
              ) : (
                <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--color-border)" }}>
                  <h3 style={{ margin: "0 0 4px", fontSize: "1rem" }}>Valor avulso</h3>
                  <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem", margin: "0 0 10px" }}>
                    Entra na conta e não vai para preparo.
                  </p>
                  <div className="inline-form" style={{ marginBottom: 0 }}>
                    <div className="field">
                      <label>Valor (R$)</label>
                      <input
                        value={valorAvulso}
                        onChange={(e) => setValorAvulso(e.target.value)}
                        placeholder="Ex: 12,50"
                        inputMode="decimal"
                        autoFocus
                      />
                    </div>
                    <div className="field">
                      <label>Descrição (opcional)</label>
                      <input
                        value={descricaoAvulso}
                        onChange={(e) => setDescricaoAvulso(e.target.value)}
                        placeholder="Ex: item fora do cardápio"
                      />
                    </div>
                    <button
                      className="btn-secondary"
                      disabled={lancandoAvulso || fechando}
                      onClick={handleLancarValorAvulso}
                      style={{ width: "auto", padding: "10px 18px" }}
                    >
                      {lancandoAvulso ? "Adicionando..." : "Adicionar à conta"}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setAvulsoAberto(false)}
                      style={{ width: "auto", padding: "10px 18px" }}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {comanda.status === "aberta" && (carrinho.length > 0 || (itensValidos.length > 0 && !revisandoFechamento)) && (
        <div className="comanda-barra">
          <div className="comanda-barra-info">
            {carrinho.length > 0 ? (
              <>
                <span>A enviar ({carrinho.length})</span>
                <strong>
                  {formatMoeda(carrinho.reduce((soma, l) => soma + l.preco_unitario * l.quantidade, 0))}
                </strong>
              </>
            ) : (
              <>
                <span>Total da comanda</span>
                <strong>
                  <ValorAnimado valor={subtotal} />
                </strong>
              </>
            )}
          </div>
          {carrinho.length > 0 ? (
            <button
              type="button"
              className="btn-primary"
              disabled={enviando}
              onClick={handleEnviarParaCozinha}
            >
              {enviando ? "Enviando..." : barSeparado ? "Enviar pedido" : "Enviar para a cozinha"}
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setRevisandoFechamento(true);
                setTimeout(() => {
                  document.getElementById("fechar-comanda")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }, 60);
              }}
            >
              Fechar comanda
            </button>
          )}
        </div>
      )}

      {notinhaTelaCheia && (
        <div className="notinha-fullscreen" onClick={() => setNotinhaTelaCheia(false)}>
          <button
            className="btn-secondary"
            onClick={() => setNotinhaTelaCheia(false)}
            style={{ width: "auto", padding: "8px 16px", alignSelf: "flex-end", marginBottom: 12 }}
          >
            Fechar
          </button>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 460 }}>
            <Notinha restaurantName={restaurant?.name} comanda={notinhaComanda} itens={itens} pagamentos={pagamentosNotinha} />
          </div>
        </div>
      )}
    </div>
  );
}
