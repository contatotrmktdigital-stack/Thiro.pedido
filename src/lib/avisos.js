// Aviso rápido de "deu certo" nas telas da equipe. Quem mostra é o <Avisos /> do AppLayout.
export const EVENTO_AVISO = "thiro-aviso";

export function avisar(texto) {
  window.dispatchEvent(new CustomEvent(EVENTO_AVISO, { detail: texto }));
}
