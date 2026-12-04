// Atalhos de período ("Hoje", "Últimos 7 dias"...). "Hoje" é o dia comercial do restaurante:
// à 1h da manhã de um lugar que fecha às 2h, hoje ainda é o dia anterior.
import { diaComercial, somarDias } from "./diaComercial";

export function hojeString(config) {
  return diaComercial(new Date(), config);
}

export function diasAtras(n, config) {
  return somarDias(hojeString(config), -n);
}

export function inicioDoMes(config) {
  return `${hojeString(config).slice(0, 8)}01`;
}
