// Everything is saved as it is done: there is no save button. What is in the tank is moved with a finger.
import { DECOR, FISH } from 'heliarch/app/studio.mjs';
import { HABITATS } from 'heliarch/scene/habitat-of.mjs';
import { LAMPS, LIGHTS, lightAt } from './light.mjs';
import { STARTS, FRESH, current, entry, fromLink, load, save, surprise, toLink, valid } from './tanks.mjs';
import { t } from './words.mjs';

const SITE = 'https://madeintaly.github.io/TankArch/';
const windows = window.chrome?.webview; // only inside the Windows app
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const same = (a, b) => { const bare = ({ count, cm, level, ...x }) => JSON.stringify(x); return bare(a) === bare(b); };
const ICONS = { Tanks: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10c3-2 6 2 9 0s6-2 9 0"/>', Fish: '<path d="M3 12c4-6 10-6 14 0-4 6-10 6-14 0zM17 12l4-4v8z"/><circle cx="7.5" cy="11" r=".6"/>', Decor: '<path d="M12 21V9M12 14c-4 0-6-2-6-6M12 12c4 0 6-2 6-6M5 21h14"/>', Water: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>', Show: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M9 21h6"/>',
  Smaller: '<path d="M6 12h12"/>', Bigger: '<path d="M6 12h12M12 6v12"/>', Turn: '<path d="M19 12a7 7 0 1 1-2-5M19 4v4h-4"/>', Remove: '<path d="M5 7h14M10 4h4M7 7l1 13h8l1-13"/>', Done: '<path d="M5 13l4 4L19 7"/>', Undo: '<path d="M9 6L4 11l5 5M4 11h10a5 5 0 0 1 0 10h-2"/>', Close: '<path d="M6 6l12 12M18 6L6 18"/>' };
