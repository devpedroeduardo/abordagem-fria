// Relatório do dia (docs/produto/04-briefing-ui-ux.md): um bloco por clínica, prontas primeiro.
import type { Achado, Observacao, Resultado } from './tipos.ts';

const NOMES: Record<string, string> = {
  sem_site: 'sem site próprio encontrado', site_nao_abre: 'o site não abriu', sem_viewport: 'o site não se adapta ao celular',
  sem_whatsapp: 'o site não tem botão de WhatsApp', sem_agendamento: 'o site não tem como agendar', sem_https: 'o site não usa https',
};

function linkWhats(achados: Achado[]): string | null {
  const wa = achados.find((a) => a.tipo === 'whatsapp');
  if (wa) return `https://wa.me/${wa.valor.replace(/\D/g, '')}`;
  const cel = achados.find((a) => a.tipo === 'telefone' && a.valor.includes('(celular)'));
  return cel ? `https://wa.me/55${cel.valor.replace(/\(celular\)/, '').replace(/\D/g, '')}` : null;
}

function bloco(r: Resultado): string[] {
  const l = [`### ${r.clinica.nome} · ${r.clinica.cidade}`, ''];
  if (r.status === 'conferir_manualmente') l.push(`**Conferir manualmente:** ${r.motivo}`, '');
  const ig = r.achados.filter((a) => a.tipo === 'instagram');
  for (const a of r.achados) {
    if (a.tipo === 'instagram') l.push(`- Instagram: [${a.valor}](https://www.instagram.com/${a.valor.slice(1)}/) (abra e dê uma olhada antes de enviar)`);
    else if (a.tipo === 'site' || a.tipo === 'facebook') l.push(`- ${a.tipo === 'site' ? 'Site' : 'Facebook'}: ${a.valor}`);
    else l.push(`- ${a.tipo === 'whatsapp' ? 'WhatsApp' : 'Telefone'}: ${a.valor} ([fonte](${a.fonte}))`);
  }
  if (!ig.length && r.status === 'pronta') l.push('- Instagram: não encontrado');
  for (const o of r.observacoes as Observacao[]) l.push(`- Observado: ${NOMES[o.chave] ?? o.chave}${o.medidaMs ? ` (${o.medidaMs} ms)` : ''} ([fonte](${o.fonte}))`);
  if (r.mensagem && r.observacoes.some((o) => o.chave === 'sem_site'))
    l.push(`- **Antes de enviar:** procure no Google "${r.clinica.nome} site" (10 s). A busca da máquina pode não ter mostrado o site.`);
  if (r.mensagem) {
    const wa = linkWhats(r.achados);
    l.push('', '```', r.mensagem, '```');
    if (wa) l.push('', `[Abrir conversa no WhatsApp](${wa})`);
  }
  l.push('');
  return l;
}

export function renderizar(resultados: Resultado[], data: string, hora: string, resumo: string, novoArquivo: boolean): string {
  const prontas = resultados.filter((r) => r.status === 'pronta');
  const conferir = resultados.filter((r) => r.status !== 'pronta');
  const l: string[] = [];
  if (novoArquivo) {
    l.push('---', `data: ${data}`, 'tipo: abordagens', 'tags: [negocio, prospeccao]', '---', '', `# Abordagens · ${data}`, '',
      '> Gerado pela máquina de abordagem fria (`~/abordagem-fria`). Quem envia é o Pedro: confira cada bloco, mande pelo WhatsApp ou pelo direct e troque o status no funil de [[prospeccao]] para "contatado".', '');
  }
  l.push(`## Execução das ${hora}`, '', resumo, '');
  if (prontas.length) l.push(`## Prontas para enviar (${prontas.length})`, '', ...prontas.flatMap(bloco));
  if (conferir.length) l.push(`## Conferir manualmente (${conferir.length})`, '', ...conferir.flatMap(bloco));
  return l.join('\n') + '\n';
}
