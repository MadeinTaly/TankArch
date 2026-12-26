import { STARTS, studio } from 'heliarch/app/studio.mjs';
import profile from 'heliarch/profiles/reef-simple.yaml';
import { createDevice } from 'heliarch/tools/device.mjs';
import { lang, t } from 'heliarch/web/i18n.mjs';
import { habitatState } from 'heliarch/web/state.mjs';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const read = () => { try { return JSON.parse(localStorage.getItem('tank')); } catch { return null; } };
const save = (tank) => { try { localStorage.setItem('tank', JSON.stringify(tank)); return true; } catch { return false; } };
const noon = createDevice(profile, { now: () => new Date(2026, 5, 1, 14, 0) }), device = noon.request('GET', '/api/device'), { fields } = noon.request('GET', '/api/state');
const lamps = device.fields.filter((f) => f.access === 'rw' && f.role === 'light'), outputs = lamps;
document.documentElement.lang = lang;
const light = () => habitatState(outputs, fields, {}), scenes = new URL('scene/', location.href).href;
if (location.hash === '#wallpaper') wallpaper(); else editor();

function editor() {
  const kept = read(), start = kept ?? STARTS.Reef;
  const box = studio({ el, t, scenes, lamps, tank: typeof start === 'object' ? start : null, start, light, save, choose: save });
  box.addEventListener('close', editor);
  // Only inside the Android app. The panel is redrawn at every change, so the button stays outside it.
  if (window.Android) box.append(el('button', { type: 'button', textContent: lang === 'it' ? 'Usa come sfondo' : 'Set as wallpaper', style: 'position:absolute;top:1rem;left:1rem;min-height:2.75rem;padding:0 1.1rem;border:0;border-radius:999px;background:var(--accent);color:#1c1204', onclick: () => window.Android.wallpaper() }));
}

// The Android wallpaper: only the tank last saved, 20 frames a second, none while it is covered.
async function wallpaper() {
  const canvas = el('canvas', { style: 'position:fixed;inset:0;width:100vw;height:100vh' }); document.body.replaceChildren(canvas);
  const { createHabitat } = await import(`${scenes}habitat.js`), view = createHabitat(canvas, { base: scenes }), show = () => view.setHabitat(read() ?? STARTS.Reef).catch(() => {});
  view.setLamps(lamps); show(); view.resize(); addEventListener('resize', () => view.resize()); let last = 0;
  window.tankChanged = () => { if (!window.tankPaused) show(); };
  requestAnimationFrame(function frame(now) { requestAnimationFrame(frame); if (window.tankPaused || document.hidden || now - last < 48) return; last = now; view.set(light()); view.render(now / 1000); });
}
