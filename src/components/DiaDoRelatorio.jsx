import { useState } from "react";
import { DIAS_SEMANA, diaDaSemana, diaMes } from "../lib/diaComercial";

const nome = (dia) => `${DIAS_SEMANA[diaDaSemana(dia)]}, ${diaMes(dia)}`;

// Comanda aberta num dia e fechada em outro: em qual dia a venda entra no relatório?
export default function DiaDoRelatorio({ abertura, hoje, ocupado, onConfirmar, onCancelar }) {
  const [opcao, setOpcao] = useState("abertura");
  const [outro, setOutro] = useState(abertura);
  const escolhido = opcao === "abertura" ? abertura : opcao === "hoje" ? hoje : outro;
  const valido = Boolean(escolhido) && escolhido >= abertura && escolhido <= hoje;

  const linha = (valor, texto, detalhe) => (
    <label className="dia-opcao">
      <input type="radio" name="dia-relatorio" checked={opcao === valor} onChange={() => setOpcao(valor)} />
      <span>
        <strong>{texto}</strong>
        <small>{detalhe}</small>
      </span>
    </label>
  );

  return (
    <div className="modal-backdrop" onClick={onCancelar}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dia-titulo"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="dia-titulo" style={{ marginTop: 0 }}>
          Em qual dia entra no relatório?
        </h2>
        <p style={{ color: "var(--color-text-muted)", marginTop: -8 }}>Esta comanda foi aberta em outro dia.</p>
        {linha("abertura", nome(abertura), "Dia em que a comanda foi aberta")}
        {linha("hoje", nome(hoje), "Hoje")}
        {linha("outro", "Outro dia", `Entre ${diaMes(abertura)} e ${diaMes(hoje)}`)}
        {opcao === "outro" && (
          <div className="field">
            <input type="date" aria-label="Outro dia" value={outro} min={abertura} max={hoje} onChange={(e) => setOutro(e.target.value)} />
          </div>
        )}
        <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn-primary btn-accent"
            disabled={!valido || ocupado}
            onClick={() => onConfirmar(escolhido)}
            style={{ width: "auto", padding: "10px 18px" }}
          >
            {ocupado ? "Fechando..." : "Fechar comanda"}
          </button>
          <button type="button" className="btn-secondary" onClick={onCancelar} style={{ width: "auto", padding: "10px 18px" }}>
            Voltar
          </button>
        </div>
      </div>
    </div>
  );
}
