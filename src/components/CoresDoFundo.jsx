import { buildStaffThemeVars } from "../lib/theme";
import { COMBINACOES, DEGRADE_2_PADRAO, corValida } from "../lib/cores";

// Prévia no mesmo desenho do fundo das telas da equipe.
// As mesmas duas cores pintam o topo da tela do cliente (QR Code).
const desenho = (cor1, cor2) => ({
  backgroundColor: "#080b12",
  backgroundImage: [
    "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)",
    "linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
    `radial-gradient(22rem 12rem at 0% 0%, ${cor1}70, transparent 70%)`,
    `radial-gradient(20rem 11rem at 105% 100%, ${cor2}40, transparent 72%)`,
  ].join(", "),
  backgroundSize: "22px 22px, 22px 22px, 100% 100%, 100% 100%",
});

export default function CoresDoFundo({ corPrimaria, valor, onChange, disponivel }) {
  const automatica1 = buildStaffThemeVars(corPrimaria)["--color-blue-600"];
  const efetiva1 = (cor) => corValida(cor) || automatica1;
  const efetiva2 = (cor) => corValida(cor) || DEGRADE_2_PADRAO;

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
      <label>Cores do fundo (degradê)</label>
      <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem", marginTop: -4 }}>
        Aparecem no fundo das telas da equipe (início, garçom, cozinha, gestão e rádio) e no topo da tela que o
        cliente vê ao ler o QR Code.
      </p>

      {!disponivel ? (
        <div className="info-box">Para escolher as cores do fundo, rode primeiro o SQL 045 no Supabase.</div>
      ) : (
        <>
          <div
            role="img"
            aria-label="Prévia do fundo"
            style={{
              ...desenho(efetiva1(valor.cor1), efetiva2(valor.cor2)),
              width: "100%",
              maxWidth: 420,
              height: 140,
              marginBottom: 12,
              border: "1px solid var(--color-border)",
              borderRadius: 12,
            }}
          />

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            {COMBINACOES.map((c) => {
              const escolhida = valor.cor1 === c.cor1 && valor.cor2 === c.cor2;
              return (
                <button
                  key={c.nome}
                  type="button"
                  className="btn-secondary"
                  aria-pressed={escolhida}
                  onClick={() => onChange({ cor1: c.cor1, cor2: c.cor2 })}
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
                    style={{
                      width: 22,
                      height: 14,
                      borderRadius: 4,
                      background: `linear-gradient(90deg, ${efetiva1(c.cor1)}, ${efetiva2(c.cor2)})`,
                    }}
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
