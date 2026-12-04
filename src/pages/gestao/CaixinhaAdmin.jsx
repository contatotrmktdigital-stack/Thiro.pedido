import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminPinGate from "./AdminPinGate";
import { hojeString, diasAtras, inicioDoMes } from "../../lib/dateRanges";
import { buscarVendas } from "../../lib/vendas";
import ComFuncionamento from "../../components/ComFuncionamento";

function formatMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function CaixinhaContent({ funcionamento }) {
  const { config } = funcionamento;
  const [dataInicial, setDataInicial] = useState(() => hojeString(config));
  const [dataFinal, setDataFinal] = useState(() => hojeString(config));
  const [comandas, setComandas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCaixinha = async () => {
    setLoading(true);
    setError("");

    const { data, error: fetchError } = await buscarVendas({
      campos: "id, valor_taxa_servico, fechada_at",
      dataInicial,
      dataFinal,
      config,
      filtrar: (q) => q.gt("valor_taxa_servico", 0),
    });

    if (fetchError) setError(fetchError.message);
    else setComandas(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadCaixinha();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataInicial, dataFinal, config]);

  const aplicarPreset = (inicio, fim) => {
    setDataInicial(inicio);
    setDataFinal(fim);
  };

  if (loading) {
    return <p>Carregando...</p>;
  }

  const totalCaixinha = comandas.reduce((soma, c) => soma + Number(c.valor_taxa_servico || 0), 0);

  return (
    <div>
      <p>
        <Link to="/gestao/administracao">&larr; Voltar para a área de administração</Link>
      </p>

      {error && <div className="error-box">{error}</div>}

      <div className="card">
        <h2>10% da casa</h2>
        <p style={{ color: "var(--color-text-muted)", marginTop: -8 }}>
          Total do 10% da casa cobrado dos clientes no período. Ele é calculado sobre o valor dos
          produtos já com o desconto de fidelidade e fica separado do faturamento dos produtos nos
          relatórios.
        </p>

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

      <div className="role-grid">
        <div className="role-grid-item">
          <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: "0.8rem" }}>
            10% da casa no período
          </p>
          <p style={{ margin: "4px 0 0", fontSize: "1.6rem", fontWeight: 700, color: "var(--color-blue-900)" }}>
            {formatMoeda(totalCaixinha)}
          </p>
        </div>
        <div className="role-grid-item">
          <p style={{ margin: 0, color: "var(--color-text-muted)", fontSize: "0.8rem" }}>
            Comandas com 10% da casa cobrado
          </p>
          <p style={{ margin: "4px 0 0", fontSize: "1.6rem", fontWeight: 700, color: "var(--color-blue-900)" }}>
            {comandas.length}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function CaixinhaAdmin() {
  return (
    <AdminPinGate>
      <ComFuncionamento>{(funcionamento) => <CaixinhaContent funcionamento={funcionamento} />}</ComFuncionamento>
    </AdminPinGate>
  );
}
