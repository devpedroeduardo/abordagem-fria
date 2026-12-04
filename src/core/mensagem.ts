// Etapa 3: mensagem. A IA escreve só o gancho ("reparei que ..." ou "não encontrei ..."); o resto é o texto aprovado
// pelo Pedro (negocio/prospeccao.md, mensagem-base 2, ajustada em 2026-11-18). Barreira contra invenção.
import type { Achado, ChaveObservacao, Observacao } from './tipos.ts';

export const MENSAGEM_BASE = [
  'Olá! Aqui é o Pedro Eduardo, desenvolvedor de Sobral, atendo toda a região.',
  '',
  'Vi {a} {clinica} no Google e {gancho}.',
  '',
  'Eu faço sites para clínicas e consultórios: serviços, equipe, localização e um botão que leva direto para o WhatsApp de agendamento, com o Google Meu Negócio ajustado junto.',
  '',
  'Posso te mostrar em 10 minutos como ficaria o site {da} {clinica}, sem compromisso? Com quem eu falo sobre isso aí?',
].join('\n');

export const LIMITE_GANCHO = 120;
export const LIMITE_MENSAGEM = 900;

export interface PedidoGancho {
  id: string;
  clinica: string;
  observacoes: ChaveObservacao[];
  temInstagram: boolean;
  temFacebook: boolean;
}

export interface Gancho {
  id: string;
  gancho: string;
  usadas: ChaveObservacao[];
  artigo?: string; // 'o' ou 'a', conforme o nome (o Centro, a Clínica)
}

export interface Escritor {
  escreverGanchos(pedidos: PedidoGancho[]): Promise<Gancho[]>;
}

// Cada assunto só pode aparecer no gancho se a observação correspondente existe.
const REGRAS: { padrao: RegExp; exige: (p: PedidoGancho) => boolean; assunto: string }[] = [
  { padrao: /n[aã]o (tem|t[eê]m|possui|possuem).{0,15}site|sem (um )?site|ainda n[aã]o.{0,20}site|n[aã]o encontrei (um |o )?site/i, exige: (p) => p.observacoes.includes('sem_site'), assunto: 'falta de site' },
  { padrao: /n[aã]o abre|fora do ar|n[aã]o carrega|n[aã]o est[aá] abrindo/i, exige: (p) => p.observacoes.includes('site_nao_abre'), assunto: 'site fora do ar' },
  { padrao: /celular|mobile|telas? pequena/i, exige: (p) => p.observacoes.includes('sem_viewport'), assunto: 'celular' },
  { padrao: /whats/i, exige: (p) => p.observacoes.includes('sem_whatsapp') || p.observacoes.includes('sem_site'), assunto: 'WhatsApp' },
  { padrao: /agend|marcar consulta/i, exige: (p) => p.observacoes.includes('sem_agendamento') || p.observacoes.includes('sem_site'), assunto: 'agendamento' },
  { padrao: /https|seguran|cadeado/i, exige: (p) => p.observacoes.includes('sem_https'), assunto: 'segurança' },
  { padrao: /instagram/i, exige: (p) => p.temInstagram, assunto: 'Instagram' },
  { padrao: /facebook/i, exige: (p) => p.temFacebook, assunto: 'Facebook' },
];

/** Devolve o motivo da recusa, ou '' se o gancho está limpo. */
export function conferirGancho(g: Gancho, p: PedidoGancho): string {
  const t = g.gancho.trim();
  if (!t) return 'gancho vazio';
  if (t.length > LIMITE_GANCHO) return `gancho com ${t.length} caracteres (máx. ${LIMITE_GANCHO})`;
  if (/—/.test(t)) return 'usou travessão';
  if (/\d/.test(t)) return 'gancho com número (nenhum número foi medido para isso)';
  if (!g.usadas.length) return 'não disse quais observações usou';
  const fora = g.usadas.filter((u) => !p.observacoes.includes(u));
  if (fora.length) return `citou observação que não existe: ${fora.join(', ')}`;
  for (const r of REGRAS) if (r.padrao.test(t) && !r.exige(p)) return `falou de ${r.assunto} sem observação que sustente`;
  // "Sem site" vem de busca, que pode falhar: a frase tem de dizer "não encontrei", nunca "não têm".
  if (g.usadas.includes('sem_site') && !/n[aã]o encontrei/i.test(t)) return 'falta de site afirmada como certeza (use "não encontrei")';
  return '';
}

export function montarMensagem(clinica: string, gancho: string, artigo: string = 'a'): string {
  const g = gancho.trim().replace(/[.!]+$/, '');
  const o = artigo === 'o';
  return MENSAGEM_BASE.replaceAll('{clinica}', clinica)
    .replace('{a}', o ? 'o' : 'a')
    .replace('{da}', o ? 'do' : 'da')
    .replace('{gancho}', comAbertura(g.charAt(0).toLowerCase() + g.slice(1)));
}

// "reparei que não encontrei" soa estranho (2026-12-04): o gancho que já começa com "não encontrei" entra direto.
function comAbertura(g: string): string {
  return /^n[aã]o encontrei\b/i.test(g) ? g : `reparei que ${g}`;
}

export function pedidoDe(id: string, clinica: string, observacoes: Observacao[], achados: Achado[]): PedidoGancho {
  return {
    id,
    clinica,
    observacoes: [...new Set(observacoes.map((o) => o.chave))],
    temInstagram: achados.some((a) => a.tipo === 'instagram'),
    temFacebook: achados.some((a) => a.tipo === 'facebook'),
  };
}

export type Saida = { id: string; mensagem: string; gancho: string; usadas: ChaveObservacao[] } | { id: string; recusa: string };

/** Pede os ganchos em lote e monta as mensagens. Clínica sem observação não ganha mensagem (não há gancho honesto). */
export async function escreverMensagens(pedidos: PedidoGancho[], escritor: Escritor): Promise<Saida[]> {
  const comGancho = pedidos.filter((p) => p.observacoes.length > 0);
  const semGancho: Saida[] = pedidos
    .filter((p) => p.observacoes.length === 0)
    .map((p) => ({ id: p.id, recusa: 'nenhum problema observado no site: sem gancho honesto para a mensagem' }));
  if (!comGancho.length) return semGancho;
  const ganchos = new Map((await escritor.escreverGanchos(comGancho)).map((g) => [String(g.id), g]));
  const saidas: Saida[] = comGancho.map((p) => {
    const g = ganchos.get(p.id);
    if (!g) return { id: p.id, recusa: 'o Claude não devolveu gancho para esta clínica' };
    const motivo = conferirGancho({ ...g, usadas: g.usadas ?? [] }, p);
    if (motivo) return { id: p.id, recusa: `barreira: ${motivo}` };
    const mensagem = montarMensagem(p.clinica, g.gancho, g.artigo === 'o' ? 'o' : 'a');
    if (mensagem.length > LIMITE_MENSAGEM) return { id: p.id, recusa: `mensagem com ${mensagem.length} caracteres` };
    return { id: p.id, mensagem, gancho: g.gancho, usadas: g.usadas };
  });
  return [...saidas, ...semGancho];
}
