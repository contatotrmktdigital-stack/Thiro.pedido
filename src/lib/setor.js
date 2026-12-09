// Setor que prepara o produto: separa relatórios, histórico e, se o restaurante ligar, a tela do Bar.
export const LABEL_SETOR = { cozinha: "Cozinha", bar: "Bar" };

// Com o Bar separado, cada tela vê só o que é seu; sem separar, a Cozinha vê tudo.
// Item sem setor (valor avulso) é da Cozinha.
export function itensDaTela(itens, tela, barSeparado) {
  if (!barSeparado) return itens;
  return itens.filter((i) => (i.setor === "bar") === (tela === "bar"));
}

// Sugestão a partir do nome da categoria: Bebidas, Drinks e Doses vão para o Bar; o resto, Cozinha.
export function sugerirSetor(nomeCategoria) {
  return /(bebida|drink|dose)/i.test(nomeCategoria || "") ? "bar" : "cozinha";
}

// Soma dos itens (não cancelados) por setor. "outros" = itens sem produto (valor avulso).
export function totaisPorSetor(itens) {
  const totais = {
    cozinha: { quantidade: 0, valor: 0 },
    bar: { quantidade: 0, valor: 0 },
    outros: { quantidade: 0, valor: 0 },
  };
  for (const i of itens) {
    if (i.status === "cancelado") continue;
    const chave = i.setor === "bar" || i.setor === "cozinha" ? i.setor : "outros";
    // partes de uma divisão igual valem dinheiro, mas não são unidades a mais
    if (!i.divisao_de) totais[chave].quantidade += Number(i.quantidade) || 0;
    totais[chave].valor += Number(i.preco_unitario) * (Number(i.quantidade) || 0);
  }
  return totais;
}
