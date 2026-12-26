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
(function open() {
  const kept = read(), start = kept ?? STARTS.Reef;
  studio({ el, t, scenes: new URL('scene/', location.href).href, lamps, tank: typeof start === 'object' ? start : null, start, light: () => habitatState(outputs, fields, {}), save, choose: save }).addEventListener('close', open);
})();
