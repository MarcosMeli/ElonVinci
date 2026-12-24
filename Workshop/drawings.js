// Pen drawings for the sheets, in white on nothing, so the scene can tint them. Simplified redrawings, not copies.
const TAU = Math.PI * 2, W = 1000, H = 760;
const rand = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function pen(g) {
  const r = rand(7), j = () => (r() - .5) * 2.4;
  const line = (pts, close) => { for (let k = 0; k < 2; k++) { g.globalAlpha = k ? .45 : 1; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x + j(), y + j()) : g.moveTo(x + j(), y + j())); if (close) g.closePath(); g.stroke(); } g.globalAlpha = 1; };
  const oval = (x, y, a, b = a, from = 0, to = TAU, turn = 0) => line(Array.from({ length: 49 }, (_, i) => { const t = from + (to - from) * i / 48, u = Math.cos(t) * a, v = Math.sin(t) * b; return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)]; }));
  const curve = (p, n = 60) => { const P = i => p[Math.max(0, Math.min(p.length - 1, i))], o = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n / p.length + 2; k++) { const t = k / (n / p.length + 2), [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } o.push(p.at(-1)); line(o); return o; };
  // shading leans the way a left-hander's does
  const hatch = (path, gap = 11) => { g.save(); g.beginPath(); path.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.clip(); g.lineWidth = 3; g.globalAlpha = .5; for (let i = -H; i < W; i += gap) { g.beginPath(); g.moveTo(i + j(), 0); g.lineTo(i + H, H); g.stroke(); } g.restore(); };
  const gear = (x, y, R, n) => { line(Array.from({ length: n * 4 }, (_, i) => { const a = i / n / 4 * TAU, q = i % 4 < 2 ? R : R * .87; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), true); oval(x, y, R * .7); oval(x, y, R * .14); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; line([[x + Math.cos(a) * R * .14, y + Math.sin(a) * R * .14], [x + Math.cos(a) * R * .7, y + Math.sin(a) * R * .7]]); } };
  return { line, oval, curve, hatch, gear };
}
// Leonardo wrote from right to left with every letter reversed, so the notes are mirrored too
function note(g, words, x, y, size = 58) { g.save(); g.translate(x, y); g.scale(-1, 1); g.font = `${size}px "La Belle Aurore", cursive`; words.forEach((t, i) => g.fillText(t, 0, i * size * .95)); g.restore(); }

