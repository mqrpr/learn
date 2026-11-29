// Ama, Lexicommons' character since the black-and-white redesign (29 Nov 2026): a lowercase "a" with a face in its bowl, in the theme's
// own ink (--ink-1 on --canvas), never a hue. It replaces Tinta (rig/inkdrop/tinta.js) behind the same contract, so character.js and every
// place that shows the character keep working: tinta({ palette, size, ground }) → { idle, right, wrong, loading, heart, …every named state,
// say, pointing, poke, hopTo }, each held state { loop: true, frame(t, T, gaze), still() } and each reaction { dur, frame(t, T, speak), still() }.
// Every frame is a pure function of time. VIEW is Tinta's, so every place keeps its box: the feet at (0, 0), the letter above them.

export const VIEW = [-64, -124, 128, 130];
export const VIEW_LOADING = [-64, -124, 164, 130];
export const STATES = ["idle", "right", "wrong", "loading", "heart"];
export const detailFor = () => ({ detail: 2, points: 120, compact: true });

const TAU = Math.PI * 2;
const f = (n) => (Math.round(n * 100) / 100).toString();
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const ease = (u) => 1 - (1 - clamp01(u)) ** 3;
const bump = (u) => Math.sin(Math.PI * clamp01(u));

/** The theme's ink and ground: read off the page where there is one, else by the palette's name (a still drawn in Node). */
export function colorsOf(palette) {
  const light = palette === "light" || palette === "mono-light";
  if (typeof document !== "undefined" && typeof getComputedStyle === "function" && typeof palette !== "string") {
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue("--ink-1").trim(), ground = css.getPropertyValue("--canvas").trim();
    if (ink && ground) return { ink, ground };
  }
  return light ? { ink: "#0A0A0A", ground: "#FFFFFF" } : { ink: "#F5F5F5", ground: "#000000" };
}

// Blinks: a quick shut every few seconds, never in step with another Ama (seeded by nothing but time: they're only decoration).
const blinkAt = (T) => {
  const u = (T % 4.3) / 4.3;
  return u > 0.955 ? 1 : 0;
};

/**
 * One drawing of Ama. pose: x, y (feet, VIEW units, y up as negative), rot (degrees, about the feet), sx, sy (squash about the feet),
 * eyes ("open" | "happy" | "shut" | "sad" | "wide" | "half"), mouth ("smile" | "open" | "o" | "flat" | "frown" | "grin"), look [-1..1, -1..1],
 * open (0..1, the mouth's opening while speaking), extra (markup drawn in VIEW units, after the letter, in the ink), behind (the same, before it).
 */
