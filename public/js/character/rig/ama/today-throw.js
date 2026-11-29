// Today's throw, Ama's (in place of rig/inkdrop/today-throw.js, same contract): on the day's first finished thing, Ama flicks a round dot
// of ink into today's square (rects[0], VIEW units, y down), which marks the day, then settles into `into` (a held state with at(T)).
// mark "into": rects[0] is a glass, and the dot falls to its floor and is gone at THROW_IMPACT. The app shows its own square or glass
// from THROW_IMPACT. With no target, a small happy bounce into `into`.
import { colorsOf, drawAma, tinta } from "./ama.js";

export const THROW_RELEASE = 0.8;
export const THROW_FLIGHT = 0.42;
export const THROW_IMPACT = THROW_RELEASE + THROW_FLIGHT;
const DUR = THROW_IMPACT + 1.1;
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const bump = (u) => Math.sin(Math.PI * clamp01(u));
const f = (n) => (Math.round(n * 100) / 100).toString();

export function throwToday({ palette = "dark", into = "counted", mark = "square" } = {}) {
  const C = colorsOf(palette);
  const states = tinta({ palette });
  const target = typeof states[into]?.at === "function" ? states[into] : states.counted;
  return {
    name: "throw", dur: DUR, exit: 0,
    frame(t, T, { rects = [] } = {}) {
      const r = rects[0];
      if (t >= DUR - 0.25) return target.at(T);
      const wind = bump(clamp01(t / THROW_RELEASE) * 0.9);
      const glad = t > THROW_IMPACT;
      let s = drawAma({ y: glad ? -bump((t - THROW_IMPACT) / 0.45) * 14 : 0, rot: -12 * wind + 10 * bump((t - THROW_RELEASE) / 0.3), eyes: glad ? "happy" : "open", mouth: glad ? "grin" : "smile", look: r ? [0.6, -0.2] : [0, 0] }, C);
      if (!r) return s;
      const to = [(r[0] + r[2]) / 2, mark === "into" ? r[3] - 6 : (r[1] + r[3]) / 2];
      const size = Math.max(6, Math.min(r[2] - r[0], r[3] - r[1]) * 0.28);
      if (t < THROW_RELEASE) {
        s += `<circle cx="36" cy="${f(-96 + wind * 6)}" r="${f(size * 0.6 * clamp01(t / 0.3))}" fill="${C.ink}"/>`;
      } else if (t < THROW_IMPACT) {
        const u = (t - THROW_RELEASE) / THROW_FLIGHT, from = [36, -96];
        const x = from[0] + (to[0] - from[0]) * u, y = from[1] + (to[1] - from[1]) * u - bump(u) * 60;
        s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(size * 0.6)}" fill="${C.ink}"/>`;
      } else if (mark !== "into") {
        const u = (t - THROW_IMPACT) / 0.4;
        if (u < 1) s += `<circle cx="${f(to[0])}" cy="${f(to[1])}" r="${f(size * (0.6 + 0.8 * clamp01(u * 2)))}" fill="${C.ink}" opacity="${f(1 - clamp01(u))}"/>`;
      }
      return s;
    },
  };
}
