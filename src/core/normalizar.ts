// Comparação de textos sem acento e sem palavras genéricas.

export function semAcento(t: string): string {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// Palavras que não identificam uma clínica sozinhas.
const GENERICAS = new Set([
  'clinica', 'clinicas', 'centro', 'consultorio', 'instituto', 'hospital', 'de', 'do', 'da', 'dos', 'das', 'e', 'em',
  'dr', 'dra', 'ltda', 'me', 'eireli', 'the', 'and',
]);

export function tokensNome(nome: string): string[] {
  return [...new Set(semAcento(nome).split(/[^a-z0-9]+/).filter((t) => t.length >= 2 && !GENERICAS.has(t)))];
}

/** Fração dos tokens do nome que aparecem no texto (0 a 1). */
export function cobertura(nome: string, texto: string): number {
  const tk = tokensNome(nome);
  if (tk.length === 0) return 0;
  const alvo = ' ' + semAcento(texto).replace(/[^a-z0-9]+/g, ' ') + ' ';
  const junto = alvo.replace(/ /g, '');
  const palavrasLongas = alvo.split(' ').filter((w) => w.length >= 6);
  // "VidaMais" e "Vida Mais", nos dois sentidos: palavra longa do nome vale se aparecer com espaço no meio,
  // e palavra do nome (4+ letras) vale se estiver grudada numa palavra longa do texto.
  return tk.filter((t) => alvo.includes(' ' + t + ' ') || (t.length >= 6 && junto.includes(t)) || (t.length >= 4 && palavrasLongas.some((w) => w.includes(t)))).length / tk.length;
}

export function contemCidade(cidade: string, texto: string): boolean {
  const c = semAcento(cidade).replace(/[^a-z0-9]+/g, ' ').trim();
  const t = ' ' + semAcento(texto).replace(/[^a-z0-9]+/g, ' ') + ' ';
  return t.includes(' ' + c + ' ');
}
