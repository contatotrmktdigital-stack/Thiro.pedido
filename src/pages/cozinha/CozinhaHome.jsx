import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { liberarSomNoPrimeiroToque, tocarSom } from "../../lib/som";
import AvisosPush from "../../components/AvisosPush";
import { useRadio } from "../../context/RadioContext";
import { Link, Navigate, useOutletContext } from "react-router-dom";
import { usePushToTalk } from "../../lib/usePushToTalk";
import Icone from "../../components/Icone";
import Equalizador from "../../components/Equalizador";
import { MINUTOS_AMARELO, MINUTOS_ATRASO, MINUTOS_BARRA_CHEIA } from "../../lib/tempoPedido";
import { itensDaTela } from "../../lib/setor";

// Apertar para falar direto da tela da Cozinha ou do Bar (o aparelho fica o dia todo aqui).
function FalarDaCozinha() {
  const { parar, aoApertarBotao, falando, conectado } = usePushToTalk({ ignorarBotoes: true });
  if (!conectado) return null;
  return (
    <button
      type="button"
      className={`radio-falar-mini${falando ? " falando" : ""}`}
      onPointerDown={aoApertarBotao}
      onPointerUp={parar}
      onPointerCancel={parar}
      onLostPointerCapture={parar}
      onContextMenu={(e) => e.preventDefault()}
    >
      {falando ? <Equalizador /> : <Icone nome="microfone" />}
      {falando ? "Falando..." : "Segure para falar"}
    </button>
  );
}

// "Marcar pronto" já grava direto como "entregue" — o garçom não confirma entrega à parte.
const PROXIMO_STATUS = {
  pendente: "preparo",
  preparo: "entregue",
};

const LABEL_ACAO = {
  pendente: "Iniciar preparo",
  preparo: "Marcar pronto",
};

function segundosDesde(isoString, agora) {
  return Math.max(0, Math.floor((agora - new Date(isoString).getTime()) / 1000));
}

function faixaDoTempo(min) {
  if (min >= MINUTOS_ATRASO) return "vermelho";
  if (min >= MINUTOS_AMARELO) return "amarelo";
  return "azul";
}

function relogio(segundos) {
  const dois = (n) => String(n).padStart(2, "0");
  const h = Math.floor(segundos / 3600);
  const resto = `${dois(Math.floor((segundos % 3600) / 60))}:${dois(segundos % 60)}`;
  return h > 0 ? `${h}:${resto}` : resto;
}

function textoTempo(min) {
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `há ${h} h` : `há ${h} h ${m} min`;
}

function labelAtendimento(comanda) {
  if (!comanda) return "";
  if (comanda.tipo === "mesa") {
    return `Mesa ${comanda.mesa_numero} · Comanda ${comanda.comandas_fisicas?.numero}${comanda.cliente_nome ? ` · ${comanda.cliente_nome}` : ""}`;
  }
  if (comanda.tipo === "balcao") {
    return `Balcão · ${comanda.cliente_nome}`;
  }
  return comanda.cliente_nome ? `Delivery · ${comanda.cliente_nome}` : "Delivery";
}

