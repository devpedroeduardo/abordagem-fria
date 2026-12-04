// Tipos do núcleo (docs/produto/05-schema-backend.md). Usados pela v1 (terminal) e pela v2 (web).

export interface Clinica {
  nome: string;
  cidade: string;
}

export type TipoAchado = 'site' | 'instagram' | 'facebook' | 'telefone' | 'whatsapp';

export interface Achado {
  tipo: TipoAchado;
  valor: string;
  fonte: string; // URL de onde o achado veio
}

export type ChaveObservacao =
  | 'sem_site'
  | 'site_nao_abre'
  | 'sem_viewport'
  | 'sem_whatsapp'
  | 'sem_agendamento'
  | 'sem_https';

export interface Observacao {
  chave: ChaveObservacao;
  fonte: string;
  medidaMs?: number;
}

export interface Resultado {
  clinica: Clinica;
  achados: Achado[];
  observacoes: Observacao[];
  status: 'pronta' | 'conferir_manualmente';
  motivo?: string;
  mensagem?: string;
}

/** Lê uma linha "Nome | Cidade". Devolve null se faltar algum dos dois. */
export function lerLinha(linha: string): Clinica | null {
  const [nome, cidade] = linha.split('|').map((p) => p.trim());
  if (!nome || !cidade) return null;
  return { nome, cidade };
}
