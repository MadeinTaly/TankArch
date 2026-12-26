// The light over the tank. White enough to tell the fish by their colours, blue when it gets late.
export const LAMPS = [{ id: 'white', role: 'light', cct_k: 7000 }, { id: 'blue', role: 'light', peak_nm: 460 }];
const DAY = { rgb: [0.78, 0.9, 1], level: 0.95, glow: 0.25, white: 0.9, blue: 0.6 };
const DUSK = { rgb: [1, 0.62, 0.42], level: 0.6, glow: 0.1, white: 0.35, blue: 0.05 };
const REEF = { rgb: [0.34, 0.5, 1], level: 0.85, glow: 0.7, white: 0.15, blue: 1 };
const MOON = { rgb: [0.3, 0.48, 1], level: 0.34, glow: 0.45, white: 0, blue: 0.12 };
const HOURS = [[0, MOON], [6, MOON], [7.5, DUSK], [9.5, DAY], [17, DAY], [19, DUSK], [20.5, REEF], [22, REEF], [23, MOON], [24, MOON]];
export const LIGHTS = { clock: null, day: DAY, sunset: DUSK, blue: REEF, moon: MOON };

const mix = (a, b, k) => { const at = (x, y) => x + (y - x) * k; return { ...Object.fromEntries(['level', 'glow', 'white', 'blue'].map((n) => [n, at(a[n], b[n])])), rgb: a.rgb.map((v, i) => at(v, b.rgb[i])) }; };
export function lightAt(mode, date = new Date()) {
  const h = date.getHours() + Math.floor(date.getMinutes() / 5) / 12, i = HOURS.findIndex(([at]) => at > h), [a, b] = [HOURS[i - 1], HOURS[i]];
  const { rgb, level, glow, white, blue } = LIGHTS[mode] ?? mix(a[1], b[1], (h - a[0]) / (b[0] - a[0]));
  return { lamp: true, rgb: rgb.map((v) => v * level), level, glow, levels: { white, blue }, effect: 'none', flash: 0, warm: 0, mist: false, fog: false };
}