export function drawAma(pose, C) {
  const { x = 0, y = 0, rot = 0, sx = 1, sy = 1, eyes = "open", mouth = "smile", look = [0, 0], open = 0, extra = "", behind = "", front = "" } = pose;
  const ink = C.ink, bg = C.ground;
  const lx = look[0] * 2.2, ly = -look[1] * 1.6;
  // The face, in the glyph's own units (a 120 grid, the bowl's centre at 56, 66).
  const eye = (cx) => {
    const ex = cx + lx, ey = 62 + ly;
    switch (eyes) {
      case "happy": return `<path d="M${f(ex - 5)} ${f(ey + 1.5)}q5-6.5 10 0" fill="none" stroke="${bg}" stroke-width="3.6" stroke-linecap="round"/>`;
      case "shut": return `<path d="M${f(ex - 5)} ${f(ey + 1)}h10" stroke="${bg}" stroke-width="3.4" stroke-linecap="round"/>`;
      case "half": return `<path d="M${f(ex - 5)} ${f(ey)}a5 4 0 0 0 10 0z" fill="${bg}"/>`;
      // A worried brow, its inner end raised, over a smaller eye.
      case "sad": return `<circle cx="${f(ex)}" cy="${f(ey + 2)}" r="4" fill="${bg}"/><path d="M${f(ex - 5)} ${f(ey - (cx < 56 ? 5 : 8))}L${f(ex + 5)} ${f(ey - (cx < 56 ? 8 : 5))}" stroke="${bg}" stroke-width="2.6" stroke-linecap="round"/>`;
      case "wide": return `<circle cx="${f(ex)}" cy="${f(ey)}" r="5.6" fill="${bg}"/><circle cx="${f(ex + 1.5)}" cy="${f(ey - 1.5)}" r="1.6" fill="${ink}"/>`;
      default: return `<circle cx="${f(ex)}" cy="${f(ey)}" r="4.5" fill="${bg}"/>`;
    }
  };
  const mx = 56 + lx * 0.6, my = 74 + ly * 0.6;
  let m;
  if (open > 0.05) m = `<ellipse cx="${f(mx)}" cy="${f(my + 1)}" rx="${f(3.5 + open * 2)}" ry="${f(1.5 + open * 4.5)}" fill="${bg}"/>`;
  else switch (mouth) {
    case "open": m = `<path d="M${f(mx - 8)} ${f(my - 2)}h16q-1 10-8 10t-8-10z" fill="${bg}"/>`; break;
    case "grin": m = `<path d="M${f(mx - 8)} ${f(my - 1.5)}q8 8 16 0z" fill="${bg}"/>`; break;
    case "o": m = `<ellipse cx="${f(mx)}" cy="${f(my + 1)}" rx="3.4" ry="4.2" fill="${bg}"/>`; break;
    case "flat": m = `<path d="M${f(mx - 5)} ${f(my + 1)}h10" stroke="${bg}" stroke-width="3.4" stroke-linecap="round"/>`; break;
    case "frown": m = `<path d="M${f(mx - 6)} ${f(my + 4)}q6-5 12 0" fill="none" stroke="${bg}" stroke-width="3.4" stroke-linecap="round"/>`; break;
    default: m = `<path d="M${f(mx - 6)} ${f(my)}q6 5 12 0" fill="none" stroke="${bg}" stroke-width="3.4" stroke-linecap="round"/>`;
  }
  const glyph =
    `<path d="M82 34v58" stroke="${ink}" stroke-width="16" stroke-linecap="round"/>` +
    `<circle cx="56" cy="66" r="28" fill="${ink}"/>` +
    `<path d="M40 26q22-12 42 8" stroke="${ink}" stroke-width="16" fill="none" stroke-linecap="round"/>` +
    eye(48) + eye(64) + m;
  // The glyph's feet (61, 100 on its grid) at the origin, 1.35 times its grid.
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(sx)} ${f(sy)})">${behind}<g transform="translate(-82.35 -135) scale(1.35)">${glyph}</g>${front}</g>${extra}`;
}

