// Cores do degradê das telas da equipe e do topo da tela do cliente (cada restaurante pode escolher as suas).
export const DEGRADE_2_PADRAO = "#12d6c4";

export const corValida = (valor) => (/^#[0-9a-f]{6}$/i.test(valor || "") ? valor : null);

// "" = automático: a luz de cima segue a cor principal e a de baixo é o verde-água.
export const COMBINACOES = [
  { nome: "Padrão", cor1: "", cor2: "" },
  { nome: "Oceano", cor1: "#2f7bff", cor2: "#12d6c4" },
  { nome: "Roxo", cor1: "#7c5cff", cor2: "#ff4d9d" },
  { nome: "Pôr do sol", cor1: "#ff7a30", cor2: "#ff3d71" },
  { nome: "Floresta", cor1: "#1fbf6b", cor2: "#b6e33a" },
  { nome: "Brasa", cor1: "#e5453f", cor2: "#ffb020" },
];
