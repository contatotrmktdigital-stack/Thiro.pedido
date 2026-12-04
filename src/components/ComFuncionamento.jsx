import { useFuncionamento } from "../lib/funcionamento";

// Só mostra a tela depois de saber o horário do restaurante: sem isso "Hoje" poderia estar errado.
export default function ComFuncionamento({ children }) {
  const { dados, erro, recarregar } = useFuncionamento();
  if (dados) return children(dados);
  if (erro) {
    return (
      <div className="error-box">
        Não foi possível carregar o horário de funcionamento: {erro}{" "}
        <button type="button" className="fid-link" onClick={recarregar}>
          Tentar de novo
        </button>
      </div>
    );
  }
  return <p>Carregando...</p>;
}
