// Serper: resultados do Google em JSON. Chave em ~/.config/abordagem-fria/serper.env (SERPER_API_KEY).
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { ErroBusca, type Buscador, type ResultadoBusca } from './buscador.ts';

export function lerChaveSerper(caminho = join(homedir(), '.config/abordagem-fria/serper.env')): string {
  if (process.env.SERPER_API_KEY) return process.env.SERPER_API_KEY;
  try {
    const linha = readFileSync(caminho, 'utf8').split('\n').find((l) => l.startsWith('SERPER_API_KEY='));
    if (linha) return linha.slice('SERPER_API_KEY='.length).trim();
  } catch {
    // sem arquivo: cai no erro abaixo
  }
  throw new ErroBusca('chave do Serper não encontrada (~/.config/abordagem-fria/serper.env)');
}

export function criarSerper(chave: string, fetchImpl: typeof fetch = fetch): Buscador & { creditosUsados: () => number } {
  let creditos = 0;
  return {
    creditosUsados: () => creditos,
    async buscar(consulta: string, quantos = 10): Promise<ResultadoBusca[]> {
      const resp = await fetchImpl('https://google.serper.dev/search', {
        method: 'POST',
        headers: { 'X-API-KEY': chave, 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: consulta, gl: 'br', hl: 'pt-br', num: quantos }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!resp.ok) throw new ErroBusca(`Serper respondeu ${resp.status}${resp.status === 403 ? ' (chave inválida ou cota esgotada)' : ''}`);
      const dados = (await resp.json()) as { organic?: { title?: string; link?: string; snippet?: string }[]; credits?: number };
      creditos += dados.credits ?? 1;
      return (dados.organic ?? [])
        .filter((r) => r.link)
        .map((r) => ({ titulo: r.title ?? '', url: r.link as string, resumo: r.snippet ?? '' }));
    },
  };
}
