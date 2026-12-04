// Testes da etapa 4 com dados FICTÍCIOS.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { acrescentarAoFunil, naoContatar, semRepetidas } from '../src/core/funil.ts';
import { renderizar } from '../src/core/relatorio.ts';
import type { Resultado } from '../src/core/tipos.ts';

const PROSPECCAO = `# Prospecção

## Funil de leads
> Status: a contatar | contatado

| Lead | Tipo | Origem | Status | Último contato | Próximo passo |
|---|---|---|---|---|---|
| Clínica Antiga (Serra Azul) | clínica | indicação | não contatar | | |
`;

const c1 = { nome: 'Clínica Vale Verde', cidade: 'Serra Azul' };
const c2 = { nome: 'Centro da Visão Exemplo', cidade: 'Vila Nova' };

test('acrescenta no fim da tabela e não duplica na 2ª rodada', () => {
  const r1 = acrescentarAoFunil(PROSPECCAO, [c1, c2], '2026-11-18');
  assert.equal(r1.novas, 2);
  assert.match(r1.texto, /\| Clínica Antiga \(Serra Azul\) .*\n\| Clínica Vale Verde \(Serra Azul\) \| clínica \| abordagem fria 2026-11-18 \| a contatar \| \| Enviar a mensagem do relatório \[\[2026-11-18-abordagens\]\] \|/);
  const r2 = acrescentarAoFunil(r1.texto, [c1, { nome: 'clinica vale  verde', cidade: 'serra azul' }], '2026-11-19');
  assert.equal(r2.novas, 0, 'mesma clínica (até sem acento e com espaço a mais) não entra de novo');
  assert.equal(r2.texto, r1.texto);
});

test('lê "não contatar" do funil', () => {
  assert.deepEqual([...naoContatar(PROSPECCAO)], ['clinica antiga (serra azul)']);
});

test('sem a tabela do funil, avisa em vez de escrever em lugar errado', () => {
  assert.throws(() => acrescentarAoFunil('# vazio', [c1], '2026-11-18'), /tabela do funil/);
});

test('relatório: prontas primeiro, fonte de cada observação, link do WhatsApp só com celular', () => {
  const r: Resultado[] = [
    { clinica: c2, achados: [], observacoes: [], status: 'conferir_manualmente', motivo: 'nenhum resultado com o nome da clínica' },
    {
      clinica: c1,
      achados: [
        { tipo: 'instagram', valor: '@valeverde', fonte: 'https://www.instagram.com/valeverde/' },
        { tipo: 'telefone', valor: '(88) 99876-5432 (celular)', fonte: 'https://catalogo.example/x' },
      ],
      observacoes: [{ chave: 'sem_site', fonte: 'https://www.google.com/search?q=x' }],
      status: 'pronta',
      mensagem: 'Olá! Mensagem de teste.',
    },
  ];
  const md = renderizar(r, '2026-11-18', '18:05', '2 clínicas', true);
  assert.ok(md.indexOf('Prontas para enviar (1)') < md.indexOf('Conferir manualmente (1)'));
  assert.match(md, /Observado: sem site próprio encontrado \(\[fonte\]\(https:\/\/www\.google\.com/);
  assert.match(md, /\[Abrir conversa no WhatsApp\]\(https:\/\/wa\.me\/5588998765432\)/);
  assert.match(md, /\*\*Conferir manualmente:\*\* nenhum resultado/);
  assert.ok(!md.includes('—'));
});

test('lista com linhas repetidas: cada clínica só uma vez', () => {
  const r = semRepetidas([c1, c2, c1, { nome: 'CLÍNICA VALE VERDE', cidade: 'serra azul' }]);
  assert.deepEqual(r.lista, [c1, c2]);
  assert.equal(r.repetidas, 2);
});
