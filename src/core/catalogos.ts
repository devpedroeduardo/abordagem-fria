// Domínios que NÃO são site oficial de uma clínica (docs/produto/02-trd.md).

export const CATALOGOS = [
  'solutudo.com.br', 'cebes.com.br', 'cnpj.biz', 'maiscnpj.com.br', 'guia.agendarconsulta.com', 'hospitaleclinicas.com.br',
  'applocal.com.br', 'brasil-infos.com', 'bula.com.br', 'eguias.net', 'doctoralia.com.br', 'boaconsulta.com',
  'serasaexperian.com.br', 'econodata.com.br', 'cnpja.com', 'casadosdados.com.br', 'telelistas.net', 'guiamais.com.br',
  'apontador.com.br', 'yelp.com', 'tripadvisor.com.br', 'google.com', 'gov.br', 'cnes.datasus.gov.br',
  'waze.com', 'unisus.com.br', 'medguias.com.br', 'autismoperto.com.br', 'crm.com.br', 'superplano.com.br',
  'skydoctors.com.br', 'catalogo.med.br', 'maps.apple.com', 'moovitapp.com', 'consultasocio.com', 'escavador.com',
];

export const SOCIAIS = ['instagram.com', 'facebook.com', 'fb.com', 'linkedin.com', 'youtube.com', 'tiktok.com', 'twitter.com', 'x.com', 'wa.me', 'whatsapp.com'];

export function dominio(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

const pertence = (d: string, lista: string[]) => lista.some((x) => d === x || d.endsWith('.' + x));

export type TipoUrl = 'instagram' | 'facebook' | 'social' | 'catalogo' | 'site';

export function classificar(url: string): TipoUrl {
  const d = dominio(url);
  if (pertence(d, ['instagram.com'])) return 'instagram';
  if (pertence(d, ['facebook.com', 'fb.com'])) return 'facebook';
  if (pertence(d, SOCIAIS)) return 'social';
  if (pertence(d, CATALOGOS) || d.endsWith('.gov.br')) return 'catalogo';
  return 'site';
}

/** @ de um link de perfil (instagram.com/usuario/). Posts, reels e páginas internas não contam. */
export function usuarioInstagram(url: string): string | null {
  try {
    const partes = new URL(url).pathname.split('/').filter(Boolean);
    if (partes.length !== 1) return null;
    const u = partes[0];
    if (['p', 'reel', 'reels', 'explore', 'stories', 'accounts', 'tv'].includes(u)) return null;
    return /^[A-Za-z0-9._]{1,30}$/.test(u) ? u : null;
  } catch {
    return null;
  }
}
