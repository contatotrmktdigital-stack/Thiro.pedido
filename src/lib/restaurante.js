import { supabase } from "./supabaseClient";

// Busca o restaurante junto com as cores do degradê. Se o banco ainda não tiver essas colunas
// (SQL 045 não rodado), busca sem elas: o app continua funcionando com o fundo padrão.
export async function buscarRestaurante(id, colunas) {
  const completa = await supabase
    .from("restaurants")
    .select(`${colunas}, cor_degrade_1, cor_degrade_2`)
    .eq("id", id)
    .single();
  if (!completa.error) return completa;
  return supabase.from("restaurants").select(colunas).eq("id", id).single();
}
