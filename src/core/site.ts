// Etapa 3: análise do site sem IA (docs/produto/02-trd.md, "Análise do site").
import { extrairTelefones } from './telefone.ts';
import type { Achado, Observacao } from './tipos.ts';

export interface AnaliseSite {
  observacoes: Observacao[];
  achados: Achado[];
}

const AGENDAMENTO = /agend|marcar (sua |uma )?consulta|marque (sua |uma )?consulta|doctoralia|boaconsulta|feegow|agendamento/i;

export async function analisarSite(url: string, fetchImpl: typeof fetch = fetch): Promise<AnaliseSite> {
  const inicio = performance.now();
  let resp: Response;
  try {
    resp = await fetchImpl(url, { headers: { 'User-Agent': 'Mozilla/5.0 (abordagem-fria)' }, redirect: 'follow', signal: AbortSignal.timeout(10_000) });
  } catch {
    return { observacoes: [{ chave: 'site_nao_abre', fonte: url }], achados: [] };
  }
  const ms = Math.round(performance.now() - inicio);
  if (!resp.ok) return { observacoes: [{ chave: 'site_nao_abre', fonte: url, medidaMs: ms }], achados: [] };

  const html = await resp.text();
  const final = resp.url || url;
  const observacoes: Observacao[] = [];
  const achados: Achado[] = [];

  if (!/<meta[^>]+name=["']viewport["']/i.test(html)) observacoes.push({ chave: 'sem_viewport', fonte: final });

  const wa = html.match(/https?:\/\/(?:wa\.me|api\.whatsapp\.com\/send)[^"'\s<>]*/i);
  if (wa) {
    const numero = wa[0].match(/(?:wa\.me\/|phone=)(\d{10,13})/)?.[1];
    achados.push({ tipo: 'whatsapp', valor: numero ? `+${numero}` : wa[0], fonte: final });
  } else {
    observacoes.push({ chave: 'sem_whatsapp', fonte: final });
  }

  const texto = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
  if (!AGENDAMENTO.test(html)) observacoes.push({ chave: 'sem_agendamento', fonte: final });
  if (!final.startsWith('https://')) observacoes.push({ chave: 'sem_https', fonte: final });

  for (const t of extrairTelefones(texto)) {
    achados.push({ tipo: 'telefone', valor: `${t.formatado} (${t.celular ? 'celular' : t.antigo ? 'celular sem o 9, conferir' : 'fixo, pode não ter WhatsApp'})`, fonte: final });
  }
  return { observacoes, achados };
}
