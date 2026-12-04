// Testes da etapa 2 com dados FICTÍCIOS (dado real de clínica não entra no repositório).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cobertura, contemCidade, tokensNome } from '../src/core/normalizar.ts';
import { classificar, usuarioInstagram } from '../src/core/catalogos.ts';
import { extrairTelefones } from '../src/core/telefone.ts';
import { dominioTemNome, identificar, pareceSiteOficial } from '../src/core/identificar.ts';
import { pesquisar } from '../src/core/pesquisar.ts';
import type { Buscador, ResultadoBusca } from '../src/core/buscador.ts';

const clinica = { nome: 'COV Centro Oftalmológico Vale Verde', cidade: 'Serra Azul' };

// Inclui uma armadilha vista em teste real: outra clínica com a mesma sigla e outro nome.
const resultados: ResultadoBusca[] = [
  { titulo: 'COV - Centro Oftalmológico Vale Verde em Serra Azul, CE - Solutudo', url: 'https://www.solutudo.com.br/empresas/ce/serra-azul/cov-123', resumo: 'Telefone (88) 3611-2233' },
  { titulo: 'Centro Oftalmológico Vale Verde | Clínica COV (@covserra)', url: 'https://www.instagram.com/covserra/', resumo: 'Agende pelo WhatsApp (88) 99876-5432' },
  { titulo: 'COV Vale Verde Agende sua consulta pelo ...', url: 'https://www.instagram.com/reel/AbC123/', resumo: '' },
  { titulo: 'Centro Oftalmológico Vertical', url: 'https://cov.com.br/', resumo: 'Na zona leste' },
  { titulo: 'Centro Oftalmológico Vale Verde', url: 'https://www.facebook.com/covvaleverde/', resumo: '' },
];

test('tokens ignoram palavras genéricas e acentos', () => {
  assert.deepEqual(tokensNome('COV Centro Oftalmológico Vale Verde'), ['cov', 'oftalmologico', 'vale', 'verde']);
});

test('cobertura e cidade', () => {
  assert.equal(cobertura(clinica.nome, 'Centro Oftalmológico Vertical'), 0.25);
  assert.ok(contemCidade('Serra Azul', 'empresas/ce/serra azul/cov'));
  assert.ok(!contemCidade('Serra Azul', 'Serra Azulada'));
});

test('classifica catálogo, social e site; @ só de perfil', () => {
  assert.equal(classificar('https://www.solutudo.com.br/x'), 'catalogo');
  assert.equal(classificar('https://empresas.serasaexperian.com.br/x'), 'catalogo');
  assert.equal(classificar('https://www.instagram.com/covserra/'), 'instagram');
  assert.equal(classificar('https://cov.com.br/'), 'site');
  assert.equal(usuarioInstagram('https://www.instagram.com/covserra/'), 'covserra');
  assert.equal(usuarioInstagram('https://www.instagram.com/reel/AbC123/'), null);
});

test('telefones: celular e fixo, sem lixo', () => {
  const t = extrairTelefones('Ligue (88) 3611-2233 ou 88 99876-5432. CNPJ 43.806.324/0001-24. 0000-0000');
  assert.deepEqual(t.map((x) => [x.formatado, x.celular]), [['(88) 3611-2233', false], ['(88) 99876-5432', true]]);
});

test('identifica a clínica certa e rejeita a de mesma sigla', () => {
  const id = identificar(clinica, resultados);
  assert.equal(id.confirmada, true);
  assert.ok(!id.achados.some((a) => a.tipo === 'site'), 'cov.com.br é de outra clínica e não pode virar site oficial');
  assert.deepEqual(id.achados.filter((a) => a.tipo === 'instagram').map((a) => a.valor), ['@covserra']);
  assert.ok(id.achados.some((a) => a.tipo === 'facebook'));
  assert.deepEqual(id.paginasCatalogo, ['https://www.solutudo.com.br/empresas/ce/serra-azul/cov-123']);
});

test('sem a cidade nos resultados, pede conferência manual', () => {
  const id = identificar({ nome: clinica.nome, cidade: 'Outra Cidade' }, resultados);
  assert.equal(id.confirmada, false);
  assert.match(id.motivo ?? '', /Outra Cidade/);
});

test('nome que não aparece em nenhum título: conferência manual', () => {
  assert.equal(identificar({ nome: 'Clínica Inexistente Xyz', cidade: 'Serra Azul' }, resultados).confirmada, false);
});

test('pesquisar: telefones do resumo e do catálogo, sem busca de @ quando já tem', async () => {
  let buscas = 0;
  const buscador: Buscador = { async buscar() { buscas++; return resultados; } };
  const fetchFalso = (async () => new Response('<p>Contato: (88) 3611-9999</p>')) as unknown as typeof fetch;
  const p = await pesquisar(clinica, buscador, fetchFalso);
  assert.equal(buscas, 2, '1 busca principal + 1 de confirmação de site (não achou site); nenhuma de @');
  const tels = p.achados.filter((a) => a.tipo === 'telefone').map((a) => a.valor);
  assert.ok(tels.includes('(88) 3611-2233 (fixo, pode não ter WhatsApp)'));
  assert.ok(tels.includes('(88) 3611-9999 (fixo, pode não ter WhatsApp)'));
  assert.ok(!p.achados.some((a) => a.tipo === 'whatsapp'), 'WhatsApp só com link wa.me (etapa 3)');
});

