// The tanks a person has made, and what the page remembers about how to show them.
import { DECOR, FISH } from 'heliarch/app/studio.mjs';
import { checkTank } from 'heliarch/profile/check.mjs';
import { HABITATS } from 'heliarch/scene/habitat-of.mjs';

export const FRESH = new Set(['Neon tetra', 'Red discus', 'Blue discus', 'Angelfish', 'Goldfish', 'Corydoras', 'Orange discus', 'Cobalt discus', 'Ruby discus', 'Scalare', 'Rummy-nose tetra', 'Silver tetra']);
const fish = (label, count) => ({ ...FISH.find((f) => f[0] === label)[2], count }), put = (what, x, z, cm, color) => ({ what, at: [x, z], cm, ...(color && { color }) });
export const STARTS = {
  Reef: { width_cm: 110, ground: { kind: 'sand', color: '#e8dcc0', cm: 4 }, decor: [put('live-rock', -0.55, -0.45, 40), put('live-rock', -0.15, -0.6, 30), put('live-rock', 0.6, -0.4, 36), put('coral-table', -0.6, -0.2, 22, '#7ad0a0'), put('coral-branch', 0.62, -0.25, 20, '#c07ad8'), put('coral-brain', 0.15, 0.25, 15, '#70d060'), put('coral-bubble', -0.25, 0.35, 12, '#a0e0c0'), put('coral-fan', -0.1, -0.5, 22, '#f07850')],
    fish: [fish('Clownfish', 2), fish('Blue tang', 1), fish('Yellow tang', 2), fish('Chromis', 7), fish('Royal gramma', 1), fish('Flame angel', 1)] },
  Amazon: { width_cm: 130, water: 'tea', back: '#1a1712', ground: { kind: 'sand', color: '#a08a68', cm: 4 }, decor: [put('branch', 0.3, -0.3, 66), { ...put('log', -0.5, -0.3, 44), lean: 78, turn: 20 }, put('broadleaf', -0.8, -0.5, 30), put('leafy', 0.8, -0.6, 32)], fish: [fish('Orange discus', 2), fish('Cobalt discus', 2), fish('Ruby discus', 1), fish('Rummy-nose tetra', 12)] },
  Planted: { width_cm: 100, water: 'green', ground: { kind: 'soil', cm: 6 }, decor: [put('branch', 0.2, -0.2, 50), put('stone', -0.35, 0, 20), put('grass', -0.75, -0.6, 42), put('grass', 0.8, -0.65, 36), put('fern', 0.35, -0.1, 18), { what: 'carpet', at: [0.2, 0.5], spread_cm: 60 }], fish: [fish('Neon tetra', 16), fish('Scalare', 2), fish('Corydoras', 4)] },
  Goldfish: { width_cm: 90, ground: { kind: 'sand', color: '#d8c8a0', cm: 4 }, decor: [put('pot', -0.45, -0.2, 20), put('stone', 0.5, -0.4, 24), put('broadleaf', 0.7, -0.6, 28)], fish: [fish('Goldfish', 3)] }
};

// A tank nobody has thought of: sea or river, never mixed.
export function surprise(chance = Math.random) {
  const any = (list) => list[Math.floor(chance() * list.length)], some = (list, n) => { const left = [...list]; return Array.from({ length: n }, () => left.splice(Math.floor(chance() * left.length), 1)[0]); }, near = (v, r) => Math.round(Math.max(-1, Math.min(1, v + (chance() - 0.5) * r)) * 100) / 100;
  const sea = chance() < 0.5, item = (what, x, z) => { const [, , cm, color] = DECOR.find((d) => d[1] === what); return put(what, near(x, 0.3), near(z, 0.3), Math.round(cm * (0.8 + chance() * 0.5)), color); };
  const kinds = DECOR.map((d) => d[1]), corals = kinds.filter((k) => k.startsWith('coral-')), green = ['fern', 'broadleaf', 'leafy', 'grass'];
  const decor = sea ? [...[-0.6, 0, 0.6].map((x) => item('live-rock', x, -0.5)), ...some(corals, 6).map((k, i) => item(k, -0.8 + i * 0.32, i % 2 ? 0.3 : -0.25))] : [item(any(['branch', 'log']), 0, -0.3), item(any(['stone', 'boulder', 'slab']), any([-0.5, 0.5]), 0), ...green.map((k, i) => item(k, -0.8 + i * 0.53, -0.6))];
  const crowd = FISH.filter(([label]) => FRESH.has(label) !== sea);
  return { width_cm: 90 + Math.floor(chance() * 5) * 10, water: sea ? 'clear' : any(['green', 'tea']), ground: { kind: sea ? 'sand' : any(['sand', 'soil']), cm: 4 }, decor, fish: some(crowd, 5).map(([, , f]) => ({ ...f, count: Math.max(1, Math.round((f.count ?? 1) * (0.7 + chance())) ) })) };
}

export const valid = (tank) => (typeof tank === 'string' ? tank !== 'none' && Object.hasOwn(HABITATS, tank) : Boolean(tank) && typeof tank === 'object' && checkTank(tank).length === 0);
const DEFAULTS = { view: 'inside', light: 'clock', turn: false };
const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };
let made = 0;
export const entry = (name, tank) => ({ id: `${Date.now().toString(36)}${(made++).toString(36)}`, name, tank });

export function load(store = localStorage) {
  const kept = parse(store.getItem('tanks')), list = Array.isArray(kept?.list) ? kept.list.filter((x) => x?.id && valid(x.tank)) : [];
  // Up to 0.1 there was one tank only.
  if (!list.length) { const old = parse(store.getItem('tank')); list.push(valid(old) ? entry('My tank', old) : entry('Reef', structuredClone(STARTS.Reef))); }
  return { ...DEFAULTS, ...kept, list, now: list.some((x) => x.id === kept?.now) ? kept.now : list[0].id };
}
export function save(all, store = localStorage) {
  try { store.setItem('tanks', JSON.stringify(all)); return true; } catch { return false; }
}
export const current = (all) => all.list.find((x) => x.id === all.now);
// What the wallpaper shows: the chosen tank, or a different one each day.
export const shown = (all, date = new Date()) => (all.turn ? all.list[Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 864e5) % all.list.length] : current(all));

// A tank in a link: it stays after the #, so it is never sent to a server.
export const toLink = (name, tank) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([name, tank])))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
export function fromLink(text) {
  try { const [name, tank] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)))); return valid(tank) ? { name: String(name).slice(0, 40), tank } : null; } catch { return null; }
}
