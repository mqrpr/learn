// Ama's acts in the app, in place of Tinta's (rig/splat/acts.js), with the same contract for character.js perform():
//   make({ palette, size }) → { name, dur, exit, frame(t, T, { rects, data, endedAt }) }, SVG in ama.js's VIEW units (the feet at 0, 0, y down).
//   pour      a download: Ama rides the bar (rects[0]) as it fills, and hops at its far end when it's done.
//   slump     an error: it droops, peeks at Retry (rects[0]), and pulls itself back up with a shake.
//   stamp     "Me too": it flicks a round seal onto the button (rects[0]), which holds and fades.
//   planeOff  sharing: it springs off up and away to the right, and drops back in from the left onto its spot.
//   planeIn   an answer arrived: it drops in from the right onto its spot.
//   shake     a new theme: it shakes itself, then it's glad.
// Pure functions of time, except stamp, which keeps the button's last box (the page may redraw it mid-act).
import { VIEW, colorsOf, drawAma } from "./ama.js";

export { VIEW };
const HALF = 64;
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const span = (t, t0, d) => clamp01((t - t0) / d);
const bump = (u) => Math.sin(Math.PI * clamp01(u));
const inOut = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
const center = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
const f = (n) => (Math.round(n * 100) / 100).toString();
const breath = (T) => ({ sy: 1 + 0.018 * Math.sin((T / 2.6) * Math.PI * 2) });
// Its eyes toward a point, from its face (about 70 units up from its feet).
const lookTo = (from, to) => {
  const dx = to[0] - from[0], dy = -(to[1] - (from[1] - 70)), l = Math.hypot(dx, dy) || 1;
  return [(0.9 * dx) / l, (0.75 * dy) / l];
};
const kit = ({ palette }) => {
  const C = colorsOf(palette);
  return { C, draw: (p) => drawAma(p, C) };
};

export function pour(options) {
  const { draw } = kit(options);
  return {
    name: "pour", dur: Infinity, exit: 1.2,
    frame(t, T, { rects = [], data = null, endedAt = null } = {}) {
      const r = rects[0];
      if (!r) return draw(breath(T));
      const [x0, y0, x1] = r;
      const p = clamp01(Number(data?.progress) || 0);
      const near = x0 + HALF, far = Math.max(near, x1 - HALF);
      const x = near + (far - near) * p;
      const s = endedAt === null ? -1 : t - endedAt;
      const done = s >= 0 && p >= 1;
      const hop = done ? bump(s / 0.5) * 26 : bump((t % 0.6) / 0.6) * 3;
      return draw({ ...breath(T), x, y: y0 - hop, rot: done ? 0 : 4, look: done ? [0, 0] : [0.8, -0.4], eyes: done && s < 1 ? "happy" : "open", mouth: done ? "grin" : "smile" });
    },
  };
}

export function slump(options) {
  const { draw } = kit(options);
  return {
    name: "slump", dur: 3.0, exit: 0,
    frame(t, T, { rects = [] } = {}) {
      const retry = rects[0] ? center(rects[0]) : [140, -40];
      const said = rects[1] ? center(rects[1]) : [-140, -40];
      const down = inOut(span(t, 0.5, 0.35)) * (1 - inOut(span(t, 1.8, 0.35)));
      const shake = t > 2.15 && t < 2.6 ? 8 * Math.sin(2 * Math.PI * 7 * (t - 2.15)) * (1 - span(t, 2.15, 0.45)) : 0;
      const look = t < 0.5 ? lookTo([0, 0], said) : t < 1.8 ? lookTo([0, 0], retry) : [0, 0];
      return draw({ sy: 1 - 0.22 * down, sx: 1 + 0.12 * down, rot: 10 * down + shake, look, eyes: down > 0.3 ? "sad" : "open", mouth: down > 0.3 ? "o" : "smile" });
    },
  };
}

