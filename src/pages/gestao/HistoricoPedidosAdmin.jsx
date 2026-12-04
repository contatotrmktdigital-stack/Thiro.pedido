import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import AdminPinGate from "./AdminPinGate";
import { hojeString, diasAtras, inicioDoMes } from "../../lib/dateRanges";
import { dataHoraNoFuso, diaComercial, janelaDeBusca } from "../../lib/diaComercial";
import { buscarTudo } from "../../lib/buscarTudo";
import ComFuncionamento from "../../components/ComFuncionamento";
import { LABEL_ORIGEM } from "../../lib/origem";
import { LABEL_SETOR, totaisPorSetor } from "../../lib/setor";

const LABEL_STATUS = {
  pendente: "Pendente",
  preparo: "Em preparo",
  pronto: "Pronto",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

function formatMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function identificarComanda(c) {
  if (!c) return "-";
  if (c.tipo === "mesa") return `Mesa ${c.mesa_numero} · Comanda ${c.comandas_fisicas?.numero ?? "-"}${c.cliente_nome ? ` · ${c.cliente_nome}` : ""}`;
  if (c.tipo === "balcao") return `Balcão · ${c.cliente_nome || "-"}`;
  return c.cliente_nome ? `Delivery · ${c.cliente_nome}` : "Delivery";
}

function TabelaItens({ itens, fuso }) {
  return (
          <table className="table-list">
            <thead>
              <tr>
                <th>Horário</th>
                <th>Comanda</th>
                <th>Lançado por</th>
                <th>Item</th>
                <th>Qtd.</th>
                <th>Valor</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((item) => (
                <tr key={item.id} style={item.status === "cancelado" ? { opacity: 0.55 } : undefined}>
                  <td>
                    {dataHoraNoFuso(item.created_at, fuso)}
                  </td>
                  <td>{identificarComanda(item.comandas)}</td>
                  <td>{LABEL_ORIGEM[item.origem] || "Atendente"}</td>
                  <td style={item.status === "cancelado" ? { textDecoration: "line-through" } : undefined}>
                    {item.nome_produto}
                    {item.divisao_de && <small style={{ color: "var(--color-text-muted)" }}> (parte de divisão)</small>}
                    {item.observacao && (
                      <div style={{ color: "var(--color-red-700)", fontWeight: 700, fontSize: "0.8rem" }}>
                        Obs: {item.observacao}
                      </div>
                    )}
                  </td>
                  <td>{item.quantidade}</td>
                  <td>{formatMoeda(item.preco_unitario * item.quantidade)}</td>
                  <td>
                    <span className={`status-pill ${item.status === "entregue" ? "active" : "inactive"}`}>
                      {LABEL_STATUS[item.status] || item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
  );
}

function HistoricoContent({ funcionamento }) {
  const { config } = funcionamento;
  const [dataInicial, setDataInicial] = useState(() => hojeString(config));
  const [dataFinal, setDataFinal] = useState(() => hojeString(config));
  const [itens, setItens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistorico = async () => {
    setLoading(true);
    setError("");

    // Filtra por quando o item foi LANÇADO (não pela comanda estar fechada) — assim mostra o
    // pedido do dia mesmo se a conta ainda não foi paga.
    const { de, ate } = janelaDeBusca(dataInicial, dataFinal);
    const { data, error: fetchError } = await buscarTudo(() =>
      supabase
        .from("comanda_itens")
        .select(
          "id, nome_produto, setor, divisao_de, quantidade, preco_unitario, observacao, status, origem, created_at, comandas(tipo, mesa_numero, cliente_nome, comandas_fisicas(numero))",
          { count: "exact" }
        )
        .gte("created_at", de)
        .lt("created_at", ate)
        .order("created_at", { ascending: false })
        .order("id")
    );

    if (fetchError) setError(fetchError.message);
    else {
      setItens(
        data.filter((i) => {
          const dia = diaComercial(i.created_at, config);
          return dia >= dataInicial && dia <= dataFinal;
        })
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    loadHistorico();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataInicial, dataFinal, config]);

  const aplicarPreset = (inicio, fim) => {
    setDataInicial(inicio);
    setDataFinal(fim);
  };

  if (loading) {
    return <p>Carregando histórico...</p>;
  }

  const totalItens = itens.filter((i) => !i.divisao_de).length;
  const totalValor = itens
    .filter((i) => i.status !== "cancelado")
    .reduce((soma, i) => soma + i.preco_unitario * i.quantidade, 0);
  const porSetor = totaisPorSetor(itens);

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

      <div className="role-grid" style={{ marginBottom: 18 }}>
        <div className="role-grid-item">
          <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: "0.8rem" }}>Pedidos lançados</p>
          <p style={{ margin: "4px 0 0", fontSize: "1.4rem", fontWeight: 700, color: "var(--color-blue-900)" }}>
            {totalItens}
          </p>
        </div>
        <div className="role-grid-item">
          <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: "0.8rem" }}>
            Valor (sem os cancelados)
          </p>
          <p style={{ margin: "4px 0 0", fontSize: "1.4rem", fontWeight: 700, color: "var(--color-blue-900)" }}>
            {formatMoeda(totalValor)}
          </p>
        </div>
        {["cozinha", "bar"].map((s) => (
          <div className="role-grid-item" key={s}>
            <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: "0.8rem" }}>{LABEL_SETOR[s]}</p>
            <p style={{ margin: "4px 0 0", fontSize: "1.4rem", fontWeight: 700, color: "var(--color-blue-900)" }}>
              {formatMoeda(porSetor[s].valor)}
            </p>
            <p style={{ margin: "2px 0 0", color: "var(--color-text-muted)", fontSize: "0.8rem" }}>
              {porSetor[s].quantidade} un
            </p>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Pedidos do período</h2>
        <p style={{ color: "var(--color-text-muted)", marginTop: -8, fontSize: "0.85rem" }}>
          Todo item lançado no período, esteja a comanda paga ou não.
        </p>
        {itens.length === 0 ? (
          <p style={{ color: "var(--color-text-muted)" }}>Nenhum pedido lançado no período.</p>
        ) : (
          ["cozinha", "bar", "outros"].map((s) => {
            const grupo = itens.filter((i) => (i.setor || "outros") === s);
            if (grupo.length === 0) return null;
            const tot = porSetor[s];
            return (
              <div key={s} style={{ marginBottom: 18 }}>
                <h3 style={{ margin: "0 0 6px" }}>
                  {s === "outros" ? "Outros (valor avulso)" : LABEL_SETOR[s]}{" "}
                  <small style={{ fontWeight: 400, color: "var(--color-text-muted)" }}>
                    {tot.quantidade} un · {formatMoeda(tot.valor)}
                  </small>
                </h3>
                <TabelaItens itens={grupo} fuso={config.fuso} />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function HistoricoPedidosAdmin() {
  return (
    <AdminPinGate>
      <ComFuncionamento>{(funcionamento) => <HistoricoContent funcionamento={funcionamento} />}</ComFuncionamento>
    </AdminPinGate>
  );
}
