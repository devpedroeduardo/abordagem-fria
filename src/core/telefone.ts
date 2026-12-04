// Telefones brasileiros em texto livre. Celular: 9 dígitos começando com 9.

export interface Telefone {
  numero: string; // +55DDDNUMERO
  formatado: string; // (88) 99999-9999
  celular: boolean;
  antigo?: boolean; // 8 dígitos começando com 6 a 9: celular sem o 9 na frente
}

export function extrairTelefones(texto: string): Telefone[] {
  const achados = new Map<string, Telefone>();
  const re = /(?:\+?55[\s.-]?)?\(?\b([1-9]{2})\)?[\s.-]?(9?\d{4})[\s.-]?(\d{4})\b/g;
  for (const m of texto.matchAll(re)) {
    const [, ddd, p1, p2] = m;
    const local = p1 + p2;
    if (local.length === 9 && !local.startsWith('9')) continue;
    if (/^(\d)\1+$/.test(local)) continue; // 0000-0000 e afins
    const celular = local.length === 9;
    const antigo = local.length === 8 && /^[6-9]/.test(local);
    const numero = `+55${ddd}${local}`;
    achados.set(numero, { numero, celular, antigo, formatado: `(${ddd}) ${p1}-${p2}` });
  }
  return [...achados.values()];
}
