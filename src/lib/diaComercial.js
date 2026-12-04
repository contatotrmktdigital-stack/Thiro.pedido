// Em qual DIA uma venda entra nos relatórios.
//
// Regra: o dia é contado no FUSO do restaurante (nunca em UTC). Se o expediente de ontem ainda
// vale (ex.: abre 18:00, fecha 02:00), o que acontece depois da meia-noite, até o horário de
// fechar mais a folga, conta para ontem. Sem horário configurado, o dia vira à meia-noite.

export const DIAS_SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

export const FUSOS = [
  { id: "America/Sao_Paulo", nome: "Horário de Brasília (Sul, Sudeste, Nordeste, GO, DF, PA, AP, TO)" },
  { id: "America/Cuiaba", nome: "Mato Grosso (Cuiabá)" },
  { id: "America/Campo_Grande", nome: "Mato Grosso do Sul (Campo Grande)" },
  { id: "America/Manaus", nome: "Amazonas, Rondônia e Roraima (Manaus)" },
  { id: "America/Rio_Branco", nome: "Acre (Rio Branco)" },
  { id: "America/Noronha", nome: "Fernando de Noronha" },
];

export const FOLGA_PADRAO = 120;

export function fusoDoAparelho() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo";
}

export function configPadrao() {
  return { fuso: fusoDoAparelho(), dias: [], folga_min: FOLGA_PADRAO };
}

const formatadores = new Map();

function formatador(fuso) {
  let f = formatadores.get(fuso);
  if (!f) {
    const opcoes = {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    };
    try {
      f = new Intl.DateTimeFormat("en-CA", { ...opcoes, timeZone: fuso });
    } catch {
      f = new Intl.DateTimeFormat("en-CA", opcoes); // fuso desconhecido: usa o do aparelho
    }
    formatadores.set(fuso, f);
  }
  return f;
}

// Data ("AAAA-MM-DD") e minutos desde a meia-noite de um instante, no fuso informado.
export function partesNoFuso(instante, fuso) {
  const p = {};
  for (const { type, value } of formatador(fuso).formatToParts(new Date(instante))) p[type] = value;
  return { dia: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}

export function somarDias(dia, quantos) {
  const [a, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + quantos)).toISOString().slice(0, 10); // conta pura de calendário
}

export function diaDaSemana(dia) {
  return new Date(`${dia}T00:00:00Z`).getUTCDay();
}

export function minutosDe(hora) {
  const [h, m] = String(hora || "").split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
}

export function horaDe(minutos) {
  const m = ((minutos % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

function horarioDe(config, diaSemana) {
  const h = config?.dias?.[diaSemana];
  if (!h || !h.aberto) return null;
  const abre = minutosDe(h.abre);
  const fecha = minutosDe(h.fecha);
  return abre === null || fecha === null ? null : { abre, fecha };
}

// Até que horas do dia SEGUINTE (em minutos desde a meia-noite) as vendas ainda contam para o
// dia da semana informado. 0 ou menos = o dia vira à meia-noite.
export function corteDoDiaSeguinte(config, diaSemana) {
  const ontem = horarioDe(config, diaSemana);
  if (!ontem) return 0;
  const folga = Number(config.folga_min ?? FOLGA_PADRAO);
  // fecha <= abre significa que o expediente atravessa a meia-noite
  let fim = (ontem.fecha <= ontem.abre ? ontem.fecha : ontem.fecha - 1440) + folga;
  const hoje = horarioDe(config, (diaSemana + 1) % 7);
  if (hoje) fim = Math.min(fim, hoje.abre); // nunca invade o expediente seguinte
  return Math.max(fim, 0);
}

export function diaComercial(instante, config) {
  const { dia, min } = partesNoFuso(instante, config?.fuso || fusoDoAparelho());
  const ontem = somarDias(dia, -1);
  return min < corteDoDiaSeguinte(config, diaDaSemana(ontem)) ? ontem : dia;
}

// Dia em que a comanda fechada entra no relatório (escolha manual vale mais que o cálculo).
export function diaDaVenda(comanda, config) {
  return comanda.data_relatorio || diaComercial(comanda.fechada_at, config);
}

// Janela folgada (em UTC) pra buscar no banco; o filtro exato é feito depois, dia a dia.
export function janelaDeBusca(dataInicial, dataFinal) {
  return { de: `${somarDias(dataInicial, -1)}T00:00:00Z`, ate: `${somarDias(dataFinal, 3)}T00:00:00Z` };
}

export function listaDeDias(inicio, fim) {
  const dias = [];
  for (let d = inicio; d <= fim && dias.length < 1100; d = somarDias(d, 1)) dias.push(d);
  return dias;
}

export const diaMes = (dia) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

export function dataHoraNoFuso(instante, fuso) {
  const opcoes = { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" };
  try {
    return new Date(instante).toLocaleString("pt-BR", { ...opcoes, timeZone: fuso });
  } catch {
    return new Date(instante).toLocaleString("pt-BR", opcoes);
  }
}
