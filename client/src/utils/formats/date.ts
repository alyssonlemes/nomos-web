/**
 * Funções de formatação de datas
 */

/**
 * Lê uma data da API. "2026-12-18" (só o dia) vira meia-noite local: o new Date
 * puro a trataria como meia-noite UTC, que no Brasil ainda é o dia anterior.
 */
export function lerData(valor: string | Date): Date {
  if (valor instanceof Date) return valor;
  const soODia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor.trim());
  if (soODia) return new Date(Number(soODia[1]), Number(soODia[2]) - 1, Number(soODia[3]));
  return new Date(valor);
}

/**
 * Formata uma data para exibição (DD/MM/YYYY)
 */
export function formatDate(date: string | Date): string {
  if (!date) return '';
  const dateObj = lerData(date);
  if (isNaN(dateObj.getTime())) return '';
  
  const day = String(dateObj.getDate()).padStart(2, '0');
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const year = dateObj.getFullYear();
  
  return `${day}/${month}/${year}`;
}

/**
 * Formata uma data e hora para exibição (DD/MM/YYYY HH:mm)
 */
export function formatDateTime(dateTime: string | Date): string {
  if (!dateTime) return '';
  const dateObj = lerData(dateTime);
  if (isNaN(dateObj.getTime())) return '';
  
  const day = String(dateObj.getDate()).padStart(2, '0');
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const year = dateObj.getFullYear();
  const hours = String(dateObj.getHours()).padStart(2, '0');
  const minutes = String(dateObj.getMinutes()).padStart(2, '0');
  
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

/**
 * Data e hora de um andamento. O acompanhamento grava só o dia, à meia-noite UTC:
 * nesse caso mostra só a data, sem passar para o fuso local, que voltaria um dia.
 */
export function formatarMomentoAndamento(valor: string | null | undefined): string {
  if (!valor) return '—';
  const data = new Date(valor);
  if (isNaN(data.getTime())) return '—';
  const soODia =
    data.getUTCHours() === 0 &&
    data.getUTCMinutes() === 0 &&
    data.getUTCSeconds() === 0 &&
    data.getUTCMilliseconds() === 0;
  if (soODia) return data.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  return data.toLocaleString('pt-BR');
}

/** Código interno dos andamentos do acompanhamento: não é código TPU. */
export function ehCodigoDoAcompanhamento(codigo: string | null | undefined): boolean {
  return Boolean(codigo?.startsWith('juri-'));
}
