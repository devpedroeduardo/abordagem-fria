// Testes da etapa 3 com dados FICTÍCIOS.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analisarSite } from '../src/core/site.ts';
import { conferirGancho, escreverMensagens, montarMensagem, type Escritor, type PedidoGancho } from '../src/core/mensagem.ts';
import { primeiroArrayJson } from '../src/core/claude.ts';

const pagina = (html: string, url = 'https://clinicaexemplo.com.br/') =>
  (async () => Object.defineProperty(new Response(html), 'url', { value: url })) as unknown as typeof fetch;

test('site sem viewport, sem WhatsApp, sem agendamento e sem https', async () => {
  const a = await analisarSite('http://clinicaexemplo.com.br/', pagina('<html><body>Ligue (88) 3611-1111</body></html>', 'http://clinicaexemplo.com.br/'));
  assert.deepEqual(a.observacoes.map((o) => o.chave).sort(), ['sem_agendamento', 'sem_https', 'sem_viewport', 'sem_whatsapp']);
  assert.ok(a.achados.some((x) => x.tipo === 'telefone'));
});

test('site completo: nenhuma observação, WhatsApp achado pelo wa.me', async () => {
  const html = '<meta name="viewport" content="width=device-width"><a href="https://wa.me/5588999990000">Agende sua consulta</a>';
  const a = await analisarSite('https://clinicaexemplo.com.br/', pagina(html));
  assert.deepEqual(a.observacoes, []);
  assert.deepEqual(a.achados.find((x) => x.tipo === 'whatsapp')?.valor, '+5588999990000');
});

test('site que não abre', async () => {
  const falha = (async () => { throw new Error('timeout'); }) as unknown as typeof fetch;
  assert.deepEqual((await analisarSite('https://fora.com.br/', falha)).observacoes.map((o) => o.chave), ['site_nao_abre']);
});

const semSite: PedidoGancho = { id: '1', clinica: 'Clínica Vale Verde', observacoes: ['sem_site'], temInstagram: true, temFacebook: false };
const semCelular: PedidoGancho = { id: '2', clinica: 'Clínica Serra', observacoes: ['sem_viewport'], temInstagram: false, temFacebook: false };

test('barreira aceita gancho sustentado', () => {
  assert.equal(conferirGancho({ id: '1', gancho: 'não encontrei um site próprio de vocês, só o Instagram', usadas: ['sem_site'] }, semSite), '');
  assert.match(conferirGancho({ id: '1', gancho: 'vocês ainda não têm um site próprio', usadas: ['sem_site'] }, semSite), /certeza/);
});

test('"não encontrei no site um botão de WhatsApp" não é falta de site', () => {
  const p: PedidoGancho = { id: '9', clinica: 'X', observacoes: ['sem_whatsapp'], temInstagram: false, temFacebook: false };
  assert.equal(conferirGancho({ id: '9', gancho: 'não encontrei no site de vocês um botão de WhatsApp', usadas: ['sem_whatsapp'] }, p), '');
  assert.match(conferirGancho({ id: '9', gancho: 'não encontrei um site de vocês', usadas: ['sem_whatsapp'] }, p), /falta de site/);
});

test('barreira recusa 3 casos falsos', () => {
  // 1) fala de celular sem ter observado
  assert.match(conferirGancho({ id: '1', gancho: 'o site não abre bem no celular', usadas: ['sem_site'] }, semSite), /sem observação que sustente/);
  // 2) cita observação que não existe
  assert.match(conferirGancho({ id: '2', gancho: 'o site não se adapta ao celular', usadas: ['sem_viewport', 'sem_https'] }, semCelular), /não existe/);
  // 3) inventa número
  assert.match(conferirGancho({ id: '2', gancho: 'o site demora 8 segundos no celular', usadas: ['sem_viewport'] }, semCelular), /número/);
  // e mais: Instagram que a clínica não tem; travessão
  assert.match(conferirGancho({ id: '2', gancho: 'o Instagram não leva ao site no celular', usadas: ['sem_viewport'] }, semCelular), /Instagram/);
  assert.match(conferirGancho({ id: '2', gancho: 'o site — no celular — fica pequeno', usadas: ['sem_viewport'] }, semCelular), /travessão/);
});

test('mensagem montada sobre o texto aprovado', () => {
  const m = montarMensagem('Clínica Vale Verde', 'Ainda não tem um site próprio.');
  assert.match(m, /^Olá! Aqui é o Pedro Eduardo, desenvolvedor de Sobral, atendo toda a região\./);
  assert.match(m, /Vi a Clínica Vale Verde no Google e reparei que ainda não tem um site próprio\./);
  assert.match(montarMensagem('Clínica Vale Verde', 'Não encontrei um site próprio de vocês, só o Instagram.'), /Vi a Clínica Vale Verde no Google e não encontrei um site próprio de vocês, só o Instagram\./, 'sem "reparei que não encontrei"');
  assert.match(m, /como ficaria o site da Clínica Vale Verde, sem compromisso/);
  assert.ok(!m.includes('—'));
});

test('escreverMensagens: aprova, recusa pela barreira e pula clínica sem gancho', async () => {
  const escritor: Escritor = {
    async escreverGanchos() {
      return [
        { id: '1', gancho: 'não encontrei um site próprio de vocês, só o Instagram', usadas: ['sem_site'] },
        { id: '2', gancho: 'o site demora 8 segundos', usadas: ['sem_viewport'] },
      ];
    },
  };
  const completo: PedidoGancho = { id: '3', clinica: 'Clínica Completa', observacoes: [], temInstagram: false, temFacebook: false };
  const s = await escreverMensagens([semSite, semCelular, completo], escritor);
  assert.ok('mensagem' in s.find((x) => x.id === '1')!);
  assert.match((s.find((x) => x.id === '2') as { recusa: string }).recusa, /barreira/);
  assert.match((s.find((x) => x.id === '3') as { recusa: string }).recusa, /sem gancho honesto/);
});

test('JSON da resposta: pega o array certo e ignora texto e colchetes dentro de aspas', () => {
  const t = 'Aqui está [rascunho]:\n```json\n[{"id":"1","gancho":"tem [colchete] no texto","usadas":["sem_site"]}]\n```\nObs: [fim]';
  assert.deepEqual(primeiroArrayJson(t), [{ id: '1', gancho: 'tem [colchete] no texto', usadas: ['sem_site'] }]);
});

test('artigo: "o Centro" e "a Clínica"', () => {
  const o = montarMensagem('Centro da Visão Exemplo', 'ainda não tem site', 'o');
  assert.match(o, /Vi o Centro da Visão Exemplo no Google/);
  assert.match(o, /como ficaria o site do Centro da Visão Exemplo/);
  const a = montarMensagem('Clínica Exemplo', 'ainda não tem site', 'x');
  assert.match(a, /Vi a Clínica Exemplo no Google/);
  assert.match(a, /como ficaria o site da Clínica Exemplo/);
});