// Props, in VIEW units, in the ink.
const sparkle = (x, y, s, ink) => `<path d="M${f(x)} ${f(y - 7 * s)}l${f(2 * s)} ${f(5 * s)} ${f(5 * s)} ${f(2 * s)}-${f(5 * s)} ${f(2 * s)}-${f(2 * s)} ${f(5 * s)}-${f(2 * s)}-${f(5 * s)}-${f(5 * s)}-${f(2 * s)} ${f(5 * s)}-${f(2 * s)}z" fill="${ink}"/>`;
const heart = (x, y, s, ink) => `<path d="M${f(x)} ${f(y + 8 * s)}c-${f(10 * s)}-${f(7 * s)}-${f(12 * s)}-${f(12 * s)}-${f(8 * s)}-${f(16 * s)}c${f(3 * s)}-${f(3 * s)} ${f(7 * s)}-${f(2 * s)} ${f(8 * s)} ${f(1 * s)}c${f(1 * s)}-${f(3 * s)} ${f(5 * s)}-${f(4 * s)} ${f(8 * s)}-${f(1 * s)}c${f(4 * s)} ${f(4 * s)} ${f(2 * s)} ${f(9 * s)}-${f(8 * s)} ${f(16 * s)}z" fill="${ink}"/>`;
const zees = (t, ink) => [0, 1].map((i) => {
  const u = ((t * 0.45 + i * 0.5) % 1);
  const s = 0.7 + i * 0.25;
  return `<text x="${f(40 + u * 10 + i * 8)}" y="${f(-104 - u * 16)}" font-size="${f(16 * s)}" font-weight="700" font-family="sans-serif" fill="${ink}" opacity="${f(bump(u))}">z</text>`;
}).join("");
const page = (ink, bg) => `<g transform="translate(34 -74) rotate(8)"><rect x="0" y="0" width="30" height="38" rx="3" fill="${ink}"/><path d="M6 9h18M6 16h18M6 23h12" stroke="${bg}" stroke-width="2.6" stroke-linecap="round"/></g>`;
const box = (ink, bg) => `<path d="M-54 -34l-6 -10h120l-6 10" fill="${bg}" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/><rect x="-50" y="-34" width="100" height="34" rx="5" fill="${bg}" stroke="${ink}" stroke-width="5"/>`;
const question = (ink) => `<text x="40" y="-100" font-size="30" font-weight="800" font-family="sans-serif" fill="${ink}">?</text>`;
const unplugged = (ink) => `<g transform="translate(16 -10)"><path d="M30 -100h20a8 8 0 0 0 0-16 12 12 0 0 0-22-2 7 7 0 0 0 2 18z" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/><path d="M28 -124l28 30" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/></g>`;
const pencil = (t, ink) => {
  const a = Math.sin(t * 9) * 4;
  return `<g transform="translate(${f(64 + a)} -14) rotate(25)"><rect x="-4" y="-34" width="8" height="28" rx="2" fill="${ink}"/><path d="M-4 -6l4 8 4-8z" fill="${ink}"/></g><path d="M50 -2q7 -7 14 0t14 0" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`;
};
const lens = (t, ink) => `<g transform="translate(${f(60 + Math.sin(t * 1.6) * 3)} -48)"><circle r="12" fill="none" stroke="${ink}" stroke-width="4"/><path d="M8 9l9 10" stroke="${ink}" stroke-width="5" stroke-linecap="round"/></g>`;
const dots = (t, ink) => [0, 1, 2].map((i) => {
  const u = ((t / 1.2 - i * 0.18) % 1 + 1) % 1;
  return `<circle cx="${f(58 + i * 14)}" cy="-14" r="4.5" fill="${ink}" opacity="${f(0.25 + 0.75 * bump(u))}"/>`;
}).join("");

