import { supabase } from "./supabaseClient";

// Colunas criadas por SQLs mais novos. Se o banco ainda não tiver alguma (SQL não rodado), tenta
// com menos: o app continua funcionando, só sem aquela novidade.
const EXTRAS = [", cor_degrade_1, cor_degrade_2, bar_separado", ", cor_degrade_1, cor_degrade_2", ""];

export async function buscarRestaurante(id, colunas) {
  let resposta;
  for (const extra of EXTRAS) {
    resposta = await supabase.from("restaurants").select(colunas + extra).eq("id", id).single();
    if (!resposta.error) break;
  }
  return resposta;
}