test('erro do buscador vira conferência manual com o motivo', async () => {
  const { ErroBusca } = await import('../src/core/buscador.ts');
  const buscador: Buscador = { async buscar() { throw new ErroBusca('Serper respondeu 403'); } };
  const p = await pesquisar(clinica, buscador);
  assert.equal(p.confirmada, false);
  assert.equal(p.motivo, 'Serper respondeu 403');
});

test('site oficial: domínio com o nome ou página inicial; rota de mapa e cadastro não', () => {
  assert.equal(pareceSiteOficial(clinica.nome, 'https://www.covvaleverde.com.br/contato'), true);
  assert.equal(pareceSiteOficial(clinica.nome, 'https://clinicaexemplo.com.br/'), true);
  assert.equal(pareceSiteOficial(clinica.nome, 'https://www.waze.com/pt-BR/live-map/directions/cov-vale-verde'), false);
  assert.equal(pareceSiteOficial(clinica.nome, 'https://cadastrosaude.com.br/cnes/estabelecimento/123-cov-vale-verde'), false);
});

test('site com título genérico ("Início - ...") é reconhecido pelo domínio', () => {
  const r: ResultadoBusca[] = [
    { titulo: 'Início - Clínica Oftalmológica em Serra Azul', url: 'https://centrodavisaovaleverde.com.br/', resumo: 'Serra Azul' },
  ];
  const id = identificar({ nome: 'Centro da Visão Vale Verde', cidade: 'Serra Azul' }, r);
  assert.equal(id.achados.find((a) => a.tipo === 'site')?.valor, 'https://centrodavisaovaleverde.com.br');
  assert.equal(dominioTemNome('Centro da Visão Vale Verde', 'https://visaototal.com.br/'), false, 'só 1 palavra do nome no domínio não basta');
});

test('celular no formato antigo (8 dígitos, começa com 9) não é "fixo"', () => {
  const [t] = extrairTelefones('(88) 9655-1234');
  assert.equal(t.celular, false);
  assert.equal(t.antigo, true);
});

test('"VidaMais" e "Vida Mais" são o mesmo nome', () => {
  assert.equal(cobertura('VidaMais Sobral', 'Vida Mais Sobral - unidade'), 1);
  assert.equal(cobertura('Vida Mais Sobral', 'VidaMais Sobral'), 1, 'e no sentido inverso');
  assert.equal(cobertura('Clínica Ana Sobral', 'Anapolis Sobral'), 0.5, 'palavra curta (3 letras) não casa dentro de outra');
});

test('"sem site" só depois da busca de confirmação; se ela achar o site, ele entra', async () => {
  const principal: ResultadoBusca[] = [{ titulo: 'Clínica Vale Verde | Serra Azul', url: 'https://www.instagram.com/valeverde/', resumo: 'Serra Azul' }];
  const confirmacao: ResultadoBusca[] = [{ titulo: 'Clínica Vale Verde', url: 'https://clinicavaleverde.net/', resumo: '' }];
  let n = 0;
  const buscador: Buscador = { async buscar(q) { n++; return q.endsWith(' site oficial') ? confirmacao : principal; } };
  const p = await pesquisar({ nome: 'Clínica Vale Verde', cidade: 'Serra Azul' }, buscador, (async () => new Response('')) as unknown as typeof fetch);
  assert.equal(p.achados.find((a) => a.tipo === 'site')?.valor, 'https://clinicavaleverde.net');
  assert.equal(n, 2);
});

test('busca de confirmação falhou: não afirma "sem site", pede conferência', async () => {
  const principal: ResultadoBusca[] = [{ titulo: 'Clínica Vale Verde | Serra Azul', url: 'https://www.instagram.com/valeverde/', resumo: 'Serra Azul' }];
  const buscador: Buscador = { async buscar(q) { if (q.endsWith(' site oficial')) throw new Error('caiu'); return principal; } };
  const p = await pesquisar({ nome: 'Clínica Vale Verde', cidade: 'Serra Azul' }, buscador);
  assert.equal(p.confirmada, false);
  assert.match(p.motivo ?? '', /confirmar se tem site/);
});

test('marca de rede no domínio conta como site; especialidade sozinha não', () => {
  assert.equal(dominioTemNome('VidaMais Sobral', 'https://www.vidamais.com.br/'), true);
  assert.equal(dominioTemNome('COA Centro Oftalmológico Aurora', 'https://coa.net.br/'), false);
  assert.equal(dominioTemNome('COV Centro Oftalmológico Vale Verde', 'https://centrooftalmologico.com.br/'), false);
});

test('site com o nome no título mas domínio diferente: conferir, sem afirmar "sem site"', async () => {
  const principal: ResultadoBusca[] = [{ titulo: 'Clínica Vale Verde | Serra Azul', url: 'https://www.instagram.com/valeverde/', resumo: 'Serra Azul' }];
  const confirmacao: ResultadoBusca[] = [{ titulo: 'Clínica Vale Verde - Serra Azul', url: 'https://saudeserra.com.br/', resumo: '' }];
  const buscador: Buscador = { async buscar(q) { return q.endsWith(' site oficial') ? confirmacao : principal; } };
  const p = await pesquisar({ nome: 'Clínica Vale Verde', cidade: 'Serra Azul' }, buscador);
  assert.equal(p.confirmada, false);
  assert.match(p.motivo ?? '', /possível site: https:\/\/saudeserra/);
});
