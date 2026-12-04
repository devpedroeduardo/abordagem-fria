// Etapa 2: dos resultados da busca, separa o que é da clínica certa (docs/produto/02-trd.md, "Identificação").
import type { ResultadoBusca } from './buscador.ts';
import { classificar, dominio, usuarioInstagram } from './catalogos.ts';
import { cobertura, contemCidade, semAcento, tokensNome } from './normalizar.ts';
import type { Achado, Clinica } from './tipos.ts';

export const COBERTURA_MINIMA = 0.66;

/** Site oficial: o domínio tem uma palavra do nome (aurora.com.br, oftalmoclinicadovale.com.br)
 *  ou o link é a página inicial. Rota de mapa, cadastro e página interna de terceiros não contam. */
// Palavras de especialidade não identificam uma clínica sozinhas no domínio (caso de uma sigla curta num domínio genérico, 2026-11-18).
const ESPECIALIDADES = new Set(['oftalmologico', 'oftalmologica', 'odontologico', 'odontologica', 'medico', 'medica', 'medicos',
  'imagem', 'saude', 'diagnostico', 'diagnosticos', 'laboratorio', 'exames', 'olhos', 'visao', 'sorriso', 'vida', 'sobral']);

/** O domínio (sem TLD) contém pelo menos 2 palavras do nome; ou 1 palavra de marca (6+ letras, não especialidade),
 *  como vidamais.com.br para "VidaMais Sobral" (redes e franquias não põem a cidade no domínio). */
export function dominioTemNome(nome: string, url: string): boolean {
  const base = semAcento(dominio(url).split('.')[0] ?? '');
  const tk = tokensNome(nome).filter((t) => t.length >= 3);
  const achados = tk.filter((t) => base.includes(t));
  if (achados.length > 0 && achados.length >= Math.min(2, tk.length)) return true;
  return achados.some((t) => t.length >= 6 && !ESPECIALIDADES.has(t));
}

export function pareceSiteOficial(nome: string, url: string): boolean {
  const base = semAcento(dominio(url).split('.')[0] ?? '');
  if (tokensNome(nome).some((t) => t.length >= 3 && base.includes(t))) return true;
  try {
    return new URL(url).pathname.replace(/\/+$/, '') === '';
  } catch {
    return false;
  }
}

export interface Identificacao {
  achados: Achado[];
  paginasCatalogo: string[];
  confirmada: boolean;
  motivo?: string;
}

export function identificar(clinica: Clinica, resultados: ResultadoBusca[]): Identificacao {
  // Resultado é "da clínica" se o título cobre os tokens do nome (ou o resumo, para perfis do Instagram).
  // ...ou se é um site cujo domínio tem palavras do nome (página inicial costuma ter título genérico: "Início - ...").
  const daClinica = resultados.filter(
    (r) => cobertura(clinica.nome, r.titulo) >= COBERTURA_MINIMA || (classificar(r.url) === 'site' && dominioTemNome(clinica.nome, r.url)),
  );
  if (daClinica.length === 0) {
    return { achados: [], paginasCatalogo: [], confirmada: false, motivo: 'nenhum resultado com o nome da clínica' };
  }
  const cidadeConfirmada =
    contemCidade(clinica.cidade, clinica.nome) ||
    daClinica.some((r) => contemCidade(clinica.cidade, `${r.titulo} ${r.resumo} ${decodeURIComponent(r.url).replace(/[-/_]/g, ' ')}`));

  const achados: Achado[] = [];
  const add = (a: Achado) => {
    if (!achados.some((x) => x.tipo === a.tipo && x.valor === a.valor)) achados.push(a);
  };
  const paginasCatalogo: string[] = [];

  for (const r of daClinica) {
    const tipo = classificar(r.url);
    if (tipo === 'site' && pareceSiteOficial(clinica.nome, r.url) && !achados.some((a) => a.tipo === 'site')) {
      add({ tipo: 'site', valor: new URL(r.url).origin, fonte: r.url });
    } else if (tipo === 'instagram') {
      const u = usuarioInstagram(r.url) ?? r.titulo.match(/\(@([A-Za-z0-9._]{1,30})\)/)?.[1] ?? null;
      if (u) add({ tipo: 'instagram', valor: '@' + u, fonte: r.url });
    } else if (tipo === 'facebook') {
      add({ tipo: 'facebook', valor: r.url, fonte: r.url });
    } else if (tipo === 'catalogo') {
      paginasCatalogo.push(r.url);
    }
  }

  if (!cidadeConfirmada) {
    return { achados, paginasCatalogo, confirmada: false, motivo: `a cidade (${clinica.cidade}) não aparece nos resultados` };
  }
  return { achados, paginasCatalogo, confirmada: true };
}
