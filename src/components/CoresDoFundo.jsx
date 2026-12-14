import { buildStaffThemeVars } from "../lib/theme";
import { TEMAS, degrade2Padrao, corValida, usaVisualAlp } from "../lib/cores";
import { DEFAULT_COR_PRIMARIA } from "../lib/theme";

// Prévia no mesmo desenho do fundo das telas da equipe.
// As mesmas duas cores pintam o topo da tela do cliente (QR Code).
const desenho = (cor1, cor2, fundo) => ({
  backgroundColor: fundo,
  backgroundImage: [
    "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)",
    "linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
    `radial-gradient(22rem 12rem at 0% 0%, ${cor1}70, transparent 70%)`,
    `radial-gradient(20rem 11rem at 105% 100%, ${cor2}40, transparent 72%)`,
  ].join(", "),
  backgroundSize: "22px 22px, 22px 22px, 100% 100%, 100% 100%",
});

export default function CoresDoFundo({ corPrimaria, valor, onChange, onTema, disponivel }) {
  const automatica1 = buildStaffThemeVars(corPrimaria)["--color-blue-600"];
  const efetiva1 = (cor) => corValida(cor) || automatica1;
  const efetiva2 = (cor) => corValida(cor) || degrade2Padrao(corPrimaria);

  const seletor = (chave, rotulo, efetiva) => (
    <label style={{ display: "inline-flex", alignItems: "center", gap: 8, margin: 0 }}>
      <input
        type="color"
        value={efetiva(valor[chave])}
        onChange={(e) => onChange({ ...valor, [chave]: e.target.value })}
        style={{ width: 48, height: 40, padding: 2, border: "1px solid var(--color-border)", borderRadius: "var(--radius)" }}
      />
      {rotulo}
    </label>
  );

  return (
    <div className="field">
      <label>Temas prontos e cores do fundo</label>
      <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem", marginTop: -4 }}>
        Um tema muda a cor principal e o fundo. Toque em Salvar para valer.
      </p>

      {!disponivel ? (
        <div className="info-box">Para escolher as cores do fundo, rode primeiro o SQL 045 no Supabase.</div>
      ) : (
        <>
          <div
            role="img"
            aria-label="Prévia do fundo"
            style={{
              ...desenho(
                efetiva1(valor.cor1),
                efetiva2(valor.cor2),
                usaVisualAlp({ cor_primaria: corPrimaria, cor_degrade_1: valor.cor1, cor_degrade_2: valor.cor2 }) ? "#051322" : "#080b12"
              ),
              width: "100%",
              maxWidth: 420,
              height: 140,
              marginBottom: 12,
              border: "1px solid var(--color-border)",
              borderRadius: 12,
            }}
          />

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            {TEMAS.map((c) => {
              const principal = c.principal || DEFAULT_COR_PRIMARIA;
              const escolhida = corPrimaria.toLowerCase() === principal && valor.cor1 === c.cor1 && valor.cor2 === c.cor2;
              const luz1 = corValida(c.cor1) || buildStaffThemeVars(principal)["--color-blue-600"];
              const luz2 = corValida(c.cor2) || degrade2Padrao(principal);
              return (
                <button
                  key={c.nome}
                  type="button"
                  className="btn-secondary"
                  aria-pressed={escolhida}
                  onClick={() => onTema(c)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    width: "auto",
                    padding: "7px 12px",
                    borderColor: escolhida ? "var(--color-blue-600)" : undefined,
                    boxShadow: escolhida ? "0 0 0 1px var(--color-blue-600)" : undefined,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{ width: 22, height: 14, borderRadius: 4, background: `linear-gradient(90deg, ${luz1}, ${luz2})` }}
                  />
                  {c.nome}
                </button>
              );
            })}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
            {seletor("cor1", "Luz de cima", efetiva1)}
            {seletor("cor2", "Luz de baixo", efetiva2)}
          </div>
        </>
      )}
    </div>
  );
}
