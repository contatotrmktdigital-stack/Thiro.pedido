import { ALP, corEscolhida } from "./theme";

// Cores do degradê das telas da equipe e do topo da tela do cliente (cada restaurante pode escolher as suas).
export const corValida = (valor) => (/^#[0-9a-f]{6}$/i.test(valor || "") ? valor : null);

// Luz de baixo quando o restaurante não escolheu: azul da ALP; quem já tem cor própria continua no verde-água.
export const degrade2Padrao = (corPrimaria) => (corEscolhida(corPrimaria) ? "#12d6c4" : ALP.azul);

// Restaurante sem nenhuma cor nem imagem próprias usa o visual da ALP (fundo azul-marinho).
export const usaVisualAlp = (r) =>
  !corEscolhida(r?.cor_primaria) && !corValida(r?.cor_degrade_1) && !corValida(r?.cor_degrade_2) && !r?.background_url;

// Temas prontos: um toque escolhe a cor principal e as duas luzes do fundo.
// principal vazio = cor padrão do sistema; cor1/cor2 vazios = automático.
export const TEMAS = [
  { nome: "ALP (padrão)", principal: "", cor1: "", cor2: "" },
  { nome: "Azul", principal: "#2563eb", cor1: "#2f7bff", cor2: "#12d6c4" },
  { nome: "Verde", principal: "#16a34a", cor1: "#1fbf6b", cor2: "#b6e33a" },
  { nome: "Vermelho", principal: "#dc2626", cor1: "#e5453f", cor2: "#ffb020" },
  { nome: "Roxo", principal: "#7c3aed", cor1: "#7c5cff", cor2: "#ff4d9d" },
  { nome: "Rosa", principal: "#db2777", cor1: "#ff4d9d", cor2: "#ffb86b" },
  { nome: "Dourado", principal: "#c99a12", cor1: "#e0b13a", cor2: "#8a5a14" },
  { nome: "Turquesa", principal: "#0d9488", cor1: "#14b8a6", cor2: "#38bdf8" },
  { nome: "Vinho", principal: "#9f1239", cor1: "#be123c", cor2: "#7c3aed" },
  { nome: "Grafite", principal: "#64748b", cor1: "#94a3b8", cor2: "#475569" },
];
