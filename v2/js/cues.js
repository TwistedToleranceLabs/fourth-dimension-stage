// The lighting plot. Every scene is a cue: where the two lamps stand, what shape
// their beams are cut to, which words are cut into them, and who is on stage.
import { clamp, mix, ease, span } from './light.js';

const BLOCK = 1, THROUGH = 2;                                   // words in a beam: standing in the way, or let through
const CIRCLE = 0, BOX = 1, RECORD = 2, GLASS = 3;               // beam shapes

const tall = v => v.asp < 0.86;
const drift = (v, a = 1) => v.mx + (Math.sin(v.t * 0.31) + Math.sin(v.t * 0.47 + 1)) * 0.17 * a;

// The strip below a show poster is the dark of the orchestra pit, where the words go.
const poster = v => { const pit = v.pit / v.h, lip = tall(v) ? 0.05 : 0.066; return { pit, floor: pit + lip, eye: 1.9, rise: 0.24, shine: 0.3, top: 1 - pit - lip - v.bar / v.h, u: tall(v) ? clamp((1 - pit - lip - v.bar / v.h) / 0.555, 0.66, 1) : 1, e: v.asp / 2, g: Math.min(0.045, v.asp * 0.05) }; };
const pair = (w, box, o) => [[w[0], box, o], [w[1], box, o]];
// a beam at least wide enough to reach the top outside corner of the words
const reach = (r, x, y, cx, cy) => Math.max(r, Math.hypot(x - cx, y - cy) + 0.02);

