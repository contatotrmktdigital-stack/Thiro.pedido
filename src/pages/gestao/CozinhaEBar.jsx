import { useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../context/AuthContext";
import { avisar } from "../../lib/avisos";
import { LABEL_SETOR } from "../../lib/setor";

// Duas listas: o que vai para a Cozinha e o que vai para o Bar. Um toque muda o produto de lado.
export default function CozinhaEBar({ produtos, categorias, onSetorMudou }) {
  const { restaurant, refreshProfile } = useAuth();
  const [ocupado, setOcupado] = useState("");
  const [erro, setErro] = useState("");
  const ligado = Boolean(restaurant?.bar_separado);
  // Sem a coluna no banco (SQL 047 não rodado), o liga/desliga não tem onde gravar.
  const semSql = restaurant && !("bar_separado" in restaurant);
  const ativos = produtos.filter((p) => p.ativo);

  const alternarTela = async () => {
    setOcupado("tela");
    setErro("");
    const { data, error } = await supabase
      .from("restaurants")
      .update({ bar_separado: !ligado })
      .eq("id", restaurant.id)
      .select("id");
    if (error || !data?.length) {
      setErro(error?.message || "Não foi possível salvar. Tente de novo.");
    } else {
      await refreshProfile();
      avisar(ligado ? "Tela do Bar desligada" : "Tela do Bar ligada");
    }
    setOcupado("");
  };

  const mover = async (produto, setor) => {
    setOcupado(produto.id);
    setErro("");
    const { data, error } = await supabase.from("produtos").update({ setor }).eq("id", produto.id).select("id");
    if (error || !data?.length) {
      setErro(error?.message || "Não foi possível salvar. Tente de novo.");
    } else {
      onSetorMudou(produto.id, setor);
      avisar(`${produto.nome} agora vai para ${setor === "bar" ? "o Bar" : "a Cozinha"}`);
    }
    setOcupado("");
  };

  const lista = (setor) => {
    const outro = setor === "bar" ? "cozinha" : "bar";
    const doSetor = ativos.filter((p) => (p.setor === "bar" ? "bar" : "cozinha") === setor);
    return (
      <div className="card">
        <h2>
          Vai para {setor === "bar" ? "o Bar" : "a Cozinha"} <span className="setores-total">{doSetor.length}</span>
        </h2>
        {doSetor.length === 0 && <p style={{ color: "var(--color-text-muted)" }}>Nenhum produto.</p>}
        {categorias.map((categoria) => {
          const itens = doSetor.filter((p) => p.categoria_id === categoria.id);
          if (!itens.length) return null;
          return (
            <section key={categoria.id} className="setores-grupo">
              <h3>{categoria.nome}</h3>
              <ul>
                {itens.map((p) => (
                  <li key={p.id}>
                    <span>{p.nome}</span>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={Boolean(ocupado)}
                      onClick={() => mover(p, outro)}
                      aria-label={`Mandar ${p.nome} para ${LABEL_SETOR[outro]}`}
                    >
                      → {LABEL_SETOR[outro]}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {erro && <div className="error-box">{erro}</div>}
      <div className="setores-troca">
        {semSql ? (
          <p className="info-box">Para ligar a tela do Bar, falta rodar o SQL 047 no Supabase.</p>
        ) : (
          <label className="troca">
            <input type="checkbox" checked={ligado} disabled={ocupado === "tela"} onChange={alternarTela} />
            <span className="troca-trilho" aria-hidden="true" />
            <span className="troca-texto">
              <strong>{ligado ? "Tela do Bar ligada" : "Tela do Bar desligada"}</strong>
              <small>
                {ligado ? "Cozinha e Bar recebem cada um os seus pedidos." : "Todos os pedidos aparecem na Cozinha."}
              </small>
            </span>
          </label>
        )}
      </div>
      <div className="setores-colunas">
        {lista("cozinha")}
        {lista("bar")}
      </div>
      <p style={{ color: "var(--color-text-muted)" }}>Mudanças valem para os próximos pedidos.</p>
    </>
  );
}
