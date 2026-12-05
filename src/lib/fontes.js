const FONTES =
  "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Space+Grotesk:wght@400;500;600;700&display=swap";

// Baixa as fontes do sistema uma vez só; se faltar internet, usa a fonte do aparelho.
export function carregarFontes() {
  if (document.getElementById("fontes-thiro")) return;
  const link = document.createElement("link");
  link.id = "fontes-thiro";
  link.rel = "stylesheet";
  link.href = FONTES;
  document.head.appendChild(link);
}
