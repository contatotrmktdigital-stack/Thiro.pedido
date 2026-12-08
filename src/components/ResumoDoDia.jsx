import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { hojeString } from "../lib/dateRanges";
import { diaComercial, somarDias } from "../lib/diaComercial";
import { buscarEmLotes } from "../lib/buscarTudo";
import { buscarVendas, faturamentoDe, totalPorForma } from "../lib/vendas";
import ValorAnimado from "./ValorAnimado";

const FORMAS = { pix: "Pix", credito: "Crédito", debito: "Débito", dinheiro: "Dinheiro" };
const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

const moeda = (valor) => Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const soma = (lista, valor) => lista.reduce((total, item) => total + valor(item), 0);
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// Mesmas contas dos Relatórios: dia comercial do restaurante, sem os 10% da casa.
async function carregarResumo(config) {
  const hoje = hojeString(config);
  const semanaPassada = somarDias(hoje, -7);
  const campos = "id, forma_pagamento, valor_total, valor_taxa_servico, fechada_at";

  const [vendas, antes, abertas, insumos, pendentes] = await Promise.all([
    buscarVendas({ campos, dataInicial: hoje, dataFinal: hoje, config }),
    buscarVendas({ campos, dataInicial: semanaPassada, dataFinal: semanaPassada, config }),
    supabase.from("comandas").select("id, created_at, comanda_itens(preco_unitario, quantidade, status)").eq("status", "aberta"),
    supabase.from("insumos").select("quantidade_estoque, estoque_minimo"),
    supabase.rpc("fidelidade_pendentes"),
  ]);
  if (vendas.error || abertas.error) throw vendas.error || abertas.error;

  const comandas = vendas.data;
  const [itens, partes] = await Promise.all([
    buscarEmLotes(
      comandas.map((c) => c.id),
      (lote) =>
        supabase
          .from("comanda_itens")
          .select("nome_produto, quantidade, divisao_de", { count: "exact" })
          .in("comanda_id", lote)
          .neq("status", "cancelado")
          .order("id")
    ),
    buscarEmLotes(
      comandas.filter((c) => c.forma_pagamento === "dividido").map((c) => c.id),
      (lote) => supabase.from("comanda_pagamentos").select("comanda_id, forma, valor", { count: "exact" }).in("comanda_id", lote).order("id")
    ),
  ]);
  if (itens.error || partes.error) throw itens.error || partes.error;

  const partesPorComanda = {};
  for (const parte of partes.data) (partesPorComanda[parte.comanda_id] ||= []).push(parte);

  const vendidos = new Map();
  for (const item of itens.data) {
    // parte de divisão igual não é unidade a mais; valor avulso não é produto
    if (item.divisao_de || item.nome_produto === "Valor avulso") continue;
    vendidos.set(item.nome_produto, (vendidos.get(item.nome_produto) || 0) + item.quantidade);
  }

  const abertasComValor = abertas.data.map((c) => ({
    dia: diaComercial(c.created_at, config),
    valor: soma(
      (c.comanda_itens || []).filter((i) => i.status !== "cancelado"),
      (i) => Number(i.preco_unitario) * i.quantidade
    ),
  }));

  return {
    hoje,
    total: soma(comandas, faturamentoDe),
    pagas: comandas.length,
    totalAntes: antes.error ? null : soma(antes.data, faturamentoDe),
    formas: Object.keys(FORMAS)
      .map((forma) => ({ nome: FORMAS[forma], valor: totalPorForma(comandas, partesPorComanda, forma) }))
      .filter((f) => f.valor > 0)
      .sort((a, b) => b.valor - a.valor),
    maisVendidos: [...vendidos.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3),
    abertas: abertasComValor.length,
    valorAberto: soma(abertasComValor, (c) => c.valor),
    deOutroDia: abertasComValor.filter((c) => c.dia < hoje).length,
    estoqueBaixo: (insumos.data || []).filter(
      (i) => i.estoque_minimo !== null && Number(i.quantidade_estoque) < Number(i.estoque_minimo)
    ).length,
    visitas: Array.isArray(pendentes.data) ? pendentes.data.length : 0,
  };
}

