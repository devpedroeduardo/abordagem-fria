// Funil em negocio/prospeccao.md: acrescenta "a contatar" sem duplicar (chave: nome + cidade, sem acento).
import { semAcento } from './normalizar.ts';
import type { Clinica } from './tipos.ts';

const CABECALHO = '| Lead | Tipo | Origem | Status | Último contato | Próximo passo |';

export const chaveLead = (c: Clinica) => semAcento(`${c.nome} (${c.cidade})`).replace(/\s+/g, ' ').trim();

function leadsDaTabela(texto: string): Map<string, string> {
  const leads = new Map<string, string>(); // chave -> status
  const ini = texto.indexOf(CABECALHO);
  if (ini === -1) return leads;
  for (const linha of texto.slice(ini).split('\n').slice(2)) {
    if (!linha.startsWith('|')) break;
    const cols = linha.split('|').map((c) => c.trim());
    leads.set(semAcento(cols[1].replace(/\[\[|\]\]/g, '')).replace(/\s+/g, ' '), cols[4] ?? '');
  }
  return leads;
}

/** Tira clínicas repetidas da lista (mesma chave nome + cidade). Devolve a lista limpa e quantas saíram. */
export function semRepetidas(lista: Clinica[]): { lista: Clinica[]; repetidas: number } {
  const vistas = new Set<string>();
  const limpa = lista.filter((c) => {
    const k = chaveLead(c);
    if (vistas.has(k)) return false;
    vistas.add(k);
    return true;
  });
  return { lista: limpa, repetidas: lista.length - limpa.length };
}

/** Clínicas marcadas como "não contatar" no funil: a máquina pula. */
export function naoContatar(texto: string): Set<string> {
  return new Set([...leadsDaTabela(texto)].filter(([, st]) => /n[aã]o contatar/i.test(st)).map(([k]) => k));
}

/** Devolve o texto com as linhas novas no fim da tabela do funil e quantas entraram. */
export function acrescentarAoFunil(texto: string, clinicas: Clinica[], data: string): { texto: string; novas: number } {
  const ini = texto.indexOf(CABECALHO);
  if (ini === -1) throw new Error('tabela do funil não encontrada em prospeccao.md');
  const existentes = leadsDaTabela(texto);
  const linhas: string[] = [];
  for (const c of clinicas) {
    const k = chaveLead(c);
    if (existentes.has(k)) continue;
    existentes.set(k, 'a contatar');
    linhas.push(`| ${c.nome} (${c.cidade}) | clínica | abordagem fria ${data} | a contatar | | Enviar a mensagem do relatório [[${data}-abordagens]] |`);
  }
  if (!linhas.length) return { texto, novas: 0 };
  // fim da tabela: primeira linha depois do cabeçalho que não começa com '|'
  const partes = texto.slice(ini).split('\n');
  let fim = 2;
  while (fim < partes.length && partes[fim].startsWith('|')) fim++;
  partes.splice(fim, 0, ...linhas);
  return { texto: texto.slice(0, ini) + partes.join('\n'), novas: linhas.length };
}