const icon = (name, props = {}) => { const b = el('button', { type: 'button', title: t(name), ariaLabel: t(name), ...props }); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`; return b; };

export async function editor(scenes) {
  let all = load(), tab = 'Fish', chosen = -1, view = null, pictures = null, wait, calm = false, lock = null, hide; const undo = [];
  const canvas = el('canvas'), panel = el('section', { className: 'panel' }), tabs = el('div', { className: 'tabs', role: 'navigation' }), tools = el('div', { className: 'tools', hidden: true }), said = el('p', { className: 'said' }), leave = icon('Close', { className: 'leave', onclick: () => wake() });
  const root = el('main', { className: 'arch' }, canvas, tools, leave, said, el('div', { className: 'sheet' }, tabs, panel)); said.setAttribute('role', 'status'); document.body.replaceChildren(root);
  const say = (text) => { said.textContent = text; clearTimeout(say.wait); say.wait = setTimeout(() => { said.textContent = ''; }, 4000); };
  const keep = () => { if (!save(all)) say(t('Not saved: the memory of the browser is full.')); };
  const tank = () => current(all).tank, paint = () => view?.setHabitat(tank()).then(photo, () => say(t('This device cannot draw the 3D view.')));
  const photo = () => { clearTimeout(photo.wait); photo.wait = setTimeout(() => { if (!view || calm || view.zoomed) return; const small = el('canvas', { width: 192, height: 108 }), w = canvas.width - Math.round((cover() / canvas.clientWidth) * canvas.width), h = Math.min(canvas.height, (w * 9) / 16); view.render(performance.now() / 1000); small.getContext('2d').drawImage(canvas, 0, (canvas.height - h) * 0.6, w, h, 0, 0, 192, 108); current(all).pic = small.toDataURL('image/jpeg', 0.7); keep(); if (tab === 'Tanks' && !panel.contains(document.activeElement)) draw(); }, 1500); };
  const cover = () => (calm || innerWidth < 760 ? 0 : root.querySelector('.sheet').offsetWidth), fit = () => view?.resize(cover());

  function change(edit, { again = true } = {}) {
    const next = structuredClone(tank()); edit(next); if (!valid(next)) return;
    undo.push([all.now, tank()]); if (undo.length > 40) undo.shift();
    current(all).tank = next; keep(); clearTimeout(wait); wait = setTimeout(paint, 200); if (again) draw(); else tabs.querySelector('.undo').disabled = false; arrange();
  }
  const back = () => { const [id, was] = undo.pop() ?? [], x = all.list.find((k) => k.id === id); if (!x) return; x.tank = was; all.now = id; choose(-1); keep(); paint(); draw(); };
  const open = (id) => { all.now = id; choose(-1); keep(); paint(); draw(); };
  const add = (name, tank) => { const x = entry(name, structuredClone(tank)); all.list.push(x); open(x.id); };
  function choose(i) { chosen = i; view?.choose(i); arrange(); }

  const button = (label, onclick, props = {}) => el('button', { type: 'button', textContent: t(label), onclick, ...props });
  const chips = (...kids) => el('div', { className: 'chips' }, ...kids), title = (text) => el('h2', { textContent: t(text) });
  const options = (list, now, set) => chips(...list.map(([k, label]) => button(label, () => set(k), { ariaPressed: String(k === now) })));
  const field = (label, input) => el('label', { className: 'field' }, el('span', { textContent: t(label) }), input);
  const colour = (label, value, set) => field(label, el('input', { type: 'color', value, onchange: (e) => set(e.target.value) }));

  // The tools of the thing touched last, over the tank.
  function arrange() {
    const d = typeof tank() === 'object' ? tank().decor?.[chosen] : null; tools.hidden = !d || calm; if (!d) return;
    const on = (f) => change((x) => f(x.decor[chosen]), { again: false }), size = DECOR.find((k) => k[1] === d.what)[2], flat = d.what === 'carpet', key = flat ? 'spread_cm' : 'cm', cm = d[key] ?? (flat ? 40 : size);
    tools.replaceChildren(icon('Smaller', { onclick: () => on((x) => { x[key] = Math.max(4, Math.round(cm / 1.15)); }) }), icon('Bigger', { onclick: () => on((x) => { x[key] = Math.min(flat ? 200 : 90, Math.round(cm * 1.15) + 1); }) }), icon('Turn', { onclick: () => on((x) => { x.turn = ((x.turn ?? 0) + 45) % 360; }) }),
      ...(d.what.startsWith('coral-') || ['pot', 'grass', 'carpet'].includes(d.what) ? [el('input', { type: 'color', value: d.color ?? '#6aa832', title: t('Colour'), ariaLabel: t('Colour'), onchange: (e) => on((x) => { x.color = e.target.value; }) })] : []),
      icon('Remove', { onclick: () => { const i = chosen; choose(-1); change((x) => { x.decor.splice(i, 1); }); } }), icon('Done', { onclick: () => choose(-1) }));
  }

  const PAGES = {
    Tanks: () => [
      title('Your tanks'), el('div', { className: 'stock wide' }, ...all.list.map((x) => { const card = el('button', { type: 'button', className: 'item tank', ariaPressed: String(x.id === all.now), onclick: () => open(x.id) }, x.pic?.startsWith('data:image/jpeg') ? el('img', { src: x.pic, alt: '' }) : el('i'), el('span', { textContent: t(x.name) })); return card; })),
      field('Name', el('input', { type: 'text', maxLength: 40, value: t(current(all).name), onchange: (e) => { current(all).name = e.target.value.trim() || 'My tank'; keep(); draw(); } })),
      chips(button('Copy', () => add(current(all).name, tank())), button('Share link', share), button('Delete', () => { const x = current(all); if (!confirm(t('Delete "{0}"?', t(x.name)))) return; all.list = all.list.filter((k) => k !== x); if (!all.list.length) all.list.push(entry('Reef', structuredClone(STARTS.Reef))); open(all.list[0].id); })),
      title('New tank'), chips(button('Surprise me', () => add('My tank', surprise()), { className: 'hot' }), ...Object.entries(STARTS).map(([k, v]) => button(k, () => add(k, v)))),
      title('Ready scenes'), chips(...Object.entries(HABITATS).filter(([k]) => k !== 'none').map(([k, label]) => button(label, () => add(label, k))))],
    Fish: () => {
      const mine = tank().fish ?? [], card = ([label, colour, f]) => {
        const i = mine.findIndex((x) => same(x, f)), n = i < 0 ? 0 : mine[i].count ?? 1, face = el('canvas', { width: 176, height: 104 }); pictures?.(f, face);
        const more = () => { if (i < 0 && mine.length >= 12) return say(t('At most 12 kinds of fish.')); change((x) => { if (i < 0) (x.fish ??= []).push({ ...structuredClone(f), count: 1 }); else x.fish[i].count = Math.min(30, n + 1); }); };
        return el('div', { className: `item${n ? ' in' : ''}` }, el('button', { type: 'button', className: 'face', ariaLabel: t('More: {0}', t(label)), onclick: more }, face, el('span', { textContent: t(label) })),
          el('div', { className: 'count' }, el('button', { type: 'button', textContent: '−', disabled: !n, ariaLabel: t('Fewer: {0}', t(label)), onclick: () => change((x) => { if (n > 1) x.fish[i].count = n - 1; else x.fish.splice(i, 1); }) }), el('b', { textContent: n }), el('button', { type: 'button', textContent: '+', disabled: n >= 30, ariaLabel: t('More: {0}', t(label)), onclick: more })));
      };
      // Freshwater tanks see their fish first.
      const groups = [['Sea', FISH.filter(([l]) => !FRESH.has(l))], ['Fresh water', FISH.filter(([l]) => FRESH.has(l))]]; if (mine[0] && FISH.some(([l, , f]) => FRESH.has(l) && same(f, mine[0]))) groups.reverse();
      return groups.flatMap(([name, list]) => [title(name), el('div', { className: 'stock' }, ...list.map(card))]);
    },
    Decor: () => {
      const put = ([label, what, cm, color]) => button(label, () => { const n = tank().decor?.length ?? 0; if (n >= 40) return say(t('At most 40 objects.')); change((x) => { (x.decor ??= []).push({ what, at: [Math.round(Math.sin(n * 2.4) * 60) / 100, Math.round(Math.cos(n * 1.7) * 40) / 100], ...(what === 'carpet' ? { spread_cm: 40 } : { cm }), ...(color && { color }) }); }); choose(n); }, color ? { style: `--dot:${color}`, className: 'dot' } : {});
      const corals = DECOR.filter((d) => d[1].startsWith('coral-')), plants = DECOR.filter((d) => ['grass', 'carpet', 'broadleaf', 'leafy', 'fern'].includes(d[1]));
      return [el('p', { textContent: t('Touch something to add it, then drag it in the tank.') }), title('Rocks and wood'), chips(...DECOR.filter((d) => !corals.includes(d) && !plants.includes(d)).map(put)), title('Corals'), chips(...corals.map(put)), title('Plants'), chips(...plants.map(put))];
    },
    Water: () => { const x = tank(); return [options([['clear', 'Clear'], ['green', 'Green'], ['tea', 'Amber water']], x.water ?? 'clear', (k) => change((y) => { y.water = k; })), colour('Background', x.back ?? '#0a2a50', (v) => change((y) => { y.back = v; })), colour('Sand', x.ground?.color ?? '#d8c8a0', (v) => change((y) => { y.ground = { ...y.ground, color: v }; })),
      field('Tank width', el('input', { type: 'range', min: 40, max: 240, step: 10, value: x.width_cm ?? 100, onchange: (e) => change((y) => { y.width_cm = Number(e.target.value); }) }))]; },
    Show: () => [chips(...(window.Android ? [button('Set as wallpaper', () => window.Android.wallpaper(), { className: 'hot' })] : []), ...(windows ? [button('Set as screensaver', () => windows.postMessage('screensaver'), { className: 'hot' })] : []), button('Full screen', rest, window.Android || windows ? {} : { className: 'hot' })), el('p', { textContent: t('Touch a fish and it darts away. Touch the surface and food falls. Two fingers, or the wheel, bring you closer.') }),
      title('View'), options([['inside', 'In the water'], ['room', 'In front of the tank']], all.view, (k) => { all.view = k; keep(); draw(); }),
      title('Light'), options([['clock', 'Follows the hour'], ['day', 'Day'], ['sunset', 'Sunset'], ['blue', 'Reef blue'], ['moon', 'Moonlight']].filter(([k]) => k in LIGHTS), all.light, (k) => { all.light = k; keep(); draw(); }),
      el('label', { className: 'field' }, el('span', { textContent: t('A different tank every day') }), el('input', { type: 'checkbox', checked: all.turn, onchange: (e) => { all.turn = e.target.checked; keep(); } }))]
  };
  function draw() {
    const top = panel.scrollTop, was = panel.dataset.tab, fixed = typeof tank() === 'string' && ['Fish', 'Decor', 'Water'].includes(tab);
    tabs.replaceChildren(...Object.keys(PAGES).map((k) => { const b = icon(k, { onclick: () => { tab = k; draw(); } }); b.append(t(k)); if (k === tab) b.setAttribute('aria-current', 'page'); return b; }), icon('Undo', { disabled: !undo.length, className: 'undo', onclick: back }));
    panel.replaceChildren(...(fixed ? [el('p', { textContent: t('This ready scene cannot be changed. Make a new tank to choose its fish and decor.') })] : PAGES[tab]())); panel.dataset.tab = tab; panel.scrollTop = was === tab ? top : 0;
  }
  async function share() {
    const link = `${SITE}#tank=${toLink(t(current(all).name), tank())}`;
    try { await navigator.clipboard.writeText(link); say(t('Link copied.')); } catch { prompt(t('Share link'), link); }
  }

  // Only the tank, awake. The cross comes back at every touch: a tap belongs to the fish.
  async function rest() {
    choose(-1); calm = true; root.classList.add('calm'); view?.setInside(all.view === 'inside'); fit(); peek(); window.Android?.calm(true);
    await document.documentElement.requestFullscreen?.().catch(() => {}); try { lock = await navigator.wakeLock?.request('screen'); } catch { /* the phone decides */ }
  }
  function peek() { root.classList.add('peek'); clearTimeout(hide); hide = setTimeout(() => root.classList.remove('peek'), 2500); }
  function wake() { if (!calm) return; calm = false; window.Android?.calm(false); root.classList.remove('calm', 'peek'); lock?.release(); lock = null; if (document.fullscreenElement) document.exitFullscreen(); view?.setInside(false); fit(); }
  window.tankBack = () => { const was = calm; wake(); return was; };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) wake(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') wake(); }); addEventListener('resize', fit);

  // Pressed on a thing: it follows the finger. Anywhere else the tank turns, and a short tap is for the fish.
  let hold = null;
  root.addEventListener('pointerdown', (e) => {
    if (e.target !== canvas) return; if (!e.isPrimary) { finish(); return; } // a second finger is a pinch: what was held stays where it is
    if (calm) peek();
    const i = calm || typeof tank() === 'string' ? -1 : view?.pick(e.clientX, e.clientY) ?? -1; hold = { i, x: e.clientX, y: e.clientY, at: tank().decor?.[i]?.at, to: null, far: false };
    if (i >= 0) { view.turning(false); canvas.setPointerCapture(e.pointerId); }
  }, true);
  root.addEventListener('pointermove', (e) => {
    if (calm && e.pointerType === 'mouse') peek(); if (!hold || !e.isPrimary) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y; if (!hold.far && Math.hypot(dx, dy) < 6) return;
    if (!hold.far && hold.i >= 0) choose(hold.i); hold.far = true; if (hold.i >= 0) hold.to = view.move(hold.i, hold.at, dx, dy);
  });
  function finish() { const was = hold; hold = null; view?.turning(true); if (was?.to) change((x) => { x.decor[was.i].at = was.to; }, { again: false }); return was; }
  const drop = (e) => {
    if (!hold || !e.isPrimary) return; const { i, to, far } = finish();
    if (!to) { if (!far && e.type === 'pointerup') { if (i >= 0) choose(i === chosen ? -1 : i); else { choose(-1); view?.touch(e.clientX, e.clientY); } } }
  };
  root.addEventListener('pointerup', drop); root.addEventListener('pointercancel', drop);

  function arrive() {
    if (!location.hash.startsWith('#tank=')) return; const got = fromLink(location.hash.slice(6)); history.replaceState(null, '', location.pathname);
    if (got) { add(got.name, got.tank); tab = 'Tanks'; draw(); } else say(t('This link holds no tank.'));
  }
  addEventListener('hashchange', arrive); draw(); arrive();
  try {
    const { createHabitat, portrait } = await import(`${scenes}habitat.js`); pictures = portrait;
    view = createHabitat(canvas, { base: scenes, still: matchMedia('(prefers-reduced-motion: reduce)').matches, drift: true }); view.setLamps(LAMPS); fit(); paint(); draw(); let last = 0;
    requestAnimationFrame(function frame(now) { requestAnimationFrame(frame); if (document.hidden || now - last < 30) return; last = now; view.set(lightAt(all.light)); view.render(now / 1000); });
  } catch { say(t('This device cannot draw the 3D view.')); }
}
