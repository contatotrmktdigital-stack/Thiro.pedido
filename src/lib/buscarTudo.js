// O banco devolve no máximo 1.000 linhas por consulta. Aqui buscamos em páginas até vir tudo,
// pra nenhum total de relatório sair menor sem aviso.
//
// `montar` precisa criar uma consulta NOVA a cada chamada, com select(..., { count: "exact" })
// e uma ordem estável (termine com .order("id")).
export async function buscarTudo(montar, tamanho = 1000) {
  const tudo = [];
  for (;;) {
    const { data, error, count } = await montar().range(tudo.length, tudo.length + tamanho - 1);
    if (error) return { data: null, error };
    tudo.push(...(data || []));
    const acabou = !data?.length || (count != null ? tudo.length >= count : data.length < tamanho);
    if (acabou) return { data: tudo, error: null };
  }
}

// Para filtros .in("coluna", ids): manda os ids em lotes (endereço curto) e pagina cada lote.
export async function buscarEmLotes(ids, montar, porLote = 100) {
  const tudo = [];
  for (let i = 0; i < ids.length; i += porLote) {
    const lote = ids.slice(i, i + porLote);
    const { data, error } = await buscarTudo(() => montar(lote));
    if (error) return { data: null, error };
    tudo.push(...data);
  }
  return { data: tudo, error: null };
}
