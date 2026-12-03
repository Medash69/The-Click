import assert from 'node:assert/strict';
import test from 'node:test';
import { compareEras } from '../../src/lib/eraCompare.ts';

test('retourne les fiches dans l’ordre demandé à partir d’une chronologie non triée', () => {
  const modern = { year: 2026, title: 'Présent' };
  const origin = { year: 2006, title: 'Origines' };
  const product = { timeline: [modern, origin] };
  assert.deepEqual(compareEras(product, 2006, 2026), [origin, modern]);
});

test('retient la première occurrence et permet de comparer une époque à elle-même', () => {
  const first = { year: 2046, title: 'Premier' };
  const duplicate = { year: 2046, title: 'Second' };
  const pair = compareEras({ timeline: [first, duplicate] }, 2046, 2046);
  assert.strictEqual(pair[0], first);
  assert.strictEqual(pair[1], first);
});

test('renvoie undefined quand une date manque ou que la chronologie est vide', () => {
  assert.equal(compareEras({ timeline: [{ year: 2006 }] }, 2006, 2036), undefined);
  assert.equal(compareEras({ timeline: [{ year: 2006 }] }, 2036, 2006), undefined);
  assert.equal(compareEras({ timeline: [] }, 2006, 2006), undefined);
});

test('utilise la chronologie actuelle à chaque appel', () => {
  const initial = { year: 2006, title: 'Initiale' };
  const updated = { year: 2006, title: 'Corrigée' };
  const product = { timeline: [initial] };
  assert.strictEqual(compareEras(product, 2006, 2006)[0], initial);
  product.timeline[0] = updated;
  assert.strictEqual(compareEras(product, 2006, 2006)[0], updated);
});

test('ne relit pas une fiche déjà parcourue lors de la comparaison', () => {
  const reads = Array(5).fill(0);
  const timeline = [2006, 2016, 2026, 2036, 2046].map((year, index) => ({
    get year() {
      reads[index] += 1;
      return year;
    },
  }));
  assert.deepEqual(compareEras({ timeline }, 2036, 2026), [timeline[3], timeline[2]]);
  assert.deepEqual(reads, [1, 1, 1, 1, 0]);
});