export function tinta({ palette = "dark" } = {}) {
  const C = colorsOf(palette);
  const draw = (p) => drawAma(p, C);
  // Breathing, about the feet: a soft squash every 2.6 s, a little sway.
  const breath = (T) => ({ sy: 1 + 0.018 * Math.sin((T / 2.6) * TAU), sx: 1 - 0.01 * Math.sin((T / 2.6) * TAU), rot: 1.2 * Math.sin((T / 3.9) * TAU) });
  const living = (T, extra = {}) => ({ ...breath(T), eyes: blinkAt(T) ? "shut" : "open", ...extra });
  const held = (frame, still) => ({ loop: true, frame, still });
  const reaction = (dur, frame, still) => ({ dur, frame: (t, T = t, speak = null) => frame(t, T, speak), still });
  const mouthOf = (speak) => (speak ? { open: Math.min(1, Math.abs(speak.open ?? speak.jaw ?? 0.6)) } : {});

  // Its glances, every 7.3 s: left, then right, unless something holds its eyes (a gaze, blended by its weight).
  const glance = (T) => {
    const u = T % 7.3;
    return u > 2.2 && u < 3.4 ? [-0.7, 0.1] : u > 3.6 && u < 4.6 ? [0.55, 0] : [0, 0];
  };
  const idleFrame = (t, gaze) => {
    let look = glance(t);
    if (gaze?.weight > 0) look = [look[0] + (gaze.look[0] - look[0]) * gaze.weight, look[1] + (gaze.look[1] - look[1]) * gaze.weight];
    return draw(living(t, { look }));
  };
  const idle = { loop: true, at: (T) => draw(living(T)), frame: (t, T, gaze) => idleFrame(T ?? t, gaze), still: () => draw({}) };

  const states = {
    idle,
    right: reaction(2.8, (t, T, speak) => {
      const hop = bump(t / 0.55) * 16;
      return draw({ y: -hop, sy: t < 0.08 ? 0.9 : 1, rot: -6 * bump(t / 1.2), eyes: "happy", mouth: "open", ...mouthOf(speak), extra: sparkle(46, -112, ease(t / 0.4) * (1 - clamp01((t - 2) / 0.8)), C.ink) });
    }, () => draw({ eyes: "happy", mouth: "open", extra: sparkle(46, -112, 1, C.ink) })),
    wrong: reaction(3, (t, T, speak) => draw({ rot: 9 * ease(t / 0.4) * (1 - clamp01((t - 2.2) / 0.8)), eyes: "sad", mouth: "frown", ...mouthOf(speak) }), () => draw({ rot: 9, eyes: "sad", mouth: "frown" })),
    loading: { loop: true, dur: 3.6, frame: (t, T = t) => draw({ ...breath(T), rot: 4, look: [0.7, -0.4], extra: dots(T, C.ink) }), still: () => draw({ rot: 4, look: [0.7, -0.4], extra: dots(0.6, C.ink) }) },
    heart: reaction(3.4, (t, T, speak) => draw({ eyes: "happy", mouth: "smile", ...mouthOf(speak), rot: -4 * bump(t / 1.5), extra: heart(40, -104 - ease(t / 1.2) * 10, ease(t / 0.5), C.ink) }), () => draw({ eyes: "happy", extra: heart(40, -110, 1, C.ink) })),
    wave: reaction(2.4, (t) => draw({ rot: 10 * Math.sin(t * 7) * (1 - clamp01(t / 2.4)), eyes: "happy", mouth: "grin" }), () => draw({ rot: 8, eyes: "happy", mouth: "grin" })),
    catch: reaction(2.3, (t) => draw({ y: -bump(t / 0.5) * 12, eyes: t < 0.6 ? "wide" : "happy", mouth: t < 0.6 ? "o" : "grin" }), () => draw({ eyes: "happy", mouth: "grin" })),
    lounge: held((t, T = t) => draw({ ...breath(T), rot: -14, eyes: blinkAt(T) ? "shut" : "half", mouth: "smile" }), () => draw({ rot: -14, eyes: "half" })),
    sleepy: held((t, T = t) => draw({ ...breath(T), rot: 6, eyes: "shut", mouth: "flat", extra: zees(T, C.ink) }), () => draw({ rot: 6, eyes: "shut", mouth: "flat", extra: zees(0.4, C.ink) })),
    doze: held((t, T = t) => draw({ ...breath(T), rot: 8, eyes: "shut", mouth: "o", extra: zees(T, C.ink) }), () => draw({ rot: 8, eyes: "shut", mouth: "o", extra: zees(0.4, C.ink) })),
    rest: { loop: true, at: (T) => draw({ ...breath(T), eyes: "shut" }), frame: (t, T = t) => draw({ ...breath(T), eyes: "shut", mouth: "smile" }), still: () => draw({ eyes: "shut" }) },
    mended: { loop: true, at: (T) => draw({ ...breath(T), eyes: "happy" }), frame: (t, T = t) => draw({ ...breath(T), eyes: "happy", mouth: "smile" }), still: () => draw({ eyes: "happy" }) },
    page: held((t, T = t) => draw({ ...living(T), look: [0.8, 0.2], extra: page(C.ink, C.ground) }), () => draw({ look: [0.8, 0.2], extra: page(C.ink, C.ground) })),
    box: held((t, T = t) => draw({ y: 2 * Math.sin(T * 1.8), ...living(T), look: [0, 0.3], extra: box(C.ink, C.ground) }), () => draw({ look: [0, 0.3], extra: box(C.ink, C.ground) })),
    shrug: held((t, T = t) => draw({ ...living(T), rot: 7 * Math.sin(T * 0.9), mouth: "flat", extra: question(C.ink) }), () => draw({ rot: 6, mouth: "flat", extra: question(C.ink) })),
    off: held((t, T = t) => draw({ ...breath(T), eyes: blinkAt(T) ? "shut" : "half", mouth: "flat", extra: unplugged(C.ink) }), () => draw({ eyes: "half", mouth: "flat", extra: unplugged(C.ink) })),
    ready: { loop: true, at: (T) => draw(living(T, { rot: -3 })), frame: (t, T = t) => draw(living(T, { rot: -3, look: [0.2, 0.1] })), still: () => draw({ rot: -3 }) },
    counted: { loop: true, at: (T) => draw({ ...breath(T), eyes: "happy" }), frame: (t, T = t) => draw({ ...breath(T), eyes: "happy", mouth: "grin" }), still: () => draw({ eyes: "happy", mouth: "grin" }) },
    beside: { loop: true, at: (T) => draw(living(T, { look: [-0.6, 0] })), frame: (t, T = t) => draw(living(T, { look: [-0.6, 0.05] })), still: () => draw({ look: [-0.6, 0] }) },
    peek: held((t, T = t) => draw({ ...living(T), rot: 14, look: [0.6, 0.2] }), () => draw({ rot: 14, look: [0.6, 0.2] })),
    scribble: held((t, T = t) => draw({ ...breath(T), rot: 4, look: [0.7, -0.5], mouth: "flat", extra: pencil(T, C.ink) }), () => draw({ rot: 4, look: [0.7, -0.5], extra: pencil(0, C.ink) })),
    writing: held((t, T = t) => draw({ ...breath(T), rot: 4, look: [0.7, -0.5], extra: pencil(T, C.ink) }), () => draw({ rot: 4, look: [0.7, -0.5], extra: pencil(0, C.ink) })),
    lookup: held((t, T = t) => draw({ ...living(T), look: [0.8, 0.2], extra: lens(T, C.ink) }), () => draw({ look: [0.8, 0.2], extra: lens(0, C.ink) })),
    present: held((t, T = t) => draw({ ...living(T), rot: -5, eyes: "happy", mouth: "grin", extra: sparkle(44, -110, 0.8 + 0.2 * Math.sin(T * 3), C.ink) }), () => draw({ rot: -5, eyes: "happy", mouth: "grin", extra: sparkle(44, -110, 1, C.ink) })),
  };

  /** Speaking: idle's breath and sway, facing you, the mouth opened by the sound's loudness (0–1). */
  const say = (T, { loud = 0 } = {}) => draw({ ...breath(T), sy: breath(T).sy + loud * 0.03, open: clamp01(loud * 1.4) });
  /** Pointing at n clues in turn: its eyes on each, 1.1 s apart, then back at you. */
  const pointing = (n) => ({
    dur: n * 1.1 + 0.6,
    frame: (t, T = t, { targets = [] } = {}) => {
      const i = Math.min(n - 1, Math.floor(t / 1.1));
      const target = t < n * 1.1 ? targets[i] : null;
      const look = target ? [Math.max(-1, Math.min(1, target[0] / 80)), Math.max(-1, Math.min(1, -(target[1] + 60) / 80))] : [0, 0];
      return draw({ ...breath(T), look, rot: look[0] * 6 });
    },
  });
  return { ...states, say, pointing, poke: () => null, hopTo };
  /** Study's strip: the hop from the stop it stood on to your new place (an act for perform(); study/strip-hop.js hands it the go). */
  function hopTo() {
    const TAKEOFF = 0.24, AIR = 0.46, DUR = TAKEOFF + AIR + 0.9;
    return {
      name: "hop-to",
      dur: Infinity,
      exit: 0,
      durFor: (data) => (Number.isFinite(data?.go) ? data.go + DUR : Infinity),
      frame(at, T = at, { rects = [], data = null } = {}) {
        const t = Number.isFinite(data?.go) ? Math.max(0, at - data.go) : 0;
        const box = rects?.[0] ?? null;
        const from = box ? (box[0] + box[2]) / 2 : 0;
        const u = clamp01((t - TAKEOFF) / AIR);
        const up = bump(u) * (18 + Math.min(22, Math.abs(from) * 0.14));
        const crouch = t < TAKEOFF ? 1 - 0.12 * bump(t / TAKEOFF) : t > TAKEOFF + AIR && t < TAKEOFF + AIR + 0.3 ? 1 - 0.1 * bump((t - TAKEOFF - AIR) / 0.3) : 1;
        return draw({ ...breath(T), x: from * (1 - u), y: -up, sy: crouch, rot: Math.sign(-from) * 8 * bump(u), eyes: u > 0 && u < 1 ? "happy" : "open" });
      },
    };
  }
}

/** A state's designed still as a whole SVG document, `size` px tall (the milestone share card draws it into its canvas). */
export function stillSvg(state = "idle", { palette = "dark", size = 400 } = {}) {
  const t = tinta({ palette });
  const view = state === "loading" ? VIEW_LOADING : VIEW;
  const w = Math.round((size * view[2]) / view[3]);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${size}" viewBox="${view.join(" ")}">${(t[state] ?? t.idle).still()}</svg>`;
}
