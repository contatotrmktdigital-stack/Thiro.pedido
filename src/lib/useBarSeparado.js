import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

// O restaurante usa uma tela separada para o Bar? Confere de novo de tempos em tempos porque o
// aparelho da cozinha ou do bar pode ficar o dia inteiro aberto.
export function useBarSeparado(restaurant) {
  const id = restaurant?.id;
  const doLogin = Boolean(restaurant?.bar_separado);
  const [conferido, setConferido] = useState(null);

  useEffect(() => {
    if (!id) return undefined;
    let vivo = true;
    const conferir = async () => {
      const { data, error } = await supabase.from("restaurants").select("bar_separado").eq("id", id).single();
      if (vivo && !error && data) setConferido({ doLogin, valor: Boolean(data.bar_separado) });
    };
    const repetir = setInterval(conferir, 60000);
    return () => {
      vivo = false;
      clearInterval(repetir);
    };
  }, [id, doLogin]);

  // Se o cadastro do login mudou depois da última conferência (acabou de ligar/desligar), vale ele.
  return conferido && conferido.doLogin === doLogin ? conferido.valor : doLogin;
}
