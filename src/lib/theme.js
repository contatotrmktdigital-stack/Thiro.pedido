function hexToHsl(hex) {
  const clean = (hex || "").replace("#", "").trim();
  let r, g, b;
  if (clean.length === 3) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  } else if (clean.length === 6) {
    r = parseInt(clean.substring(0, 2), 16);
    g = parseInt(clean.substring(2, 4), 16);
    b = parseInt(clean.substring(4, 6), 16);
  } else {
    return null;
  }
  if ([r, g, b].some((v) => Number.isNaN(v))) return null;

  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
    }
    h /= 6;
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToHex(h, s, l) {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n) => lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x) =>
    Math.round(255 * x)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

// Recebe a cor escolhida pelo restaurante e devolve as variações usadas pelo
// app (cabeçalho, botões, destaques, fundo claro), sempre com contraste
// seguro para o texto branco por cima — independente da cor escolhida.
export function buildRestaurantThemeVars(hex) {
  const hsl = hexToHsl(hex);
  if (!hsl) return null;
  const { h } = hsl;
  const s = Math.max(hsl.s, 35);

  return {
    "--color-blue-900": hslToHex(h, s, 22),
    "--color-blue-700": hslToHex(h, s, 38),
    "--color-blue-600": hslToHex(h, s, 48),
    "--color-blue-100": hslToHex(h, Math.min(s, 55), 92),
  };
}

// Texto que fica por cima da cor de destaque: escuro quando a cor é clara (amarelo, verde-limão...).
export function textoSobre(hex) {
  const n = parseInt(hex.slice(1), 16);
  const canal = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const brilho = 0.2126 * canal(n >> 16) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
  return brilho > 0.3 ? "#10141a" : "#ffffff";
}

// Cores das telas da equipe (fundo escuro), na cor do restaurante, com tons que dão leitura.
// --papel-cor é o tom fechado usado na notinha, que continua branca como papel.
export function buildStaffThemeVars(hex) {
  const hsl = hexToHsl(corEscolhida(hex) || DEFAULT_COR_PRIMARIA);
  const { h } = hsl;
  const s = Math.max(hsl.s, 35);
  const acento = hslToHex(h, s, 46);
  return {
    "--color-blue-900": "#e9edf2",
    "--color-blue-700": acento,
    "--color-blue-600": hslToHex(h, s, 58),
    "--color-blue-100": hslToHex(h, Math.min(s, 45), 18),
    "--acento-claro": hslToHex(h, s, 74),
    "--papel-cor": hslToHex(h, s, 22),
    "--sobre-acento": textoSobre(acento),
  };
}

// Cores da marca ALP (tiradas da logo).
export const ALP = { laranja: "#f47824", marinho: "#0a2842", azul: "#1f6fb5" };
export const DEFAULT_COR_PRIMARIA = ALP.laranja;

// Cor que o restaurante escolheu de verdade. O azul antigo do sistema era gravado sozinho quando a
// pessoa salvava a identidade visual sem mexer na cor, então ele conta como "não escolheu".
const PADRAO_ANTIGO = "#1d4ed8";
export function corEscolhida(hex) {
  const cor = (hex || "").trim().toLowerCase();
  return cor && cor !== PADRAO_ANTIGO && cor !== DEFAULT_COR_PRIMARIA ? cor : null;
}