function Coluna({ titulo, itens, agora, busyId, saindo, chegaram, onAvancar, vazio, visivel, marcarBar }) {
  return (
    <section className={`cozinha-coluna${visivel ? "" : " oculta"}`}>
      <h2 className="cozinha-coluna-titulo">
        {titulo} <span>{itens.length}</span>
      </h2>
      {itens.length === 0 ? (
        <p className="cozinha-vazio">{vazio}</p>
      ) : (
        <div className="cozinha-lista">
          {itens.map((item) => {
            const segundos = segundosDesde(item.created_at, agora);
            const min = Math.floor(segundos / 60);
            const atrasado = min >= MINUTOS_ATRASO;
            const classes = [
              "cozinha-card",
              `faixa-${faixaDoTempo(min)}`,
              atrasado && "atrasado",
              item.status === "pendente" && chegaram.has(item.id) && "chegou",
              saindo === `${item.id}:${item.status}` && "saindo",
            ];
            return (
              <article key={item.id} className={classes.filter(Boolean).join(" ")}>
                <div className="cozinha-card-topo">
                  <strong>{labelAtendimento(item.comandas)}</strong>
                  <span className={`cozinha-tempo${atrasado ? " atrasado" : ""}`} title={textoTempo(min)}>
                    {relogio(segundos)}
                  </span>
                </div>
                <div className="cozinha-barra" aria-hidden="true">
                  <i style={{ width: `${Math.min(100, (segundos / (MINUTOS_BARRA_CHEIA * 60)) * 100)}%` }} />
                </div>
                <p className="cozinha-card-item">
                  {item.quantidade}x {item.nome_produto}
                  {marcarBar && item.setor === "bar" && <span className="cozinha-bar-tag">Bar</span>}
                </p>
                {item.observacao && (
                  <p className="cozinha-card-obs">
                    <Icone nome="alerta" /> {item.observacao}
                  </p>
                )}
                <button
                  type="button"
                  className="cozinha-acao"
                  disabled={busyId === item.id}
                  onClick={() => onAvancar(item)}
                >
                  {busyId === item.id ? "Atualizando..." : LABEL_ACAO[item.status]}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

// A mesma tela serve a Cozinha e o Bar: muda só quais itens aparecem.
export default function CozinhaHome({ tela = "cozinha" }) {
  const radio = useRadio();
  const { barSeparado } = useOutletContext();
  const ehBar = tela === "bar";
  const [itens, setItens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [aba, setAba] = useState("novos");
  const [agora, setAgora] = useState(() => Date.now());
  const [aoVivo, setAoVivo] = useState(false);
  const [saindo, setSaindo] = useState(null);
  const [chegaram, setChegaram] = useState(() => new Set());
  const conhecidos = useRef(null);
  const audioRef = useRef(null);

  const loadItens = useCallback(async () => {
    setError("");
    // Não filtra pela comanda estar "aberta" de propósito: às vezes o cliente paga (fechando a
    // comanda) antes da cozinha terminar de preparar — o pedido tem que continuar aparecendo pra
    // cozinha até ela mesma marcar como pronto, independente da comanda já estar fechada ou não.
    const { data, error: fetchError } = await supabase
      .from("comanda_itens")
      .select(
        "id, nome_produto, setor, quantidade, observacao, status, created_at, comandas!inner(tipo, mesa_numero, cliente_nome, comandas_fisicas(numero))"
      )
      .in("status", ["pendente", "preparo"])
      .order("created_at");

    if (fetchError) setError(fetchError.message);
    else {
      const lista = itensDaTela(data || [], tela, barSeparado);
      // Bipe com a página aberta quando chega item novo (o aviso com o site fechado é o push).
      const pendentes = lista.filter((i) => i.status === "pendente");
      if (conhecidos.current === null) {
        conhecidos.current = new Set(pendentes.map((i) => i.id));
      } else if (pendentes.some((i) => !conhecidos.current.has(i.id))) {
        const novidades = pendentes.filter((i) => !conhecidos.current.has(i.id)).map((i) => i.id);
        setChegaram(new Set(novidades));
        setAgora(Date.now());
        pendentes.forEach((i) => conhecidos.current.add(i.id));
        tocarSom(audioRef, "pedido");
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      }
      setItens(lista);
    }
    setLoading(false);
  }, [tela, barSeparado]);

  useEffect(() => {
    // Mudou o que esta tela mostra: o que já estava na fila não é "pedido novo".
    conhecidos.current = null;
    loadItens();

    const channel = supabase
      .channel(`${tela}-comanda-itens`)
      .on("postgres_changes", { event: "*", schema: "public", table: "comanda_itens" }, () => {
        loadItens();
      })
      .subscribe((situacao) => setAoVivo(situacao === "SUBSCRIBED"));

    const soltarSom = liberarSomNoPrimeiroToque(audioRef);

    return () => {
      supabase.removeChannel(channel);
      soltarSom();
    };
  }, [loadItens, tela]);

  useEffect(() => {
    const timer = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAvancar = async (item) => {
    const novoStatus = PROXIMO_STATUS[item.status];
    if (!novoStatus) return;

    setBusyId(item.id);
    setSaindo(`${item.id}:${item.status}`);
    setError("");
    // O cartão desliza para o lado enquanto grava; se a gravação falhar, ele volta.
    const [{ data, error: updateError }] = await Promise.all([
      supabase.from("comanda_itens").update({ status: novoStatus }).eq("id", item.id).select("id"),
      new Promise((fim) => setTimeout(fim, 300)),
    ]);
    setBusyId(null);

    if (updateError || !data || data.length === 0) {
      setSaindo(null);
      setError(
        updateError?.message || "Não foi possível atualizar esse pedido (nenhuma alteração foi salva). Tente de novo."
      );
      return;
    }
    await loadItens();
    setSaindo(null);
  };

  if (ehBar && !barSeparado) {
    return <Navigate to="/cozinha" replace />;
  }

  if (loading) {
    return <p>Carregando pedidos...</p>;
  }

  const novos = itens.filter((i) => i.status === "pendente");
  const emPreparo = itens.filter((i) => i.status === "preparo");
  const atrasados = itens.filter((i) => segundosDesde(i.created_at, agora) >= MINUTOS_ATRASO * 60).length;
  const contadores = [
    { classe: "novos", numero: novos.length, nome: "Novos" },
    { classe: "preparo", numero: emPreparo.length, nome: "Preparando" },
    { classe: `atrasados${atrasados > 0 ? " tem" : ""}`, numero: atrasados, nome: "Atrasados" },
  ];

  return (
    <div className="cozinha">
      {error && <div className="error-box">{error}</div>}

      <div className="cozinha-resumo">
        <div>
          <div className="cozinha-titulo">
            <h1>{ehBar ? "Bar" : "Cozinha"}</h1>
            <span className={`ao-vivo${aoVivo ? " ligado" : ""}`}>
              <i />
              {aoVivo ? "ao vivo" : "conectando"}
            </span>
          </div>
          <p>Atualiza sozinha quando o garçom lança novos itens.</p>
        </div>
        <div className="cozinha-contadores">
          {contadores.map((c) => (
            <span key={c.nome} className={c.classe}>
              <b key={c.numero}>{c.numero}</b>
              {c.nome}
            </span>
          ))}
        </div>
      </div>

      <div className="cozinha-controles">
        <AvisosPush />
        {radio.audioBloqueado && (
          <button type="button" className="radio-som" onClick={radio.tocarParaAtivarSom}>
            <Icone nome="volume" /> Toque aqui para ativar o som do rádio
          </button>
        )}
        {radio.status !== "nao_configurado" && (
          <label className="radio-cozinha">
            <input type="checkbox" checked={radio.cozinhaLigada} onChange={(e) => radio.setCozinhaLigada(e.target.checked)} />
            <span>
              {ehBar ? "Rádio do bar" : "Rádio da cozinha"}{" "}
              {radio.cozinhaLigada
                ? radio.conectado
                  ? "ligado ✓"
                  : radio.status === "sessao"
                    ? "sem acesso (saia e entre de novo)"
                    : "conectando..."
                : "desligado"}
            </span>
            <Link to="/radio">abrir rádio</Link>
          </label>
        )}
        {radio.status !== "nao_configurado" && <FalarDaCozinha />}
      </div>

      <div className="cozinha-abas" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={aba === "novos"}
          className={`cozinha-aba${aba === "novos" ? " ativa" : ""}`}
          onClick={() => setAba("novos")}
        >
          Novos ({novos.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === "preparo"}
          className={`cozinha-aba${aba === "preparo" ? " ativa" : ""}`}
          onClick={() => setAba("preparo")}
        >
          Em preparo ({emPreparo.length})
        </button>
      </div>

      <div className="cozinha-colunas">
        <Coluna
          titulo="Novos"
          itens={novos}
          agora={agora}
          busyId={busyId}
          saindo={saindo}
          chegaram={chegaram}
          onAvancar={handleAvancar}
          vazio="Nenhum pedido novo. Assim que o garçom enviar, aparece aqui."
          visivel={aba === "novos"}
          marcarBar={!barSeparado}
        />
        <Coluna
          titulo="Em preparo"
          itens={emPreparo}
          agora={agora}
          busyId={busyId}
          saindo={saindo}
          chegaram={chegaram}
          onAvancar={handleAvancar}
          vazio="Nada em preparo no momento."
          visivel={aba === "preparo"}
          marcarBar={!barSeparado}
        />
      </div>
    </div>
  );
}
