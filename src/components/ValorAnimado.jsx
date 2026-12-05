import { useEffect, useRef, useState } from "react";

const DURACAO = 450;

function formatMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Valor em reais que "conta" até o novo total quando ele muda. Ao abrir a tela já mostra o valor certo.
export default function ValorAnimado({ valor }) {
  const alvo = Number(valor) || 0;
  const [mostrado, setMostrado] = useState(alvo);
  const atual = useRef(alvo);

  useEffect(() => {
    const de = atual.current;
    if (de === alvo) return undefined;
    const semMovimento = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const duracao = semMovimento ? 0 : DURACAO;
    const inicio = performance.now();
    let quadro = 0;
    const mostrar = (v) => {
      atual.current = v;
      setMostrado(v);
    };
    const passo = (agora) => {
      const p = duracao ? Math.min(1, Math.max(0, (agora - inicio) / duracao)) : 1;
      mostrar(p < 1 ? de + (alvo - de) * (1 - (1 - p) ** 3) : alvo);
      if (p < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    // Aba em segundo plano pausa a animação: garante que o valor final apareça.
    const garantia = setTimeout(() => {
      cancelAnimationFrame(quadro);
      mostrar(alvo);
    }, duracao + 120);
    return () => {
      cancelAnimationFrame(quadro);
      clearTimeout(garantia);
    };
  }, [alvo]);

  return <span className="valor">{formatMoeda(mostrado)}</span>;
}
