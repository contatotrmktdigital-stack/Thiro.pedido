// Comandas fechadas que entram nos relatórios de um período (em dias comerciais do restaurante).
import { supabase } from "./supabaseClient";
import { buscarTudo } from "./buscarTudo";
import { diaDaVenda, janelaDeBusca } from "./diaComercial";

// Faturamento = valor pago menos o 10% da casa (o 10% aparece à parte).
export const faturamentoDe = (c) => Number(c.valor_total || 0) - Number(c.valor_taxa_servico || 0);

// Total de uma forma de pagamento. Pagamento dividido conta cada parte, proporcional ao faturamento.
export function totalPorForma(comandas, partesPorComanda, forma) {
  const unicas = comandas.filter((c) => c.forma_pagamento === forma).reduce((soma, c) => soma + faturamentoDe(c), 0);
  const divididas = comandas
    .filter((c) => c.forma_pagamento === "dividido" && Number(c.valor_total) > 0)
    .reduce(
      (soma, c) =>
        soma +
        (partesPorComanda[c.id] || [])
          .filter((p) => p.forma === forma)
          .reduce((s, p) => s + (Number(p.valor) * faturamentoDe(c)) / Number(c.valor_total), 0),
      0
    );
  return unicas + divididas;
}

const semColuna = (error) => Boolean(error?.message?.includes("data_relatorio"));

// campos: colunas de "comandas" (precisa ter id e fechada_at). filtrar: filtro extra opcional.
export async function buscarVendas({ campos, dataInicial, dataFinal, config, filtrar = (q) => q }) {
  const base = (colunas) =>
    filtrar(
      supabase
        .from("comandas")
        .select(colunas, { count: "exact" })
        .eq("status", "fechada")
        .eq("fora_dos_relatorios", false)
    );
  const { de, ate } = janelaDeBusca(dataInicial, dataFinal);
  const porHorario = (colunas) =>
    buscarTudo(() => base(colunas).gte("fechada_at", de).lt("fechada_at", ate).order("fechada_at").order("id"));

  const comDia = `${campos}, data_relatorio`;
  let doPeriodo = await porHorario(comDia);
  let escolhidas = { data: [], error: null };
  if (semColuna(doPeriodo.error)) {
    // SQL 044 ainda não rodado: calcula tudo só pelo horário
    doPeriodo = await porHorario(campos);
  } else if (!doPeriodo.error) {
    // comandas fechadas bem depois, mas mandadas para um dia deste período
    escolhidas = await buscarTudo(() =>
      base(comDia).gte("data_relatorio", dataInicial).lte("data_relatorio", dataFinal).order("id")
    );
  }
  const error = doPeriodo.error || escolhidas.error;
  if (error) return { data: null, error };

  const porId = new Map([...doPeriodo.data, ...escolhidas.data].map((c) => [c.id, c]));
  const data = [...porId.values()]
    .map((c) => ({ ...c, dia: diaDaVenda(c, config) }))
    .filter((c) => c.dia >= dataInicial && c.dia <= dataFinal)
    .sort((a, b) => new Date(b.fechada_at) - new Date(a.fechada_at));
  return { data, error: null };
}
