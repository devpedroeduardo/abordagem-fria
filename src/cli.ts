// v1: `node src/cli.ts lista.txt` (ou a lista colada no terminal). Uma clínica por linha: "Nome | Cidade".
import { existsSync, readFileSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { criarSerper, lerChaveSerper } from './core/serper.ts';
import { pesquisar } from './core/pesquisar.ts';
import { analisarSite } from './core/site.ts';
import { escreverMensagens, pedidoDe } from './core/mensagem.ts';
import { criarEscritorClaude } from './core/claude.ts';
import { acrescentarAoFunil, chaveLead, naoContatar, semRepetidas } from './core/funil.ts';
import { renderizar } from './core/relatorio.ts';
import { lerLinha, type Observacao, type Resultado } from './core/tipos.ts';

// Pasta do vault (Obsidian) onde ficam o relatório e o funil: variável ABORDAGEM_VAULT ou a linha
// ABORDAGEM_VAULT=... no mesmo arquivo de configuração da chave do Serper. Sem vault, o relatório vai para ./saida.
const configArq = join(homedir(), '.config/abordagem-fria/serper.env');
const vaultDaConfig = existsSync(configArq)
  ? readFileSync(configArq, 'utf8').split('\n').find((x) => x.startsWith('ABORDAGEM_VAULT='))?.slice('ABORDAGEM_VAULT='.length).trim()
  : undefined;
const VAULT = process.env.ABORDAGEM_VAULT ?? vaultDaConfig ?? '';
const FUNIL = join(VAULT, 'negocio/prospeccao.md');

// Token de longa duração do Claude (o mesmo das tarefas agendadas), se existir e não estiver no ambiente.
const tokenArq = join(homedir(), '.config/claude-agendado.env');
if (!process.env.CLAUDE_CODE_OAUTH_TOKEN && existsSync(tokenArq)) {
  const l = readFileSync(tokenArq, 'utf8').split('\n').find((x) => x.startsWith('CLAUDE_CODE_OAUTH_TOKEN='));
  if (l) process.env.CLAUDE_CODE_OAUTH_TOKEN = l.split('=', 2)[1].trim();
}

const entrada = process.argv[2] ? readFileSync(process.argv[2], 'utf8') : readFileSync(0, 'utf8');
const linhas = entrada.split('\n').map((l) => l.trim()).filter(Boolean);
const clinicas = linhas.map(lerLinha);
const invalidas = linhas.filter((_, i) => !clinicas[i]);
const { lista, repetidas } = semRepetidas(clinicas.filter((c) => c !== null));
if (!lista.length) {
  console.error('Lista vazia. Formato: uma clínica por linha, "Nome | Cidade".');
  process.exit(1);
}

const funilTexto = VAULT && existsSync(FUNIL) ? readFileSync(FUNIL, 'utf8') : '';
const pular = naoContatar(funilTexto);
const t0 = Date.now();
const serper = criarSerper(lerChaveSerper());
const resultados: Resultado[] = [];

for (const [i, c] of lista.entries()) {
  if (pular.has(chaveLead(c))) {
    console.log(`[${i + 1}/${lista.length}] ${c.nome} · marcado "não contatar" no funil, pulado`);
    continue;
  }
  process.stdout.write(`[${i + 1}/${lista.length}] ${c.nome} (${c.cidade}) · buscando… `);
  const p = await pesquisar(c, serper);
  let observacoes: Observacao[] = [];
  const site = p.achados.find((a) => a.tipo === 'site');
  if (p.confirmada) {
    if (site) {
      const a = await analisarSite(site.valor);
      observacoes = a.observacoes;
      for (const x of a.achados) if (!p.achados.some((y) => y.tipo === x.tipo && y.valor === x.valor)) p.achados.push(x);
    } else {
      observacoes = [{ chave: 'sem_site', fonte: 'https://www.google.com/search?q=' + encodeURIComponent(`${c.nome} ${c.cidade}`) }];
    }
  }
  resultados.push({ clinica: c, achados: p.achados, observacoes, status: p.confirmada ? 'pronta' : 'conferir_manualmente', motivo: p.motivo });
  console.log(p.confirmada ? `ok (${observacoes.map((o) => o.chave).join(', ') || 'site completo'})` : `conferir: ${p.motivo}`);
}

const confirmadas = resultados.filter((r) => r.status === 'pronta');
if (confirmadas.length) {
  const comGancho = confirmadas.filter((r) => r.observacoes.length > 0).length;
  process.stdout.write(`escrevendo ${comGancho} mensagem(ns)… `);
  try {
    const pedidos = confirmadas.map((r, i) => pedidoDe(String(i), r.clinica.nome, r.observacoes, r.achados));
    for (const s of await escreverMensagens(pedidos, criarEscritorClaude())) {
      const r = confirmadas[Number(s.id)];
      if ('mensagem' in s) r.mensagem = s.mensagem;
      else Object.assign(r, { status: 'conferir_manualmente', motivo: s.recusa });
    }
    console.log('ok');
  } catch (e) {
    console.log('falhou');
    for (const r of confirmadas) Object.assign(r, { status: 'conferir_manualmente', motivo: `mensagem não escrita: ${(e as Error).message.slice(0, 200)}` });
  }
}

const agora = new Date();
const data = agora.toLocaleDateString('sv-SE', { timeZone: 'America/Fortaleza' });
const hora = agora.toLocaleTimeString('pt-BR', { timeZone: 'America/Fortaleza', hour: '2-digit', minute: '2-digit' });
const prontas = resultados.filter((r) => r.status === 'pronta');
const segundos = Math.round((Date.now() - t0) / 1000);
const resumo = `${lista.length} clínicas · ${prontas.length} prontas · ${resultados.length - prontas.length} para conferir · ${Math.floor(segundos / 60)} min ${segundos % 60} s · ${serper.creditosUsados()} créditos do Serper` +
  (repetidas ? ` · ${repetidas} linha(s) repetida(s) ignorada(s)` : '') +
  (invalidas.length ? ` · ${invalidas.length} linha(s) fora do formato "Nome | Cidade": ${invalidas.join('; ')}` : '');

let pasta = VAULT ? join(VAULT, 'negocio/abordagens') : 'saida';
try {
  mkdirSync(pasta, { recursive: true });
} catch {
  pasta = 'saida';
  mkdirSync(pasta, { recursive: true });
  console.log('vault inacessível: relatório gravado em ./saida/');
}
const arquivo = join(pasta, `${data}-abordagens.md`);
appendFileSync(arquivo, renderizar(resultados, data, hora, resumo, !existsSync(arquivo)));

let novas = 0;
if (funilTexto && prontas.length) {
  const r = acrescentarAoFunil(readFileSync(FUNIL, 'utf8'), prontas.map((x) => x.clinica), data);
  if (r.novas) writeFileSync(FUNIL, r.texto);
  novas = r.novas;
}
console.log(`\n${resumo}\nrelatório: ${arquivo}\nfunil: ${novas} lead(s) novo(s)`);