const DRAW = {
  starship(g, p) { // the aerial screw
    const cx = 400, turns = 1.55, N = 90, at = (q, k = 1) => { const a = q * turns * TAU + .5, r = (285 - 175 * q) * k; return [cx + Math.cos(a) * r, 505 - 330 * q + Math.sin(a) * r * .3]; }, edge = Array.from({ length: N }, (_, i) => at(i / (N - 1)));
    p.line(edge); p.line(edge.map(([x, y]) => [x, y + 10])); for (let i = 0; i < 34; i++) { const q = i / 33; p.line([at(q, .06), at(q)]); }
    for (let i = 0; i < N - 6; i += 1) if (Math.sin(i / (N - 1) * turns * TAU + .5) > .2) p.hatch([at(i / (N - 1), .1), at(i / (N - 1)), at((i + 1) / (N - 1)), at((i + 1) / (N - 1), .1)], 9);
    p.line([[cx - 8, 120], [cx - 8, 640]]); p.line([[cx + 8, 120], [cx + 8, 640]]); p.oval(cx, 645, 215, 58); p.oval(cx, 672, 215, 58, 0, Math.PI); [-1, 1].forEach(s => { p.line([[cx, 540], [cx + s * 170, 625]]); p.line([[cx + s * 215, 645], [cx + s * 215, 672]]); });
    note(g, ['vite', 'aerea'], 965, 190, 92); note(g, ['tela di lino', 'e filo di ferro'], 975, 560, 52); },
  falcon(g, p) { // a wing of the flying machine
    const root = [70, 470], mid = [420, 60], tip = [955, 250], top = t => [0, 1].map(i => (1 - t) ** 2 * root[i] + 2 * t * (1 - t) * mid[i] + t * t * tip[i]); p.line(Array.from({ length: 40 }, (_, i) => top(i / 39))); p.line(Array.from({ length: 40 }, (_, i) => { const [x, y] = top(i / 39); return [x + 3, y + 13]; })); let last;
    for (let i = 0; i <= 8; i++) { const t = i / 8, a = top(t), b = [a[0] - 10 + 60 * t, a[1] + 330 - 215 * t]; p.curve([a, [a[0] + 26, a[1] + 120 - 60 * t], b]); if (last) { p.curve([last, [(last[0] + b[0]) / 2, (last[1] + b[1]) / 2 - 34], b]); if (i % 2) p.hatch([last, top((i - 1) / 8), a, b], 12); } last = b; p.oval(a[0], a[1] + 5, 9); }
    p.line([[70, 470], [20, 640]]); p.gear(845, 610, 80, 16); note(g, ['ala battente'], 640, 690, 84); },
  tesla(g, p) { // the self-propelled cart, from above
    p.line([[230, 190], [700, 190], [700, 570], [230, 570]], true); p.line([[250, 210], [680, 210], [680, 550], [250, 550]], true); p.gear(370, 380, 118, 22); p.gear(575, 380, 118, 22); [[230, 190], [230, 570]].forEach(([x, y], i) => { const s = i ? 1 : -1; p.line([[x + 45, y], [x + 45, y + s * 38]]); p.line([[x - 75, y + s * 38], [x + 165, y + s * 38], [x + 165, y + s * 78], [x - 75, y + s * 78]], true); for (let k = 0; k < 9; k++) p.line([[x - 60 + k * 27, y + s * 38], [x - 60 + k * 27, y + s * 78]]); });
    [[370, 270], [575, 490]].forEach(([x, y]) => p.curve([[x - 110, y], [x - 40, y - 34], [x + 40, y + 34], [x + 110, y]])); p.line([[700, 380], [860, 380]]); p.line([[840, 340], [840, 420]]); p.oval(870, 380, 24, 56); p.line([[230, 380], [130, 380], [130, 300]]); p.hatch([[250, 210], [680, 210], [680, 262], [250, 262]]);
    note(g, ['carro che si', 'muove da sé'], 985, 610, 66); },
  optimus(g, p) { // the mechanical knight
    const x = 440; p.curve([[x - 62, 200], [x - 72, 110], [x, 48], [x + 72, 110], [x + 62, 200], [x, 224], [x - 62, 200]]); p.line([[x - 66, 122], [x + 66, 122]]); p.line([[x - 66, 142], [x + 66, 142]]); p.line([[x, 142], [x, 222]]); p.hatch([[x + 10, 60], [x + 72, 110], [x + 62, 200], [x + 10, 220]]);
    const body = p.curve([[x - 60, 232], [x - 150, 262], [x - 122, 420], [x - 82, 505], [x + 82, 505], [x + 122, 420], [x + 150, 262], [x + 60, 232], [x - 60, 232]]); p.line([[x, 236], [x, 505]]); p.hatch(body.filter(q => q[0] > x + 20)); [0, 1, 2].forEach(i => p.curve([[x - 92 - i * 5, 515 + i * 38], [x, 532 + i * 38], [x + 92 + i * 5, 515 + i * 38]]));
    [-1, 1].forEach(s => { const e = [x + s * (s > 0 ? 300 : 240), s > 0 ? 210 : 440], h = [x + s * (s > 0 ? 330 : 250), s > 0 ? 60 : 600], a = [x + s * 165, 290]; p.oval(...a, 46); p.oval(...a, 14); p.oval(...e, 32); p.oval(...e, 9); p.oval(...h, 25); [[a, e, 46, 32], [e, h, 30, 23]].forEach(([u, v, r, q]) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]), n = [(v[1] - u[1]) / l, (u[0] - v[0]) / l]; [-1, 1].forEach(k => p.line([[u[0] + n[0] * r * k, u[1] + n[1] * r * k], [v[0] + n[0] * q * k, v[1] + n[1] * q * k]])); }); p.line([[x + s * 40, 625], [x + s * 45, 740]]); p.line([[x + s * 96, 610], [x + s * 88, 740]]); });
    note(g, ['cavaliere', 'meccanico'], 985, 420, 78); },
  neuralink(g, p) { // a head cut open, with the hollows of the brain
    const face = p.curve([[640, 700], [620, 560], [690, 430], [676, 250], [560, 110], [390, 72], [240, 130], [168, 260], [166, 340], [112, 440], [160, 462], [148, 508], [168, 530], [158, 580], [190, 622], [300, 616], [345, 640], [350, 720]]); p.curve([[204, 330], [205, 250], [290, 150], [400, 112], [540, 145], [634, 260], [642, 400], [560, 460], [420, 452], [300, 400], [204, 330]]);
    p.oval(296, 292, 52, 40, 0, TAU, -.2); p.oval(420, 262, 60, 44, 0, TAU, -.1); p.oval(546, 300, 48, 38, 0, TAU, .3); p.line([[346, 280], [361, 272]]); p.line([[479, 270], [500, 284]]); p.oval(212, 402, 34, 17); p.oval(208, 402, 10); p.curve([[246, 402], [310, 360], [296, 332]]); p.hatch([[560, 110], [690, 240], [700, 430], [640, 520], [642, 260]]); p.line([[160, 536], [236, 530]]); p.curve([[470, 520], [440, 490], [476, 452], [506, 492], [480, 548]]); p.hatch([[350, 640], [470, 560], [620, 560], [640, 700], [350, 720]]);
    [[296, 252, 780, 130], [420, 218, 790, 190], [560, 268, 800, 250]].forEach(([a, b, c, d]) => p.line([[a, b], [c, d]])); note(g, ['del', 'cervello'], 985, 480, 92); }
};
export function drawing(id) { const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; DRAW[id](g, pen(g)); return c; }