function comparacao(hoje, totalAntes) {
  if (totalAntes === null) return "";
  const dia = new Date(`${hoje}T12:00:00`).getDay();
  const passado = dia === 0 || dia === 6 ? "passado" : "passada";
  const nome = DIAS[dia];
  if (totalAntes <= 0) return `Sem vendas ${passado === "passado" ? "no" : "na"} ${nome.toLowerCase()} ${passado}`;
  return `${nome} ${passado} o dia fechou em ${moeda(totalAntes)}`;
}

export default function ResumoDoDia({ config }) {
  const [dados, setDados] = useState(null);
  const [falhou, setFalhou] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setDados(await carregarResumo(config));
      setFalhou(false);
    } catch {
      setFalhou(true);
    }
  }, [config]);

  useEffect(() => {
    carregar();
    const repetir = setInterval(carregar, 60000);
    return () => clearInterval(repetir);
  }, [carregar]);

  // Sem resposta do banco não mostramos zero: seria um número que não é verdade.
  if (!dados) {
    return falhou ? (
      <div className="error-box">
        Não foi possível carregar o resumo do dia.{" "}
        <button type="button" className="fid-link" onClick={carregar}>
          Tentar de novo
        </button>
      </div>
    ) : (
      <p className="resumo-espera">Carregando o dia...</p>
    );
  }

  const alertas = [
    dados.deOutroDia > 0 && {
      to: "/gestao/administracao/comandas-abertas",
      texto: plural(dados.deOutroDia, "comanda aberta desde outro dia", "comandas abertas desde outro dia"),
    },
    dados.estoqueBaixo > 0 && {
      to: "/gestao/administracao/estoque",
      texto: plural(dados.estoqueBaixo, "item com estoque baixo", "itens com estoque baixo"),
    },
    dados.visitas > 0 && {
      to: "/gestao/administracao/fidelidade",
      texto: plural(dados.visitas, "visita de fidelidade para aprovar", "visitas de fidelidade para aprovar"),
    },
  ].filter(Boolean);
  const maiorForma = dados.formas[0]?.valor || 1;

  return (
    <section className="resumo" aria-label="Resumo do dia">
      <div className="resumo-topo">
        <h2>Hoje</h2>
        <span>
          {new Date(`${dados.hoje}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
          {falhou && " · sem atualizar agora"}
        </span>
      </div>

      <div className="resumo-numeros">
        <Link to="/gestao/administracao/relatorios" className="resumo-caixa resumo-principal">
          <span>Vendas, sem os 10%</span>
          <strong>
            <ValorAnimado valor={dados.total} />
          </strong>
          <small>{comparacao(dados.hoje, dados.totalAntes)}</small>
        </Link>
        <div className="resumo-caixa">
          <span>Comandas pagas</span>
          <strong>{dados.pagas}</strong>
        </div>
        <div className="resumo-caixa">
          <span>Média por comanda</span>
          <strong>{dados.pagas ? moeda(dados.total / dados.pagas) : "–"}</strong>
        </div>
        <Link to="/gestao/administracao/comandas-abertas" className="resumo-caixa">
          <span>Em aberto agora ({dados.abertas})</span>
          <strong>{moeda(dados.valorAberto)}</strong>
        </Link>
      </div>

      {(dados.formas.length > 0 || dados.maisVendidos.length > 0) && (
        <div className="resumo-listas">
          {dados.formas.length > 0 && (
            <div className="resumo-caixa">
              <span>Como pagaram</span>
              <ul>
                {dados.formas.map((f) => (
                  <li key={f.nome}>
                    <p>
                      {f.nome}
                      <b>{moeda(f.valor)}</b>
                    </p>
                    <i style={{ width: `${(f.valor / maiorForma) * 100}%` }} aria-hidden="true" />
                  </li>
                ))}
              </ul>
            </div>
          )}
          {dados.maisVendidos.length > 0 && (
            <div className="resumo-caixa">
              <span>Mais vendidos</span>
              <ul>
                {dados.maisVendidos.map(([nome, quantidade]) => (
                  <li key={nome}>
                    <p>
                      {nome}
                      <b>{quantidade} un</b>
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {alertas.length > 0 && (
        <div className="resumo-atencao">
          <strong>Precisa da sua atenção</strong>
          {alertas.map((a) => (
            <Link key={a.to} to={a.to} className="resumo-alerta">
              {a.texto} →
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
