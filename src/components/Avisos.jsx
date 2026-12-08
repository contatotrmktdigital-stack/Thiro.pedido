import { useEffect, useState } from "react";
import { EVENTO_AVISO } from "../lib/avisos";
import Icone from "./Icone";

const TEMPO = 3500;

// Mostra um aviso por vez no alto da tela; some sozinho ou com um toque.
export default function Avisos() {
  const [aviso, setAviso] = useState(null);

  useEffect(() => {
    let relogio;
    const mostrar = (evento) => {
      clearTimeout(relogio);
      setAviso({ texto: evento.detail, id: Date.now() });
      relogio = setTimeout(() => setAviso(null), TEMPO);
    };
    window.addEventListener(EVENTO_AVISO, mostrar);
    return () => {
      clearTimeout(relogio);
      window.removeEventListener(EVENTO_AVISO, mostrar);
    };
  }, []);

  return (
    <div className="aviso-area" role="status" aria-live="polite">
      {aviso && (
        <button key={aviso.id} type="button" className="aviso" onClick={() => setAviso(null)}>
          <Icone nome="confere" tamanho={18} />
          {aviso.texto}
        </button>
      )}
    </div>
  );
}