export function stamp(options) {
  const { C, draw } = kit(options);
  let last = null;
  return {
    name: "stamp", dur: 2.9, exit: 0,
    frame(t, T, { rects = [], data = null } = {}) {
      if (rects[0]) last = rects[0];
      else if (!last && Array.isArray(data?.box)) last = data.box;
      if (!last) return draw(breath(T));
      const [x0, y0, , y1] = last, h = y1 - y0;
      const at = [x0 + 0.24 * h, y0 + 0.06 * h], R = 0.22 * h;
      const from = [30, -90];
      const fly = span(t, 0.35, 0.4);
      const flick = bump(span(t, 0.15, 0.35));
      let s = draw({ ...breath(T), rot: -10 * flick, look: lookTo([0, 0], at), eyes: t > 0.8 && t < 2 ? "happy" : "open", mouth: t > 0.8 && t < 2 ? "grin" : "smile" });
      if (t >= 0.35 && t < 0.75) {
        const x = from[0] + (at[0] - from[0]) * fly, y = from[1] + (at[1] - from[1]) * fly - bump(fly) * 40;
        s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R * 0.5)}" fill="${C.ink}"/>`;
      } else if (t >= 0.75) {
        const grow = Math.min(1, span(t, 0.75, 0.15) * 1.2), fade = 1 - span(t, 2.2, 0.6);
        s += `<g opacity="${f(fade)}"><circle cx="${f(at[0])}" cy="${f(at[1])}" r="${f(R * grow)}" fill="${C.ink}"/><path d="M${f(at[0] - R * 0.45)} ${f(at[1])}l${f(R * 0.3)} ${f(R * 0.3)} ${f(R * 0.55)}-${f(R * 0.6)}" fill="none" stroke="${C.ground}" stroke-width="${f(R * 0.18)}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
      }
      return s;
    },
  };
}

export function planeOff(options) {
  const { draw } = kit(options);
  return {
    name: "plane-off", dur: 4.4, exit: 0,
    frame(t, T) {
      let x = 0, y = 0, rot = 0;
      if (t >= 0.4 && t < 1.5) { const e = span(t, 0.4, 1.1) ** 2; x = 460 * e; y = -150 * e; rot = 30 * e; }
      else if (t >= 1.5 && t < 2.4) x = 920;
      else if (t >= 2.4 && t < 3.5) { const e = 1 - (1 - span(t, 2.4, 1.1)) ** 2; x = -460 * (1 - e); y = -110 * (1 - e) ** 2; rot = -20 * (1 - e); }
      const crouch = t < 0.4 ? 0.12 * bump(t / 0.4) : t > 3.5 && t < 3.8 ? 0.12 * bump((t - 3.5) / 0.3) : 0;
      const glad = t > 3.5 && t < 4.3;
      return draw({ ...breath(T), x, y, rot, sy: 1 - crouch, eyes: glad || (t > 0.4 && t < 3.5) ? "happy" : "open", mouth: glad ? "grin" : "smile" });
    },
  };
}

export function planeIn(options) {
  const { draw } = kit(options);
  return {
    name: "plane-in", dur: 2.7, exit: 0,
    frame(t, T) {
      const e = 1 - (1 - span(t, 0, 1.2)) ** 2;
      const land = t > 1.2 && t < 1.5 ? 0.14 * bump((t - 1.2) / 0.3) : 0;
      const glad = t > 1.3 && t < 2.5;
      return draw({ ...breath(T), x: 320 * (1 - e), y: -150 * (1 - e) ** 2, rot: 20 * (1 - e), sy: 1 - land, eyes: glad ? "happy" : "open", mouth: glad ? "grin" : "smile" });
    },
  };
}

export function shake(options) {
  const { draw } = kit(options);
  return {
    name: "shake", dur: 1.8, exit: 0,
    frame(t, T) {
      const a = t < 0.6 ? Math.sin(2 * Math.PI * 7.5 * t) * (1 - span(t, 0, 0.6)) : 0;
      const glad = t >= 0.6 && t < 1.6;
      return draw({ ...breath(T), rot: 12 * a, sx: 1 + 0.06 * Math.abs(a), eyes: glad ? "happy" : t < 0.6 ? "shut" : "open", mouth: glad ? "grin" : "flat" });
    },
  };
}

export const ACTS = { pour, slump, stamp, planeOff, planeIn, shake };
