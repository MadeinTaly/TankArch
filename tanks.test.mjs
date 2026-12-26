import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FISH } from 'heliarch/app/studio.mjs';
import { lightAt } from './light.mjs';
import { FRESH, STARTS, fromLink, load, save, shown, surprise, toLink, valid } from './tanks.mjs';

const memory = (first = {}) => { const m = new Map(Object.entries(first)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
test('every starting tank and every surprise can be drawn', () => {
  for (const [k, v] of Object.entries(STARTS)) assert.ok(valid(v), k);
  for (let i = 0; i < 300; i++) { const x = surprise(); assert.ok(valid(x), JSON.stringify(x)); }
});
test('fresh water names real fish', () => { for (const l of FRESH) assert.ok(FISH.some((f) => f[0] === l), l); });
test('the single tank of 0.1 is kept', () => assert.deepEqual(load(memory({ tank: JSON.stringify(STARTS.Goldfish) })).list[0].tank, STARTS.Goldfish));
test('what is saved comes back, broken entries do not', () => {
  const store = memory(), all = load(store); all.list.push({ id: 'b', name: 'B', tank: 'desert' }, { id: 'c', name: 'C', tank: { fish: 'none' } }); all.now = 'b'; save(all, store);
  const again = load(store); assert.deepEqual([again.list.length, again.now], [2, 'b']); assert.equal(load(memory({ tanks: '{oops' })).list.length, 1);
});
test('a different tank each day', () => {
  const all = { ...load(memory()), turn: true, list: [{ id: 'a' }, { id: 'b' }] }; assert.notEqual(shown(all, new Date(2026, 0, 1, 12)).id, shown(all, new Date(2026, 0, 2, 12)).id);
  assert.equal(shown(all, new Date(2026, 0, 1, 0, 5)).id, shown(all, new Date(2026, 0, 1, 23, 55)).id);
});
test('a link carries a tank, and only a valid one', () => {
  assert.deepEqual(fromLink(toLink('Perché è 🐠', STARTS.Reef)), { name: 'Perché è 🐠', tank: STARTS.Reef });
  assert.equal(fromLink(toLink('x', { fish: 3 })), null); assert.equal(fromLink('%%%'), null);
});
test('there is light at any hour', () => { for (let h = 0; h < 24; h++) for (const m of [0, 59]) assert.ok(lightAt('clock', new Date(2026, 0, 1, h, m)).level > 0.3, `${h}:${m}`); });
