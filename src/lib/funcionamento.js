// Configuração de horário de funcionamento do restaurante (tabela funcionamento_config).
import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { useAuth } from "../context/AuthContext";
import { configPadrao, diaComercial } from "./diaComercial";

const cache = new Map();

const semTabela = (error) =>
  error?.code === "42P01" || error?.code === "PGRST205" || Boolean(error?.message?.includes("funcionamento_config"));

// disponivel = o SQL 044 já foi rodado; salvo = o restaurante já configurou.
export async function carregarFuncionamento(restaurantId) {
  const { data, error } = await supabase
    .from("funcionamento_config")
    .select("fuso, dias, folga_min")
    .eq("restaurant_id", restaurantId)
    .maybeSingle();
  if (error && !semTabela(error)) return { error };
  const resultado = {
    config: { ...configPadrao(), ...(error ? {} : data || {}) },
    salvo: Boolean(!error && data),
    disponivel: !error,
  };
  cache.set(restaurantId, resultado);
  return resultado;
}

export function useFuncionamento() {
  const { restaurant } = useAuth();
  const restaurantId = restaurant?.id;
  const [dados, setDados] = useState(() => cache.get(restaurantId) || null);
  const [erro, setErro] = useState("");

  const recarregar = useCallback(async () => {
    if (!restaurantId) return;
    const novo = await carregarFuncionamento(restaurantId);
    if (novo.error) {
      setErro(novo.error.message);
      return;
    }
    setErro("");
    // mesma configuração: mantém o objeto, pra não recarregar a tela à toa
    setDados((atual) => (JSON.stringify(atual) === JSON.stringify(novo) ? atual : novo));
  }, [restaurantId]);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  return { dados, erro, recarregar };
}

// A comanda foi aberta num dia comercial e está sendo fechada em outro? Então precisa perguntar.
// Devolve { abertura, hoje } ou null. Lança erro se não der pra consultar.
export async function diasParaEscolher(restaurantId, abertaEm) {
  const r = await carregarFuncionamento(restaurantId);
  if (r.error) throw new Error(r.error.message);
  if (!r.disponivel || !abertaEm) return null;
  const abertura = diaComercial(abertaEm, r.config);
  const hoje = diaComercial(new Date(), r.config);
  return abertura < hoje ? { abertura, hoje } : null;
}

// Guarda o dia escolhido. É feito com a comanda ainda aberta, antes de fechar.
export async function gravarDiaDoRelatorio(comandaId, dia) {
  const { data, error } = await supabase
    .from("comandas")
    .update({ data_relatorio: dia })
    .eq("id", comandaId)
    .eq("status", "aberta")
    .select("id");
  if (error) return error.message;
  return data?.length ? "" : "Não foi possível salvar o dia do relatório. Atualize a página e tente de novo.";
}
