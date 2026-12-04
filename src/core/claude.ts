// Escritor de ganchos pelo Claude Code sem interface (`claude -p`), uma chamada por lote.
import { spawn } from 'node:child_process';
import type { Escritor, Gancho, PedidoGancho } from './mensagem.ts';

const PROMPT = `Você escreve a frase de abertura de uma mensagem de prospecção para clínicas.
A mensagem diz: "Vi a {clinica} no Google e reparei que <GANCHO>." (quando o gancho começa com "não encontrei", o "reparei que" sai). Escreva só o <GANCHO> de cada clínica.

Regras:
- Baseie o gancho SÓ nas observações da clínica. Significado das chaves:
  sem_site = não tem site próprio; site_nao_abre = o site não abriu; sem_viewport = o site não se adapta ao celular;
  sem_whatsapp = o site não tem botão de WhatsApp; sem_agendamento = o site não tem como agendar; sem_https = o site não é seguro (sem https).
- Cite o Instagram ou o Facebook só quando o gancho for sem_site e a clínica tiver (temInstagram/temFacebook). Nos outros casos, não cite redes sociais.
- Escolha as 1 ou 2 observações mais relevantes para uma clínica que quer pacientes.
- Escreva SÓ o fato observado. Nada de consequência, julgamento ou conselho ("isso pode limitar", "deixa pacientes sem..."). Tom respeitoso.
  Bom: "não encontrei um site próprio de vocês, só o Instagram". Ruim: "só o Instagram pode limitar a busca de novos pacientes".
- Para sem_site, diga SEMPRE "não encontrei um site próprio de vocês" (a busca pode falhar). Nunca "vocês não têm site".
- Comece em minúscula, sem ponto final, até 100 caracteres, sem números, sem travessão, sem emojis.
- Diga também o artigo do nome da clínica: "o" (o Centro, o Instituto, o COA) ou "a" (a Clínica, a Oftalmoclínica).
- Responda APENAS um array JSON: [{"id": "...", "gancho": "...", "usadas": ["chave", ...], "artigo": "o" ou "a"}]

CLÍNICAS (JSON):
`;

/** Primeiro array JSON válido do texto, achado pelo balanço de colchetes (ignora o que está entre aspas).
 *  Nunca recortar do 1º '[' ao último ']': junta texto extra e quebra (tasks/lessons.md, 2026-11-18). */
export function primeiroArrayJson(texto: string): unknown[] | null {
  for (let ini = texto.indexOf('['); ini !== -1; ini = texto.indexOf('[', ini + 1)) {
    let prof = 0;
    let emTexto = false;
    for (let i = ini; i < texto.length; i++) {
      const c = texto[i];
      if (emTexto) {
        if (c === '\\') i++;
        else if (c === '"') emTexto = false;
      } else if (c === '"') emTexto = true;
      else if (c === '[') prof++;
      else if (c === ']' && --prof === 0) {
        try {
          const v = JSON.parse(texto.slice(ini, i + 1));
          if (Array.isArray(v)) return v;
        } catch {
          // não era JSON: tenta o próximo '['
        }
        break;
      }
    }
  }
  return null;
}

export function criarEscritorClaude(modelo = 'sonnet'): Escritor {
  return {
    escreverGanchos(pedidos: PedidoGancho[]): Promise<Gancho[]> {
      return new Promise((resolve, reject) => {
        const p = spawn('claude', ['-p', '--model', modelo], { stdio: ['pipe', 'pipe', 'pipe'] });
        let out = '';
        let err = '';
        p.stdout.on('data', (d) => (out += d));
        p.stderr.on('data', (d) => (err += d));
        p.on('error', reject);
        p.on('close', (code) => {
          if (code !== 0) return reject(new Error(`claude -p saiu com ${code}: ${(err || out).slice(-300)}`));
          const dados = primeiroArrayJson(out);
          if (dados) return resolve(dados as Gancho[]);
          reject(new Error(`resposta do Claude sem JSON: ${out.slice(0, 300)}`));
        });
        p.stdin.end(PROMPT + JSON.stringify(pedidos));
      });
    },
  };
}
