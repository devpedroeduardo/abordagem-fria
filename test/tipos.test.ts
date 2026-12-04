import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerLinha } from '../src/core/tipos.ts';

test('lê "Nome | Cidade"', () => {
  assert.deepEqual(lerLinha('Oftalmoclínica do Vale | Serra Azul'), { nome: 'Oftalmoclínica do Vale', cidade: 'Serra Azul' });
});

test('linha sem cidade é inválida', () => {
  assert.equal(lerLinha('Oftalmoclínica do Vale'), null);
  assert.equal(lerLinha(' | Sobral'), null);
});
