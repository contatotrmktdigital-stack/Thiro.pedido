import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";
import { useRadio } from "../../context/RadioContext";
import { MINUTOS_AMARELO, MINUTOS_ATRASO } from "../../lib/tempoPedido";
import Icone from "../../components/Icone";
import { itensDaTela } from "../../lib/setor";

const MAX_MESAS = 12;

// Tela inicial da equipe: o movimento do momento. De propósito, nada de valores de venda aqui:
// dinheiro só aparece dentro da Gestão, depois da senha.
function useMovimento() {
  const [comandas, setComandas] = useState(null);
  const [fila, setFila] = useState(null);

  const carregar = useCallback(async () => {
    const [abertas, itens] = await Promise.all([
      supabase.from("comandas").select("id, tipo, mesa_numero, created_at").eq("status", "aberta").order("created_at"),
      supabase
        .from("comanda_itens")
        .select("id, setor, created_at, comandas!inner(id)")
        .in("status", ["pendente", "preparo"])
        .order("created_at"),
    ]);
    // Sem resposta, fica o traço: melhor do que mostrar um zero que não é verdade.
    setComandas(abertas.error ? null : abertas.data || []);
    setFila(itens.error ? null : itens.data || []);
  }, []);

  useEffect(() => {
    carregar();
    const canal = supabase
      .channel("inicio-movimento")
      .on("postgres_changes", { event: "*", schema: "public", table: "comandas" }, () => carregar())
      .on("postgres_changes", { event: "*", schema: "public", table: "comanda_itens" }, () => carregar())
      .subscribe();
    // Cobre o caso de o tempo real cair.
    const repetir = setInterval(carregar, 30000);
    return () => {
      supabase.removeChannel(canal);
      clearInterval(repetir);
    };
  }, [carregar]);

  return { comandas, fila };
}

function useAgora() {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return agora;
}

function nomeCurto(comanda) {
  if (comanda.tipo === "mesa") return `Mesa ${comanda.mesa_numero}`;
  return comanda.tipo === "balcao" ? "Balcão" : "Delivery";
}

function relogio(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const dois = (n) => String(n).padStart(2, "0");
  const resto = `${dois(Math.floor((s % 3600) / 60))}:${dois(s % 60)}`;
  return s >= 3600 ? `${Math.floor(s / 3600)}:${resto}` : resto;
}

function faixas(fila, agora) {
  const conta = { azul: 0, amarelo: 0, vermelho: 0 };
  for (const item of fila) {
    const min = (agora - new Date(item.created_at).getTime()) / 60000;
    conta[min >= MINUTOS_ATRASO ? "vermelho" : min >= MINUTOS_AMARELO ? "amarelo" : "azul"] += 1;
  }
  return [
    { cor: "azul", n: conta.azul, texto: `até ${MINUTOS_AMARELO} min` },
    { cor: "amarelo", n: conta.amarelo, texto: `${MINUTOS_AMARELO} a ${MINUTOS_ATRASO} min` },
    { cor: "vermelho", n: conta.vermelho, texto: conta.vermelho === 1 ? "atrasado" : "atrasados" },
  ];
}

// Um bloco por fila de preparo (Cozinha e, quando separado, Bar).
function BlocoFila({ para, classe, nome, fila, agora }) {
  const tempos = faixas(fila || [], agora);
  const maisAntigo = fila?.length ? Math.min(...fila.map((i) => new Date(i.created_at).getTime())) : null;

  return (
    <Link to={para} className={`inicio-bloco ${classe}`}>
      <span className="inicio-cabeca">
        <span className="inicio-nome">{nome}</span>
        <Icone nome="seta" tamanho={24} />
      </span>
      <span className="inicio-total">
        <b key={fila?.length}>{fila?.length ?? "–"}</b>
        <span>{fila?.length === 1 ? "pedido na fila" : "pedidos na fila"}</span>
        {maisAntigo && (
          <span className="inicio-antigo">
            mais antigo <strong>{relogio(agora - maisAntigo)}</strong>
          </span>
        )}
      </span>
      <span className="inicio-tempos">
        <span className="inicio-barra" aria-hidden="true">
          {tempos.map((t) => t.n > 0 && <i key={t.cor} className={t.cor} style={{ flexGrow: t.n }} />)}
        </span>
        <span className="inicio-legendas">
          {fila?.length === 0 ? (
            <em>Fila vazia.</em>
          ) : (
            tempos.map((t) => (
              <span key={t.cor} className={t.cor}>
                <b>{fila ? t.n : "–"}</b> {t.texto}
              </span>
            ))
          )}
        </span>
      </span>
    </Link>
  );
}

export default function GestaoHome() {
  const { comandas, fila } = useMovimento();
  const agora = useAgora();
  const radio = useRadio();
  const { barSeparado } = useOutletContext();
  const hoje = new Date(agora);
  const daFila = (tela) => (fila ? itensDaTela(fila, tela, barSeparado) : null);

  return (
    <div className="inicio">
      <h1 className="so-leitor">Escolha a área de trabalho</h1>

      <div className="inicio-topo">
        <div>
          <div className="inicio-hora">{hoje.toLocaleTimeString("pt-BR")}</div>
          <div className="inicio-data">
            {hoje.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}
          </div>
        </div>
        <Link to="/radio" className="inicio-radio">
          <Icone nome="microfone" tamanho={16} />
          Rádio
          {radio.conectado && <span className={`radio-ponto${radio.falando ? " falando" : ""}`} aria-label="rádio ligado" />}
        </Link>
      </div>

      <div className={`inicio-blocos${barSeparado ? " tres" : ""}`}>
        <Link to="/garcom" className="inicio-bloco inicio-garcom">
          <span className="inicio-cabeca">
            <span className="inicio-nome">Garçom</span>
            <Icone nome="seta" tamanho={24} />
          </span>
          <span className="inicio-total">
            <b key={comandas?.length}>{comandas?.length ?? "–"}</b>
            <span>{comandas?.length === 1 ? "comanda aberta" : "comandas abertas"}</span>
          </span>
          <span className="inicio-mesas">
            {comandas?.slice(0, MAX_MESAS).map((c) => (
              <span key={c.id}>{nomeCurto(c)}</span>
            ))}
            {comandas?.length > MAX_MESAS && <span>+{comandas.length - MAX_MESAS}</span>}
            {comandas?.length === 0 && <em>Salão livre no momento.</em>}
          </span>
        </Link>

        <BlocoFila para="/cozinha" classe="inicio-cozinha" nome="Cozinha" fila={daFila("cozinha")} agora={agora} />
        {barSeparado && <BlocoFila para="/bar" classe="inicio-bar" nome="Bar" fila={daFila("bar")} agora={agora} />}
      </div>

      <Link to="/gestao/administracao" className="inicio-gestao">
        <span className="inicio-gestao-nome">
          <Icone nome="cadeado" tamanho={20} />
          Gestão
        </span>
        <span className="inicio-gestao-texto">
          Relatórios, cardápio e ajustes · pede a senha
          <Icone nome="seta" tamanho={18} />
        </span>
      </Link>
    </div>
  );
}
