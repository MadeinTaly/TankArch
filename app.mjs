import { lang } from './words.mjs';
import { editor } from './editor.mjs';
import { LAMPS, lightAt } from './light.mjs';
import { load, shown } from './tanks.mjs';

document.documentElement.lang = lang;
const scenes = new URL('scene/', location.href).href;
// #wallpaper: behind the icons of a phone. #screensaver: on Windows. Without either, the editor.
const mode = location.hash.slice(1);
if (mode === 'wallpaper' || mode === 'screensaver') show(mode === 'wallpaper' ? 48 : 30); else editor(scenes);

async function show(gap) {
  const canvas = document.createElement('canvas'); canvas.className = 'show'; document.body.replaceChildren(canvas);
  const { createHabitat } = await import(`${scenes}habitat.js`); let all = load(), last = 0;
  const view = createHabitat(canvas, { base: scenes, inside: all.view === 'inside', drift: true });
  const paint = () => { all = load(); view.setInside(all.view === 'inside'); view.setHabitat(shown(all).tank).catch(() => {}); };
  view.setLamps(LAMPS); view.resize(); paint(); addEventListener('resize', () => view.resize()); setInterval(() => { if (all.turn && !window.tankPaused) paint(); }, 60000);
  // Called by the Android wallpaper, whose page gets no touches of its own.
  window.tankChanged = () => { if (!window.tankPaused) paint(); }; window.tankTouch = view.touch; window.tankLook = view.look;
  canvas.addEventListener('click', (e) => view.touch(e.clientX, e.clientY));
  requestAnimationFrame(function frame(now) { requestAnimationFrame(frame); if (window.tankPaused || document.hidden || now - last < gap) return; last = now; view.set(lightAt(all.light)); view.render(now / 1000); });
}
