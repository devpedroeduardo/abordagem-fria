// Interface de buscador (docs/produto/02-trd.md, "Busca"). Trocar de fornecedor não mexe no resto.

export interface ResultadoBusca {
  titulo: string;
  url: string;
  resumo: string;
}

export interface Buscador {
  buscar(consulta: string, quantos?: number): Promise<ResultadoBusca[]>;
}

export class ErroBusca extends Error {}
