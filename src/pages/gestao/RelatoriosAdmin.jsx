import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import AdminPinGate from "./AdminPinGate";
import BarList from "../../components/charts/BarList";
import VerticalBars from "../../components/charts/VerticalBars";
import ConfirmButton from "../../components/ConfirmButton";
import { hojeString, diasAtras, inicioDoMes } from "../../lib/dateRanges";
import { dataHoraNoFuso, diaMes, listaDeDias, partesNoFuso } from "../../lib/diaComercial";
import { buscarVendas } from "../../lib/vendas";
import { buscarEmLotes } from "../../lib/buscarTudo";
import ComFuncionamento from "../../components/ComFuncionamento";
import { LABEL_SETOR, totaisPorSetor } from "../../lib/setor";
import { useAuth } from "../../context/AuthContext";
import { baixarCsv, baixarPdf, montarRelatorio } from "../../lib/relatorioExport";

const COR_PAGAMENTO = { dinheiro: "#2a78d6", debito: "#eb6834", credito: "#1baf7a", pix: "#eda100" };
const LABEL_PAGAMENTO = { dinheiro: "Dinheiro", debito: "Débito", credito: "Crédito", pix: "Pix" };

const COR_TIPO = { mesa: "#2a78d6", balcao: "#eb6834", delivery: "#1baf7a" };
const LABEL_TIPO = { mesa: "Mesa", balcao: "Balcão", delivery: "Delivery" };

function formatMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function RelatoriosContent({ funcionamento }) {
  const { restaurant } = useAuth();
  const { config, salvo, disponivel } = funcionamento;
  const [baixando, setBaixando] = useState("");
  const [dataInicial, setDataInicial] = useState(() => hojeString(config));
  const [dataFinal, setDataFinal] = useState(() => hojeString(config));
  const [comandas, setComandas] = useState([]);
  const [itens, setItens] = useState([]);
  const [partesPorComanda, setPartesPorComanda] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRelatorio = async () => {
    setLoading(true);
    setError("");

    const { data: comandasData, error: comandasError } = await buscarVendas({
      campos:
        "id, tipo, mesa_numero, cliente_nome, forma_pagamento, valor_total, valor_taxa_servico, valor_desconto, taxa_entrega, valor_recebido, troco, fechada_at, comandas_fisicas(numero)",
      dataInicial,
      dataFinal,
      config,
    });

    if (comandasError) {
      setError(comandasError.message);
      setLoading(false);
      return;
    }

    const comandaIds = (comandasData || []).map((c) => c.id);
    let itensData = [];
    if (comandaIds.length > 0) {
      const { data, error: itensError } = await buscarEmLotes(comandaIds, (lote) =>
        supabase
          .from("comanda_itens")
          .select("nome_produto, quantidade, preco_unitario, comanda_id, setor, divisao_de", { count: "exact" })
          .in("comanda_id", lote)
          .neq("status", "cancelado")
          .order("id")
      );

      if (itensError) {
        setError(itensError.message);
        setLoading(false);
        return;
      }
      itensData = data || [];
    }

    // Pagamentos divididos: busca as partes (cada parte conta na sua forma de pagamento).
    const divididas = (comandasData || []).filter((c) => c.forma_pagamento === "dividido").map((c) => c.id);
    const partes = {};
    const { data: partesData, error: partesError } = await buscarEmLotes(divididas, (lote) =>
      supabase
        .from("comanda_pagamentos")
        .select("comanda_id, forma, valor, valor_recebido, troco", { count: "exact" })
        .in("comanda_id", lote)
        .order("id")
    );
    if (partesError) {
      setError(partesError.message);
      setLoading(false);
      return;
    }
    partesData.forEach((p) => {
      (partes[p.comanda_id] = partes[p.comanda_id] || []).push(p);
    });

    setComandas(comandasData || []);
    setPartesPorComanda(partes);
    setItens(itensData);
    setLoading(false);
  };

  useEffect(() => {
    loadRelatorio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataInicial, dataFinal, config]);

  const aplicarPreset = (inicio, fim) => {
    setDataInicial(inicio);
    setDataFinal(fim);
  };

  const handleApagarComanda = async (comanda) => {
    setError("");
    const { error: deleteError } = await supabase.from("comandas").delete().eq("id", comanda.id);
    if (deleteError) setError(deleteError.message);
    else await loadRelatorio();
  };

  const identificarComanda = (c) => {
    if (c.tipo === "mesa") return `Mesa ${c.mesa_numero} · Comanda ${c.comandas_fisicas?.numero ?? "-"}${c.cliente_nome ? ` · ${c.cliente_nome}` : ""}`;
    if (c.tipo === "balcao") return `Balcão · ${c.cliente_nome || "-"}`;
    return c.cliente_nome ? `Delivery · ${c.cliente_nome}` : "Delivery";
  };

  if (loading) {
    return <p>Carregando relatório...</p>;
  }

  // O faturamento aqui é sempre valor_total MENOS o "10% da casa" (valor_taxa_servico no banco).
  // Ver a tela "10% da casa" para o valor separado.
  const faturamentoDe = (c) => Number(c.valor_total || 0) - Number(c.valor_taxa_servico || 0);

  const totalFaturado = comandas.reduce((soma, c) => soma + faturamentoDe(c), 0);
  const numeroComandas = comandas.length;
  const totalTroco = comandas.reduce((soma, c) => soma + Number(c.troco || 0), 0);
  const ticketMedio = numeroComandas > 0 ? totalFaturado / numeroComandas : 0;

  const porFormaPagamento = Object.keys(LABEL_PAGAMENTO)
    .map((chave) => ({
      chave,
      label: LABEL_PAGAMENTO[chave],
      // pagamento único: o faturamento inteiro; dividido: cada parte, proporcional ao faturamento da comanda
      value:
        comandas.filter((c) => c.forma_pagamento === chave).reduce((soma, c) => soma + faturamentoDe(c), 0) +
        comandas
          .filter((c) => c.forma_pagamento === "dividido" && Number(c.valor_total) > 0)
          .reduce(
            (soma, c) =>
              soma +
              (partesPorComanda[c.id] || [])
                .filter((p) => p.forma === chave)
                .reduce((s, p) => s + (Number(p.valor) * faturamentoDe(c)) / Number(c.valor_total), 0),
            0
          ),
    }))
    .filter((item) => item.value > 0);

  const porTipo = Object.keys(LABEL_TIPO)
    .map((chave) => ({
      chave,
      label: LABEL_TIPO[chave],
      value: comandas.filter((c) => c.tipo === chave).reduce((soma, c) => soma + faturamentoDe(c), 0),
    }))
    .filter((item) => item.value > 0);

  const dias = listaDeDias(dataInicial, dataFinal);
  const porDia = dias.map((dia) => {
    const total = comandas.filter((c) => c.dia === dia).reduce((soma, c) => soma + faturamentoDe(c), 0);
    return { label: diaMes(dia), value: total };
  });

  // Produtos mais vendidos, separados por setor (Cozinha / Bar). Valores dos produtos, antes do
  // desconto de fidelidade e do 10% da casa.
  const rankingDoSetor = (setor) => {
    const mapa = new Map();
    for (const item of itens) {
      if ((item.setor || "outros") !== setor) continue;
      if (item.divisao_de) continue; // parte de divisão igual: não é unidade a mais
      const atual = mapa.get(item.nome_produto) || { quantidade: 0 };
      atual.quantidade += item.quantidade;
      mapa.set(item.nome_produto, atual);
    }
    return Array.from(mapa.entries())
      .map(([nome, dados]) => ({ label: nome, value: dados.quantidade }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  };
  const porSetor = totaisPorSetor(itens);

  const relatorio = () =>
    montarRelatorio({
      restaurante: restaurant?.name,
      fuso: config.fuso,
      dataInicial,
      dataFinal,
      comandas,
      itens,
      partesPorComanda,
      porFormaPagamento,
    });

  const handleBaixar = async (formato) => {
    setBaixando(formato);
    setError("");
    try {
      if (formato === "csv") baixarCsv(relatorio());
      else await baixarPdf(relatorio());
    } catch {
      setError("Não foi possível gerar o arquivo agora. Tente de novo.");
    }
    setBaixando("");
  };

  return (
    <div>
      <p>
        <Link to="/gestao/administracao">&larr; Voltar para a área de administração</Link>
      </p>

      {error && <div className="error-box">{error}</div>}

      <div className="card">
        <h2>Período</h2>
        <div className="inline-form">
          <button className="btn-secondary" style={{ width: "auto", padding: "8px 14px" }} onClick={() => aplicarPreset(hojeString(config), hojeString(config))}>
            Hoje
          </button>
          <button className="btn-secondary" style={{ width: "auto", padding: "8px 14px" }} onClick={() => aplicarPreset(diasAtras(6, config), hojeString(config))}>
            Últimos 7 dias
          </button>
          <button className="btn-secondary" style={{ width: "auto", padding: "8px 14px" }} onClick={() => aplicarPreset(diasAtras(29, config), hojeString(config))}>
            Últimos 30 dias
          </button>
          <button className="btn-secondary" style={{ width: "auto", padding: "8px 14px" }} onClick={() => aplicarPreset(inicioDoMes(config), hojeString(config))}>
            Este mês
          </button>
        </div>
        <div className="inline-form" style={{ marginBottom: 0 }}>
          <div className="field">
            <label>De</label>
            <input type="date" value={dataInicial} onChange={(e) => setDataInicial(e.target.value)} max={dataFinal} />
          </div>
          <div className="field">
            <label>Até</label>
            <input type="date" value={dataFinal} onChange={(e) => setDataFinal(e.target.value)} min={dataInicial} max={hojeString(config)} />
          </div>
        </div>
      </div>

      {disponivel && !salvo && (
        <div className="info-box">
          Configure o <Link to="/gestao/administracao/funcionamento">horário de funcionamento</Link> para as vendas depois da
          meia-noite entrarem no dia certo. Por enquanto o dia vira à meia-noite.
        </div>
      )}

      <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem" }}>
        O faturamento abaixo não inclui o 10% da casa — veja o total dele em{" "}
        <Link to="/gestao/administracao/caixinha">10% da casa</Link>.
      </p>

      <div className="card">
        <h2>Baixar relatório</h2>
        <p style={{ color: "var(--color-text-muted)", marginTop: -8, fontSize: "0.85rem" }}>
          Baixa o período escolhido acima: resumo, vendas, formas de pagamento e produtos (Cozinha e Bar).
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn-primary" disabled={Boolean(baixando)} onClick={() => handleBaixar("pdf")} style={{ width: "auto", padding: "10px 20px" }}>
            {baixando === "pdf" ? "Gerando PDF..." : "Baixar PDF"}
          </button>
          <button className="btn-secondary" disabled={Boolean(baixando)} onClick={() => handleBaixar("csv")} style={{ width: "auto", padding: "10px 20px" }}>
            {baixando === "csv" ? "Gerando..." : "Baixar planilha (CSV)"}
          </button>
        </div>
      </div>

      <div className="role-grid" style={{ marginBottom: 18 }}>
        <div className="role-grid-item">
          <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: "0.8rem" }}>Faturamento</p>
          <p style={{ margin: "4px 0 0", fontSize: "1.4rem", fontWeight: 700, color: "var(--color-blue-900)" }}>
            {formatMoeda(totalFaturado)}
          </p>
        </div>
        <div className="role-grid-item">
          <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: "0.8rem" }}>Comandas fechadas</p>
          <p style={{ margin: "4px 0 0", fontSize: "1.4rem", fontWeight: 700, color: "var(--color-blue-900)" }}>
            {numeroComandas}
          </p>
        </div>
        <div className="role-grid-item">
          <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: "0.8rem" }}>Ticket médio</p>
          <p style={{ margin: "4px 0 0", fontSize: "1.4rem", fontWeight: 700, color: "var(--color-blue-900)" }}>
            {formatMoeda(ticketMedio)}
          </p>
        </div>
        {totalTroco > 0 && (
          <div className="role-grid-item">
            <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: "0.8rem" }}>Troco dado (dinheiro)</p>
            <p style={{ margin: "4px 0 0", fontSize: "1.4rem", fontWeight: 700, color: "var(--color-blue-900)" }}>
              {formatMoeda(totalTroco)}
            </p>
          </div>
        )}
      </div>

      <div className="card">
        <h2>Faturamento por dia</h2>
        <VerticalBars items={porDia} valueFormatter={formatMoeda} />
      </div>

      <div className="role-grid">
        <div className="card" style={{ margin: 0 }}>
          <h2>Por forma de pagamento</h2>
          <BarList
            items={porFormaPagamento.map((item) => ({ label: item.label, value: item.value }))}
            valueFormatter={formatMoeda}
            colorFor={(item) => {
              const chave = Object.keys(LABEL_PAGAMENTO).find((k) => LABEL_PAGAMENTO[k] === item.label);
              return COR_PAGAMENTO[chave];
            }}
          />
        </div>
        <div className="card" style={{ margin: 0 }}>
          <h2>Por tipo de atendimento</h2>
          <BarList
            items={porTipo.map((item) => ({ label: item.label, value: item.value }))}
            valueFormatter={formatMoeda}
            colorFor={(item) => {
              const chave = Object.keys(LABEL_TIPO).find((k) => LABEL_TIPO[k] === item.label);
              return COR_TIPO[chave];
            }}
          />
        </div>
      </div>

      <div className="card">
        <h2>Comandas fechadas no período</h2>
        <p style={{ color: "var(--color-text-muted)", marginTop: -8, fontSize: "0.85rem" }}>
          Fechou alguma sem querer errada? Apague aqui — ela e o valor somem do faturamento na
          hora.
        </p>
        {comandas.length === 0 ? (
          <p style={{ color: "var(--color-text-muted)" }}>Nenhuma comanda fechada no período.</p>
        ) : (
          <table className="table-list">
            <thead>
              <tr>
                <th>Data/hora</th>
                <th>Comanda</th>
                <th>Pagamento</th>
                <th>Valor</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {comandas.map((c) => (
                <tr key={c.id}>
                  <td>
                    {dataHoraNoFuso(c.fechada_at, config.fuso)}
                    {c.dia !== partesNoFuso(c.fechada_at, config.fuso).dia && (
                      <small style={{ display: "block", color: "var(--color-text-muted)" }}>conta no dia {diaMes(c.dia)}</small>
                    )}
                  </td>
                  <td>{identificarComanda(c)}</td>
                  <td>
                    {c.forma_pagamento === "dividido"
                      ? (partesPorComanda[c.id] || []).map((p) => `${LABEL_PAGAMENTO[p.forma]} ${formatMoeda(p.valor)}`).join(" + ") || "Dividido"
                      : LABEL_PAGAMENTO[c.forma_pagamento] || "-"}
                    {c.forma_pagamento === "dinheiro" && c.valor_recebido != null && (
                      <small style={{ display: "block", color: "var(--color-text-muted)" }}>
                        recebido {formatMoeda(c.valor_recebido)} · troco {formatMoeda(c.troco)}
                      </small>
                    )}
                  </td>
                  <td>{formatMoeda(faturamentoDe(c))}</td>
                  <td>
                    <ConfirmButton onConfirm={() => handleApagarComanda(c)} confirmLabel="Apagar de vez?">
                      Apagar
                    </ConfirmButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="role-grid" style={{ marginBottom: 18 }}>
        {["cozinha", "bar"].map((s) => (
          <div className="role-grid-item" key={s}>
            <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: "0.8rem" }}>Vendas {LABEL_SETOR[s]}</p>
            <p style={{ margin: "4px 0 0", fontSize: "1.4rem", fontWeight: 700, color: "var(--color-blue-900)" }}>
              {formatMoeda(porSetor[s].valor)}
            </p>
            <p style={{ margin: "2px 0 0", color: "var(--color-text-muted)", fontSize: "0.8rem" }}>
              {porSetor[s].quantidade} un
            </p>
          </div>
        ))}
      </div>

      {["cozinha", "bar"].map((s) => (
        <div className="card" key={s}>
          <h2>
            Mais vendidos · {LABEL_SETOR[s]}{" "}
            <small style={{ fontWeight: 400, color: "var(--color-text-muted)" }}>
              {porSetor[s].quantidade} un · {formatMoeda(porSetor[s].valor)}
            </small>
          </h2>
          <p style={{ color: "var(--color-text-muted)", marginTop: -8, fontSize: "0.85rem" }}>
            Por quantidade vendida no período (valores dos produtos, sem o 10% da casa nem descontos).
          </p>
          <BarList items={rankingDoSetor(s)} valueFormatter={(v) => `${v} un`} />
        </div>
      ))}

      {porSetor.outros.quantidade > 0 && (
        <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem" }}>
          Outros (valor avulso, sem produto): {porSetor.outros.quantidade} item(ns) · {formatMoeda(porSetor.outros.valor)}
        </p>
      )}
    </div>
  );
}

export default function RelatoriosAdmin() {
  return (
    <AdminPinGate>
      <ComFuncionamento>{(funcionamento) => <RelatoriosContent funcionamento={funcionamento} />}</ComFuncionamento>
    </AdminPinGate>
  );
}
