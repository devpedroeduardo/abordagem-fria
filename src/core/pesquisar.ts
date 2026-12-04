// Etapa 2 completa para uma clínica: busca, identificação, @ extra e telefones dos catálogos.
import { ErroBusca, type Buscador } from './buscador.ts';
import { dominioTemNome, identificar } from './identificar.ts';
import { classificar } from './catalogos.ts';
import { cobertura } from './normalizar.ts';
import { extrairTelefones } from './telefone.ts';
import type { Achado, Clinica } from './tipos.ts';

export interface Pesquisa {
  clinica: Clinica;
  achados: Achado[];
  confirmada: boolean;
  motivo?: string;
}

async function textoDaPagina(url: string, fetchImpl: typeof fetch): Promise<string> {
  try {
    const r = await fetchImpl(url, { headers: { 'User-Agent': 'Mozilla/5.0 (abordagem-fria)' }, signal: AbortSignal.timeout(10_000) });
    if (!r.ok) return '';
    return (await r.text()).replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ');
  } catch {
    return '';
  }
}

export async function pesquisar(clinica: Clinica, buscador: Buscador, fetchImpl: typeof fetch = fetch): Promise<Pesquisa> {
  let resultados;
  try {
    resultados = await buscador.buscar(`${clinica.nome} ${clinica.cidade}`);
  } catch (e) {
    const motivo = e instanceof ErroBusca ? e.message : 'falha na busca';
    return { clinica, achados: [], confirmada: false, motivo };
  }
  const id = identificar(clinica, resultados);

  // Busca extra só quando faltar o Instagram (orçamento do TRD: no máximo 2 buscas por clínica).
  if (id.confirmada && !id.achados.some((a) => a.tipo === 'instagram')) {
    try {
      const extra = identificar(clinica, await buscador.buscar(`${clinica.nome} ${clinica.cidade} instagram`));
      for (const a of extra.achados) if (a.tipo === 'instagram') id.achados.push(a);
    } catch {
      // sem @: segue sem ele
    }
  }

  // "Sem site" é afirmação de ausência: só vale depois de uma 2ª busca que também não ache
  // um domínio com o nome da clínica (2026-11-18: a 1ª busca não mostrou o site de uma clínica que tinha site).
  if (id.confirmada && !id.achados.some((a) => a.tipo === 'site')) {
    try {
      const extra = await buscador.buscar(`${clinica.nome} ${clinica.cidade} site oficial`, 20);
      const site = extra.find((r) => classificar(r.url) === 'site' && dominioTemNome(clinica.nome, r.url));
      if (site) {
        id.achados.push({ tipo: 'site', valor: new URL(site.url).origin, fonte: site.url });
      } else {
        // Site com o nome da clínica no título, mas domínio diferente: pode ser dela. Na dúvida, não afirma nada.
        const talvez = extra.find((r) => classificar(r.url) === 'site' && cobertura(clinica.nome, r.titulo) >= 0.66);
        if (talvez) return { clinica, achados: id.achados, confirmada: false, motivo: `possível site: ${talvez.url} (conferir se é desta clínica)` };
      }
    } catch {
      return { clinica, achados: id.achados, confirmada: false, motivo: 'não deu para confirmar se tem site (busca de confirmação falhou)' };
    }
  }

  // Telefones: primeiro nos resumos dos resultados da clínica, depois em até 2 páginas de catálogo.
  if (id.confirmada) {
    const vistos = new Set(id.achados.filter((a) => a.tipo === 'telefone').map((a) => a.valor));
    const anotar = (texto: string, fonte: string) => {
      for (const t of extrairTelefones(texto)) {
        if (vistos.has(t.numero)) continue;
        vistos.add(t.numero);
        // WhatsApp só conta com link wa.me no site (etapa 3). Aqui é telefone, com celular ou fixo.
        id.achados.push({ tipo: 'telefone', valor: `${t.formatado} (${t.celular ? 'celular' : t.antigo ? 'celular sem o 9, conferir' : 'fixo, pode não ter WhatsApp'})`, fonte });
      }
    };
    for (const r of resultados) if (id.paginasCatalogo.includes(r.url) || r.url === id.achados.find((a) => a.tipo === 'site')?.fonte) anotar(r.resumo, r.url);
    for (const url of id.paginasCatalogo.slice(0, 2)) anotar(await textoDaPagina(url, fetchImpl), url);
  }
  return { clinica, achados: id.achados, confirmada: id.confirmada, motivo: id.motivo };
}