// v: view {asp, h (px), pit and bar (px kept clear below for the caption and above for the header), t, p (0..1 through the scene), mx, my (pointer, -1..1), word(text, opts)}
export const cues = {

  hero(v) {
    const e = v.asp / 2, g = Math.min(0.035, e * 0.09), q = ease(span(v.p, 0.03, 0.34)), T = tall(v), pit = v.pit / v.h * (T ? 1 - q : 1), floor = pit + (T ? 0.092 : 0.135);
    const mx = drift(v), top = 1 - floor - v.bar / v.h;
    if (T) {
      const top0 = 1 - v.pit / v.h - 0.092 - v.bar / v.h, h = Math.min(0.17, (top0 - 0.27 * Math.min(1, top0 / 0.5)) / 2.18), b2 = top - h * 2.16, r = mix(0.44, 1.9, q);
      return { floor, pit, eye: 1.9, rise: 0.27, shine: 0.32, haze: 0.05 * (1 - q),
        lamps: [
          { x: mix(-0.09, -0.3, q) - mx * 0.05, y: 0.12 + v.my * 0.03, z: mix(0.9, 2.1, q), cx: -0.12 - mx * 0.04, cy: 0.2, r, words: BLOCK, sx: mx * 0.012, focus: q * 5 },
          { x: mix(0.09, 0.3, q) - mx * 0.05, y: 0.12 + v.my * 0.03, z: mix(0.9, 2.1, q), cx: 0.12 - mx * 0.04, cy: 0.42, r: r * 1.02, words: BLOCK, sx: mx * 0.012, focus: q * 5 }],
        words: q > 0.92 ? [] : [[v.word('Fourth', { lamp: 1, bold: 0 }), [-e + 0.1, e - g, top - h, h]], [v.word('Dimension', { lamp: 0, bold: 1, seed: 6 }), [-e + g, e - g * 2.2, b2, h]]],
        people: [{ who: 'duo', cell: 0, x: 0.004, z: 0.47, size: 0.262 * mix(Math.min(1, top0 / 0.5), 1.12, q) }] };
    }
    const h = Math.min(0.285, (top - (v.h < 560 ? 0 : 0.05)) / 2.2), b1 = top - h, b2 = top - h * 2.17, r = mix(0.86, 3.2, q), wide = Math.max(1, v.asp / 1.6);
    // she is the second I in Dimension: the word leaves her room, and the lamps are set around her
    const name = v.word('Dimension', { lamp: 0, bold: 1, seed: 6 }), gap = [6, 0.13], box = [-e + g, e * 0.5 + 0.13, b2, h], stand = name.slot(box, gap, -1) * 1.2 / 1.7, by = mix(stand, 0, q);
    return { floor, pit, eye: 1.7, rise: 0.3, shine: 0.3, haze: 0.05 * (1 - q),
      lamps: [
        { x: by - 0.2 - mx * 0.12, y: 0.1 + v.my * 0.05, z: 0.9, cx: by * 0.6 - 0.3 * wide - mx * 0.06, cy: 0.34, r, words: BLOCK, sx: mx * 0.016, focus: q * 5 },
        { x: by + 0.2 - mx * 0.12, y: 0.1 + v.my * 0.05, z: 0.9, cx: by * 0.6 + 0.3 * wide - mx * 0.06, cy: 0.34, r, words: BLOCK, sx: mx * 0.016, focus: q * 5 }],
      words: q > 0.92 ? [] : [[v.word('Fourth', { lamp: 1, bold: 0 }), [-e * 0.4, e - g, b1, h], { side: 1 }], [name, box, { side: -1, gap }]],
      people: [{ who: 'duo', cell: 0, x: mix(stand, e * 0.42, q), z: 0.5, size: 0.37 }] };
  },

  // For one weekend they turned a theater into an art museum: two paintings made of light, and someone looking at them.
  sound(v) {
    const s = poster(v), { e, top, u } = s, T = tall(v), mx = drift(v, 0.6), w = T ? e * 0.68 : Math.min(0.4, e * 0.48), hh = T ? 0.2 * u : Math.min(0.25, top * 0.36), h = T ? 0.115 * u : 0.19, cy = T ? top * 0.505 : top * 0.53, k = w / 0.4, Ly = cy * 0.7;
    // where a shadow should start and stop on the wall, turned back into a dancer in the air
    const leap = (who, x, lo, hi) => ({ who, x, z: 0.16, show: 0, size: (hi - lo) / 1.17, lift: Ly + (lo - Ly) / 1.17 });
    return { ...s, shine: 0.4, spill: 0.5,
      lamps: [
        { x: -0.16 - mx * 0.05, y: cy * 0.7, z: 1.1, shape: BOX, cx: (T ? -0.052 : -0.18 * k) - mx * 0.02, cy: cy + (T ? -0.09 * u : -0.05), w, h: hh, turn: -0.035 + mx * 0.02, words: BLOCK, sx: mx * 0.01 },
        { x: 0.16 - mx * 0.05, y: cy * 0.7, z: 1.1, shape: BOX, cx: (T ? 0.052 : 0.18 * k) - mx * 0.02, cy: cy + (T ? 0.11 * u : 0.055), w, h: hh, turn: 0.03 + mx * 0.02, words: BLOCK, sx: mx * 0.01 }],
      words: T ? [[v.word('Sound', { lamp: 1, bold: 0 }), [-e * 0.4, e * 0.84, cy + 0.17 * u, h]], [v.word('& Color', { lamp: 0, bold: 1, seed: 4 }), [-e * 0.84, e * 0.42, cy - 0.27 * u, h]]]
        : [[v.word('Sound', { lamp: 1, bold: 0 }), [-0.13 * k, 0.53 * k, cy + 0.075, h]], [v.word('& Color', { lamp: 0, bold: 1, seed: 4 }), [-0.53 * k, 0.14 * k, cy - 0.275, h]]],
      people: [{ who: 'gallery', x: T ? e * 0.7 : (-0.53 * k - 0.12) * 0.81, z: 0.36, size: T ? 0.3 * u : 0.44, flip: T ? 1 : 0 }, leap('jump-b', T ? e * 0.4 : 0.36 * k, T ? cy - 0.075 * u : cy - 0.18, cy + (T ? 0.155 * u : 0.06)), leap('jump-a', T ? -e * 0.12 : 0.0, cy - (T ? 0.14 * u : 0.185), cy + (T ? 0.1 * u : 0.066))] };
  },


  // Orange and purple, laid exactly on top of each other, spell a white word.
  elephant(v) {
    const s = poster(v), { e, g, top, u } = s, T = tall(v), mx = drift(v, 1.2), off = T ? 0.0032 : 0.0075, h1 = T ? 0.16 * u : Math.min(0.28, top * 0.43), h2 = T ? 0.16 * u : h1, y1 = top - h1, y2 = y1 - h2 - (T ? 0.026 : 0.035);
    const A = v.word('White', { lamp: 0, bold: 1 }), B = v.word('White|', { lamp: 1, bold: 1, text: 'White' }), C = v.word('Elephant', { lamp: 0, bold: 1, seed: 3 }), D = v.word('Elephant|', { lamp: 1, bold: 1, seed: 3, text: 'Elephant' });
    const one = T ? [-e + g, e - g, y1, h1] : [-e + g, e * 0.04, y1, h1], two = T ? [-e + g, e - g, y2, h2] : [-e + g, e * 0.36, y2, h2];
    return { ...s, shine: 0.5, haze: 0.07, spill: 0.62,
      lamps: [{ x: -0.3 - mx * 0.1, y: 0.24, z: 1, cx: -0.2, cy: 0.3, r: 0.0001, words: THROUGH, sx: -off - mx * off * 1.6, sy: off * 0.3 }, { x: 0.3 - mx * 0.1, y: 0.24, z: 1, cx: 0.2, cy: 0.3, r: 0.0001, words: THROUGH, sx: off + mx * off * 1.6, sy: -off * 0.3 }],
      words: [[A, one], [B, one], [C, two], [D, two]],
      people: [{ who: 'duo', cell: 1, x: T ? e * 0.38 : e * 0.72, z: 0.3, size: T ? 0.225 * u : 0.42 }, { who: 'duo', cell: 0, x: T ? -e * 0.28 : e * 0.5, z: 0.34, size: T ? 0.225 * u : 0.42 }] };
  },


  // The last chapter of the trilogy asks where to next, and leaves the ground.
  dreamer(v) {
    const s = poster(v), { e, top } = s, T = tall(v), mx = drift(v), R = T ? Math.min(e * 0.93, 0.225, top * 0.47) : Math.min(0.37, top * 0.505), cy = T ? top * 0.55 : top * 0.5 + 0.006, off = 0.03 * R / 0.36 + mx * 0.02;
    const h = R * 0.36, A = v.word('Dreamer', { lamp: 0, bold: 1 }), B = v.word('Dreamer|', { lamp: 1, bold: 1, text: 'Dreamer' }), box = [-R * 0.68, R * 0.68, cy - R * 0.7, h];
    return { ...s, shine: 0.55, haze: 0.05, spill: 0.3,
      lamps: [{ x: -0.1 - mx * 0.1, y: cy * 0.8, z: 1.05, cx: -off, cy, r: R, soft: 0.003, words: BLOCK, sx: 0.0025 }, { x: 0.1 - mx * 0.1, y: cy * 0.8, z: 1.05, cx: off, cy: cy + 0.012, r: R, soft: 0.003, words: BLOCK, sx: -0.0025 }],
      words: [[A, box], [B, box]],
      people: [{ who: 'leap', x: R * 0.06, z: 0.26, size: R * 0.94, lift: cy - R * 0.17 + Math.sin(v.t * 0.9) * 0.004 }] };
  },


  // Their own stage, December 2024, already lit in orange and purple.
  chronicle(v) {
    const s = poster(v), { e, g } = s, T = tall(v), floor = s.pit + 0.004, H = 1 - floor, film = 3 / 4, hh = T ? Math.max(H / 2, e / film) : H / 2, w = hh * film, x = T ? 0 : e - w, h = T ? 0.125 : 0.23, top = 1 - floor - v.bar / v.h, mx = drift(v), off = T ? 0.003 : 0.005;
    const A = v.word('Chronicle', { lamp: 0, bold: 1 }), B = v.word('Chronicle|', { lamp: 1, bold: 1, text: 'Chronicle' }), box = T ? [-e + g, e - g, top - h, h] : [-e + g, e - w * 1.2, H * 0.5 - h * 0.5, h];
    return { ...s, floor, film: { who: 'film', x, y: H / 2, w, h: hh }, shine: 0,
      lamps: [{ x: -0.3, y: 0.2, z: 1, cx: 0, cy: 0, r: 0.0001, words: THROUGH, sx: -off - mx * off, sy: 0.002 }, { x: 0.3, y: 0.2, z: 1, cx: 0, cy: 0, r: 0.0001, words: THROUGH, sx: off + mx * off, sy: -0.002 }],
      words: [[A, box], [B, box]], people: [] };
  },


  // A familiar song: the same record twice, almost lined up.
  nostalgia(v) {
    const s = poster(v), { e, g, top } = s, T = tall(v), mx = drift(v, 1.4), over = !T && v.asp < 1.3;       // over: the title goes above the record where there is no room beside it
    const h = T ? 0.115 * s.u : over ? Math.min(0.2, top * 0.28) : 0.22, R = T ? Math.min(e * 0.95, 0.215 * s.u) : over ? (top - h - 0.015) / 2 : Math.min(0.4, top * 0.54), cy = T ? Math.max(top * 0.4, 0.2 * s.u) : over ? R : top * 0.5, off = 0.01 + mx * 0.012;
    const A = v.word('Nostalgia', { lamp: 0, bold: 1 }), B = v.word('Nostalgia|', { lamp: 1, bold: 1, text: 'Nostalgia' }), x = T || over ? 0 : e - R - g, box = T || over ? [-e + g, e - g, top - h, h] : [-e + g, x - R * 0.52, cy - h / 2, h];
    return { ...s, shine: 0.45, spill: 0.45,
      lamps: [{ x: x * 0.6 - 0.12 - mx * 0.1, y: cy * 0.7, z: 1.05, shape: RECORD, cx: x - off, cy, r: R, n: T ? 21 : 27, words: THROUGH, sx: -off * 0.3 }, { x: x * 0.6 + 0.12 - mx * 0.1, y: cy * 0.7, z: 1.05, shape: RECORD, cx: x + off, cy: cy + 0.004, r: R, n: T ? 21 : 27, words: THROUGH, sx: off * 0.3 }],
      words: [[A, box], [B, box]],
      people: [{ who: 'stride', x: x + 0.01, z: 0.3, size: T ? 0.27 * s.u : over ? R * 1.18 : 0.43 }] };
  },


  // A century in one evening, running through an hourglass of light.
  time(v) {
    const s = poster(v), { e, top } = s, T = tall(v), mx = drift(v, 0.7), cy = top * 0.485, lap = T ? 0.018 : 0.03, w = T ? e * 0.98 : Math.min(e * 0.93, 0.8), Hh = top - cy + lap + (T ? 0.012 : 0.02), a = T ? 0.085 : Math.min(0.132, e * 0.168), at = y => w * Math.abs(y - (cy - lap)) / Hh, ad = y => w * Math.abs(cy + lap - y) / Hh;
    const b1 = top - a, b2 = b1 - a * 1.17, h3 = a * 0.86, b3 = cy + lap - (T ? 0.082 : 0.074) - h3, go = Math.min(ad(b3 + h3) * 0.8, h3 * 1.02);
    return { ...s, shine: 0.35, spill: 0.3,
      lamps: [{ x: -0.1 - mx * 0.1, y: 0.34, z: 1.05, shape: GLASS, turn: Math.PI, cx: mx * 0.01, cy: cy - lap, w, h: Hh, words: BLOCK }, { x: 0.1 - mx * 0.1, y: 0.2, z: 1.05, shape: GLASS, cx: -mx * 0.01, cy: cy + lap, w: w * 1.8, h: Hh * 1.8, words: BLOCK }],
      words: [[v.word('Where’d all', { lamp: 0, bold: 1, lively: 0.5 }), [-at(b1) * 0.95, at(b1) * 0.95, b1, a]], [v.word('the time', { lamp: 0, bold: 1, seed: 5, lively: 0.5 }), [-at(b2) * 0.92, at(b2) * 0.92, b2, a]], [v.word('go?', { lamp: 1, bold: 1, seed: 2, lively: 0.5 }), [-go, go, b3, h3]]],
      people: [{ who: 'duo', cell: 0, x: 0.004, z: 0.26, size: T ? 0.128 : 0.15 }] };
  },


  // Seven months from first rehearsal to opening night, with twelve routines.
  duration(v) {
    const s = poster(v), { e, g, top } = s, T = tall(v), mx = drift(v, 0.8), h = T ? 0.13 * s.u : 0.22, size = T ? 0.2 * s.u : Math.min(0.3, e * 0.34), span12 = size / 0.8133 * 3600 / 560, x = T ? mix(span12 / 2 - e, e - span12 / 2, 0.5 + 0.5 * Math.sin(v.t * 0.09 - 1)) : 0;
    const A = v.word('Duration', { lamp: 0, bold: 1 }), B = v.word('Duration|', { lamp: 1, bold: 1, text: 'Duration' }), box = T ? [-e + g, e - g, top - h, h] : [-e + g, e - g, top - h, h];
    return { ...s, shine: 0.4,
      lamps: [{ x: -0.34 - mx * 0.16, y: 0.12, z: 0.72, shape: BOX, cx: -e, cy: 0, w: e * 1.42, h: 2, soft: T ? 0.05 : 0.12, words: BLOCK, sx: -0.004 }, { x: 0.34 - mx * 0.16, y: 0.12, z: 0.72, shape: BOX, cx: e, cy: 0, w: e * 1.42, h: 2, soft: T ? 0.05 : 0.12, words: BLOCK, sx: 0.004 }],
      words: [[A, box], [B, box]],
      people: [{ who: 'twelve', x, z: 0.24, size }] };
  },

  /* ---- the interactive piece: the light says whose turn it is ---- */
  taps(v) {
    const s = poster(v), { e, g, top } = s, T = tall(v), q = v.play, h = T ? 0.115 * s.u : Math.min(0.2, top * 0.3), y = top - h, x = T ? e * 0.49 : Math.min(0.3, e * 0.42), r = T ? 0.2 * s.u : Math.min(0.33, top * 0.44), size = T ? 0.225 * s.u : 0.32;
    const box = T ? [-e + g, e - g, y, h] : [-Math.min(e - g, 0.62), Math.min(e - g, 0.62), y, h], cy = r * 0.86, a = q.a, b = q.b;
    return { ...s, shine: 0.45, spill: 0.12,
      lamps: [{ x: -x - (T ? 0.05 : 0.11) * a.side, y: 0.1, z: 0.95, cx: -x, cy, r: r * (1 + a.hit * 0.07), on: a.level * (0.9 + a.hit * 0.1), words: THROUGH }, { x: x + (T ? 0.05 : 0.11) * b.side, y: 0.1, z: 0.95, cx: x, cy, r: r * (1 + b.hit * 0.07), on: b.level * (0.9 + b.hit * 0.1), words: THROUGH }],
      words: [[v.word('Your turn', { lamp: 0, bold: 1 }), box], [v.word('Our turn', { lamp: 1, bold: 1, seed: 2 }), box]],
      people: [{ who: 'poses', cell: a.pose % 4, row: a.pose >> 2, x: -x, z: 0.34, size, lift: a.hop * 0.02 }, { who: 'poses', cell: b.pose % 4, row: 2 + (b.pose >> 2), x, z: 0.34, size, lift: b.hop * 0.02 }] };
  },

  /* ---- after the show: one bulb, left on for safety and for luck ---- */
  ghost(v) {
    const T = tall(v), e = v.asp / 2, away = v.away || 0, f = 0.93 + 0.05 * Math.sin(v.t * 1.7) + 0.02 * Math.sin(v.t * 7.3);
    return { floor: (T ? 0.6 : 0.3) - away, pit: 0, eye: 1.7, rise: 0.3, shine: 0.16,
      lamps: [{ x: -0.3, y: 0.2, z: 1, cx: 0, cy: 0, r: 0, on: 0 }, { x: 0.3, y: 0.2, z: 1, cx: 0, cy: 0, r: 0, on: 0 }],
      words: [], people: [], ghost: [(T ? 0 : e * 0.52) + v.mx * 0.01, T ? 0.17 : 0.33, 0.42, f * (T ? 0.8 : 1)] };
  },

  /* ---- the other pages ---- */
  company(v) {
    const s = poster(v), { e, g, top } = s, T = tall(v), mx = drift(v), wide = Math.max(1, v.asp / 1.6), h = T ? 0.13 * s.u : Math.min(0.215, top * 0.3), floor = s.pit + (T ? 0.06 : 0.1), t2 = 1 - floor - v.bar / v.h;
    const both = (t, n, box) => [[v.word(t, { lamp: 0, bold: n }), box], [v.word(t + '|', { lamp: 1, bold: n, text: t }), box]];
    return { ...s, floor,
      lamps: [{ x: -0.2 - mx * 0.1, y: 0.1, z: 0.95, cx: (T ? -0.14 : -0.42 * wide) - mx * 0.05, cy: T ? 0.2 : 0.3, r: T ? reach(0.42, e - g, t2, 0.14, 0.2) : 0.84, words: BLOCK, sx: -0.0035 }, { x: 0.2 - mx * 0.1, y: 0.1, z: 0.95, cx: (T ? 0.14 : 0.42 * wide) - mx * 0.05, cy: T ? 0.4 : 0.3, r: T ? 0.42 : 0.84, words: BLOCK, sx: 0.0035 }],
      words: T ? [...both('The', 0, [-e + g, e * 0.16, t2 - 0.01 - h * 0.85, h * 0.85]), ...both('company', 1, [-e + g, e - g, t2 - 0.03 - h * 1.85, h])] : both('The company', 1, [-e + g, e - g, t2 - 0.015 - h, h]),
      people: [{ who: 'company', x: T ? 0.115 : 0.03, z: 0.34, size: T ? 0.255 * s.u : Math.min(0.42, (t2 - h) * 0.93) }] };
  },


  classes(v) {
    const s = poster(v), { e, g, top } = s, T = tall(v), mx = drift(v), floor = s.pit + (T ? 0.07 : 0.1), t2 = 1 - floor - v.bar / v.h, h = T ? 0.112 * s.u : Math.min(0.27, t2 * 0.4);
    const size = T ? mix(0.42 * s.u, (1.09 - floor - 0.7 * v.bar / v.h) / 1.284, clamp((e - 0.285) / 0.04)) : 0.62;      // on a tablet the leg has to reach the top of the picture
    return { ...s, floor,
      lamps: [{ x: -0.24 - mx * 0.12, y: 0.1, z: 1.05, cx: (T ? -0.1 : -0.3) - mx * 0.05, cy: T ? 0.18 : 0.32, r: T ? reach(0.36, e - g, t2, 0.1, 0.18) : reach(0.72, e - g, t2 - h, 0.3, 0.32), words: BLOCK, sx: mx * 0.014 }, { x: 0.24 - mx * 0.12, y: 0.1, z: 1.05, cx: (T ? 0.1 : 0.3) - mx * 0.05, cy: T ? 0.36 : 0.32, r: T ? reach(0.36, e - g, t2, 0.1, 0.36) : 0.72, words: BLOCK, sx: mx * 0.014 }],
      words: T ? [[v.word('Take a', { lamp: 1, bold: 0 }), [-e + g, e * 0.06, top - 0.02 - h, h]], [v.word('class', { lamp: 0, bold: 1, seed: 3 }), [-e + g, -e * 0.14, top - 0.04 - h * 2, h]]]
        : [[v.word('Take a', { lamp: 1, bold: 0 }), [-e * 0.42, e * 0.24, t2 - h, h]], [v.word('class', { lamp: 0, bold: 1, seed: 3 }), [-e + g, e * 0.0, t2 - 0.04 - h * 2, h]]],
      people: [{ who: 'heels', x: T ? e * 0.53 : e * 0.6, z: 0.42, size }] };
  },


  book(v) {
    const s = poster(v), { e, g } = s, T = tall(v), mx = drift(v), floor = s.pit + (T ? 0.05 : 0.08), top = 1 - floor - v.bar / v.h, h = T ? 0.093 * s.u : Math.min(0.19, top * 0.275), size = T ? 0.12 * s.u : Math.min(0.205, e * 0.33), w = Math.max(1, v.asp / 1.6);
    const L = T ? [['Bring', 1, 0, -e * 0.46, e - g], ['us to', 0, 1, -e + g, e * 0.5], ['your', 1, 0, -e * 0.4, e - g], ['stage', 0, 1, -e + g, e * 0.56]] : [['Bring us', 1, 0, -e * 0.24, e - g], ['to your stage', 0, 1, -e + g, e * 0.5]];
    return { ...s, floor, haze: 0.05,
      lamps: [{ x: -0.26 - mx * 0.14, y: 0.05, z: 0.95, cx: (T ? -0.1 : -0.34 * w) - mx * 0.05, cy: 0.3, r: T ? 0.37 : 0.8, words: BLOCK, sx: mx * 0.012 }, { x: 0.26 - mx * 0.14, y: 0.05, z: 0.95, cx: (T ? 0.1 : 0.34 * w) - mx * 0.05, cy: T ? 0.36 : 0.3, r: T ? 0.37 : 0.8, words: BLOCK, sx: mx * 0.012 }],
      words: L.map(([t, lamp, bold, l, r], i) => [v.word(t, { lamp, bold, seed: i * 3 }), [l, r, top - 0.01 - h * (1 + i * 1.16), h]]),
      people: [{ who: 'fourteen', x: 0, z: 0.3, size }] };
  },


  // Two of them, and a pool of white light with nobody in it.
  audition(v) {
    const s = poster(v), { e, g } = s, T = tall(v), mx = drift(v), floor = s.pit + (T ? 0.08 : 0.12), t2 = 1 - floor - v.bar / v.h, h = T ? 0.15 * s.u : Math.min(0.27, t2 * 0.38), x = T ? e * 0.66 : e * 0.6, size = T ? 0.21 * s.u : Math.min(0.36, (t2 - h + 0.088) / 1.284);
    const A = v.word('Audition', { lamp: 0, bold: 1 }), B = v.word('Audition|', { lamp: 1, bold: 1, text: 'Audition' }), box = [-e + g, e - g, t2 - h, h];
    return { ...s, floor,
      lamps: [{ x: -0.34 - mx * 0.1, y: 0.12, z: 1, cx: (T ? -0.13 : -0.52 * Math.max(1, v.asp / 1.6)) - mx * 0.04, cy: 0.28, r: T ? reach(0.33, e - g, t2, 0.13, 0.28) : 0.84, words: BLOCK, sx: -0.004 }, { x: 0.34 - mx * 0.1, y: 0.12, z: 1, cx: (T ? 0.13 : 0.52 * Math.max(1, v.asp / 1.6)) - mx * 0.04, cy: 0.28, r: T ? reach(0.33, e - g, t2, 0.13, 0.28) : 0.84, words: BLOCK, sx: 0.004 }],
      words: [[A, box], [B, box]],
      people: [{ who: 'duo', cell: 0, x: -x, z: 0.42, size }, { who: 'duo', cell: 1, x, z: 0.42, size, flip: 1 }] };
  },

  give(v) {
    const s = poster(v), { e, g } = s, T = tall(v), mx = drift(v), floor = s.pit + (T ? 0.06 : 0.1), top = 1 - floor - v.bar / v.h, h = T ? 0.085 * s.u : Math.min(0.185, top * 0.27), air = Math.sin(v.t * 0.8) * 0.006;
    const L = T ? [['Make the', 1, 0, -e * 0.5, e - g], ['next show', 0, 1, -e + g, e * 0.7], ['possible', 0, 1, -e + g, e * 0.44]] : [['Make the', 1, 0, -e * 0.4, e * 0.24], ['next show', 0, 1, -e + g, e * 0.12], ['possible', 0, 1, -e + g, -e * 0.06]];
    return { ...s, floor,
      lamps: [{ x: -0.2 - mx * 0.12, y: 0.16, z: 1.05, cx: (T ? -0.09 : -0.32) - mx * 0.05, cy: T ? 0.24 : 0.28, r: reach(T ? 0.38 : 0.76, e - g, top - h * 1.1, T ? 0.09 : 0.32, T ? 0.24 : 0.28), words: BLOCK, sx: mx * 0.012 }, { x: 0.2 - mx * 0.12, y: 0.16, z: 1.05, cx: (T ? 0.09 : 0.32) - mx * 0.05, cy: 0.34, r: T ? reach(0.38, e - g, top, 0.09, 0.34) : 0.76, words: BLOCK, sx: mx * 0.012 }],
      words: L.map(([t, lamp, bold, l, r], i) => [v.word(t, { lamp, bold, seed: i * 3 }), [l, r, top - 0.01 - h * (1 + i * 1.15), h]]),
      people: [{ who: 'jump-a', x: T ? -e * 0.32 : e * 0.4, z: 0.36, size: T ? 0.2 * s.u : 0.4, lift: (T ? 0.045 * s.u : 0.1) + air }, { who: 'jump-b', x: T ? e * 0.4 : e * 0.72, z: 0.3, size: T ? 0.2 * s.u : 0.4, lift: (T ? 0.06 * s.u : 0.13) - air }] };
  },

};

// Which cut-outs each cue needs before it can go up.
export const needs = { hero: ['duo'], sound: ['gallery', 'jump-a', 'jump-b'], elephant: ['duo'], dreamer: ['leap'], chronicle: ['film'], nostalgia: ['stride'], time: ['duo'], duration: ['twelve'], taps: ['poses'], ghost: [], company: ['company'], classes: ['heels'], book: ['fourteen'], audition: ['duo'], give: ['jump-a', 'jump-b'] };

// Where each cut-out's feet are, and how much of its picture is person: [feet, height].
export const cast = {'stride': [0.0274, 0.9452], 'gallery': [0.0283, 0.9434], 'leap': [0.0269, 0.9462], 'jump-a': [0.0276, 0.9448], 'jump-b': [0.0277, 0.9446], 'walk': [0.0287, 0.9713], 'heels': [0.0286, 0.9714], 'company': [0.0281, 0.9443], 'fourteen': [0.028, 0.9449], 'twelve': [0.0482, 0.8133], 'duo': [0.0455, 0.767], 'lead': [0.0455, 0.767], 'poses': [0.0455, 0.767]};
