import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../context/AuthContext";
import AdminPinGate from "./AdminPinGate";
import ComFuncionamento from "../../components/ComFuncionamento";
import { carregarFuncionamento } from "../../lib/funcionamento";
import { DIAS_SEMANA, FUSOS, corteDoDiaSeguinte, horaDe, minutosDe } from "../../lib/diaComercial";

// Segunda primeiro, domingo por último.
const ORDEM = [1, 2, 3, 4, 5, 6, 0];
const FOLGAS = [0, 60, 120, 180, 240];

function diasIniciais(salvos) {
  return DIAS_SEMANA.map((_, i) => ({ aberto: false, abre: "18:00", fecha: "23:00", ...(salvos?.[i] || {}) }));
}

function explicacao(form, i) {
  const d = form.dias[i];
  const atravessa = minutosDe(d.fecha) <= minutosDe(d.abre);
  const corte = corteDoDiaSeguinte(form, i);
  const fecha = `Fecha ${d.fecha}${atravessa ? " do dia seguinte" : ""}.`;
  return corte > 0
    ? `${fecha} Vendas até ${horaDe(corte)} da madrugada ainda contam para ${DIAS_SEMANA[i].toLowerCase()}.`
    : `${fecha} O dia vira à meia-noite.`;
}

function FuncionamentoContent({ dados }) {
  const { restaurant } = useAuth();
  const [form, setForm] = useState(() => ({
    fuso: dados.config.fuso,
    folga_min: dados.config.folga_min,
    dias: diasIniciais(dados.config.dias),
  }));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");

  const mudar = (campo, valor) => {
    setOk("");
    setForm((f) => ({ ...f, [campo]: valor }));
  };
  const mudarDia = (i, campo, valor) =>
    mudar(
      "dias",
      form.dias.map((d, n) => (n === i ? { ...d, [campo]: valor } : d))
    );

  const primeiroAberto = ORDEM.find((i) => form.dias[i].aberto);
  const repetir = () => {
    const modelo = form.dias[primeiroAberto];
    mudar(
      "dias",
      form.dias.map((d) => (d.aberto ? { ...d, abre: modelo.abre, fecha: modelo.fecha } : d))
    );
  };

  const fusos = FUSOS.some((f) => f.id === form.fuso) ? FUSOS : [...FUSOS, { id: form.fuso, nome: form.fuso }];

  const salvar = async (e) => {
    e.preventDefault();
    setErro("");
    setOk("");
    if (form.dias.some((d) => d.aberto && (minutosDe(d.abre) === null || minutosDe(d.fecha) === null))) {
      setErro("Preencha a hora de abrir e de fechar em todos os dias marcados.");
      return;
    }
    setSalvando(true);
    const { error } = await supabase.from("funcionamento_config").upsert(
      {
        restaurant_id: restaurant.id,
        fuso: form.fuso,
        folga_min: form.folga_min,
        dias: form.dias,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "restaurant_id" }
    );
    setSalvando(false);
    if (error) {
      setErro(
        error.message?.includes("funcionamento_config")
          ? "A tabela de horários ainda não foi criada no banco. Rode o SQL 044 e tente de novo."
          : error.message
      );
      return;
    }
    await carregarFuncionamento(restaurant.id);
    setOk("Salvo! Os relatórios já usam esse horário.");
  };

  return (
    <div>
      <p>
        <Link to="/gestao/administracao">&larr; Voltar para a Gestão</Link>
      </p>

      <form onSubmit={salvar}>
        <div className="card">
          <h2>Horário de funcionamento</h2>
          <p style={{ color: "var(--color-text-muted)", marginTop: -8 }}>
            Define em qual dia cada venda entra nos relatórios.
          </p>

          <div className="field">
            <label htmlFor="fun-fuso">Fuso horário do restaurante</label>
            <select id="fun-fuso" value={form.fuso} onChange={(e) => mudar("fuso", e.target.value)}>
              {fusos.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="horarios">
            {ORDEM.map((i) => {
              const d = form.dias[i];
              return (
                <div key={i} className="horario-dia">
                  <label className="horario-nome">
                    <input type="checkbox" checked={d.aberto} onChange={(e) => mudarDia(i, "aberto", e.target.checked)} />
                    {DIAS_SEMANA[i]}
                  </label>
                  {d.aberto ? (
                    <>
                      <label className="horario-hora">
                        Abre
                        <input type="time" value={d.abre} onChange={(e) => mudarDia(i, "abre", e.target.value)} />
                      </label>
                      <label className="horario-hora">
                        Fecha
                        <input type="time" value={d.fecha} onChange={(e) => mudarDia(i, "fecha", e.target.value)} />
                      </label>
                      <small className="horario-explica">{explicacao(form, i)}</small>
                    </>
                  ) : (
                    <span className="horario-fechado">Fechado</span>
                  )}
                </div>
              );
            })}
          </div>
          {primeiroAberto !== undefined && (
            <button type="button" className="fid-link" onClick={repetir}>
              Usar o horário de {DIAS_SEMANA[primeiroAberto].toLowerCase()} em todos os dias marcados
            </button>
          )}

          <div className="field" style={{ marginTop: 14 }}>
            <label htmlFor="fun-folga">Folga depois de fechar</label>
            <select id="fun-folga" value={form.folga_min} onChange={(e) => mudar("folga_min", Number(e.target.value))}>
              {(FOLGAS.includes(form.folga_min) ? FOLGAS : [...FOLGAS, form.folga_min]).map((m) => (
                <option key={m} value={m}>
                  {m === 0 ? "Sem folga" : `${m / 60} hora${m > 60 ? "s" : ""}`}
                </option>
              ))}
            </select>
            <small style={{ color: "var(--color-text-muted)" }}>Para contas fechadas um pouco depois do expediente.</small>
          </div>

          {erro && <div className="error-box">{erro}</div>}
          {ok && <div className="info-box">{ok}</div>}

          <button className="btn-primary" type="submit" disabled={salvando} style={{ width: "auto", padding: "10px 24px" }}>
            {salvando ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function FuncionamentoAdmin() {
  return (
    <AdminPinGate>
      <ComFuncionamento>{(dados) => <FuncionamentoContent dados={dados} />}</ComFuncionamento>
    </AdminPinGate>
  );
}
