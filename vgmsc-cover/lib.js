// Shared drawing helpers for the VGMsc SNS images.
// Each page defines P, LINKS, cv, g, W, H, px and snap before calling these.
// palette from vgmsc.com (--primary #ff006e, --secondary #8338ec, --accent #3a86ff, neon green/yellow, cyan)
const C = {
  bg0: '#010409', bg1: '#0d1117', bg2: '#2a0f52',
  cyan: '#00ffff', magenta: '#ff006e', yellow: '#ffbe0b', lime: '#06ffa5',
  purple: '#8338ec', blue: '#3a86ff',
  white: '#ffffff', grid: '#ff006e',
};

function loadImage(src) {
  return new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ng; i.src = src; });
}
// recolor a single-color logo (alpha mask) into any color
function tint(img, w, h, color) {
  const o = document.createElement('canvas'); o.width = w; o.height = h;
  const x = o.getContext('2d'); x.imageSmoothingEnabled = true;
  x.drawImage(img, 0, 0, w, h);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color; x.fillRect(0, 0, w, h);
  return o;
}

// deterministic RNG so every render is identical
let seed = 20261217;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

function background() {
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, C.bg0); grd.addColorStop(0.55, C.bg1); grd.addColorStop(1, C.bg2);
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  // banded dithering on the horizon glow, stepped like an old palette
  const horizon = P.safe.y + P.safe.h * 0.78;
  for (let i = 0; i < 6; i++) {
    g.fillStyle = `rgba(255,63,180,${0.05 + i * 0.025})`;
    const bh = snap(H * 0.03);
    g.fillRect(0, snap(horizon - (6 - i) * bh), W, bh);
  }
}

function stars() {
  const n = Math.round(W * H / 2600);
  for (let i = 0; i < n; i++) {
    const x = snap(rnd() * W), y = snap(rnd() * H * 0.75);
    const r = rnd();
    g.fillStyle = r > 0.92 ? C.yellow : r > 0.8 ? C.cyan : 'rgba(244,241,255,0.55)';
    const s = r > 0.95 ? px * 2 : px;
    g.fillRect(x, y, s, s);
    if (r > 0.97) { // twinkle cross
      g.fillRect(x - px, y + px / 2 - px / 2 + 0, px, px);
      g.fillRect(x + s, y, px, px);
      g.fillRect(x, y - px, px, px);
      g.fillRect(x, y + s, px, px);
    }
  }
}

function floor(horizon, vx = W * P.logoX) {
  g.fillStyle = '#12052a';
  g.fillRect(0, horizon, W, H - horizon);
  g.strokeStyle = C.grid; g.lineWidth = Math.max(2, px / 2);
  g.globalAlpha = 0.75;
  // horizontal lines with perspective spacing
  for (let i = 1; i < 14; i++) {
    const y = horizon + Math.pow(i / 13, 2.2) * (H - horizon);
    g.beginPath(); g.moveTo(0, snap(y)); g.lineTo(W, snap(y)); g.stroke();
  }
  // vertical lines converging on vanishing point
  for (let i = -30; i <= 30; i++) {
    g.beginPath();
    g.moveTo(vx + i * W * 0.02, horizon);
    g.lineTo(vx + i * W * 0.16, H);
    g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = C.cyan; g.fillRect(0, horizon - px / 2, W, px);
}

function equalizer(baseY, x0, x1, maxH) {
  const bw = px * 3, gap = px;
  let k = 0;
  for (let x = x0; x + bw <= x1; x += bw + gap, k++) {
    const env = 0.35 + 0.65 * Math.abs(Math.sin(k * 0.23) * Math.cos(k * 0.071 + 1));
    const hh = snap(maxH * env * (0.45 + rnd() * 0.55));
    for (let y = 0; y < hh; y += px * 2) {
      const t = y / maxH;
      g.fillStyle = t > 0.75 ? C.magenta : t > 0.45 ? C.yellow : C.lime;
      g.fillRect(snap(x), snap(baseY - y - px), bw, px);
    }
    // peak cap
    g.fillStyle = C.white;
    g.fillRect(snap(x), snap(baseY - hh - px * 3), bw, px);
  }
}

function squareWave(y, amp, x0, x1, period, color) {
  g.fillStyle = color;
  let hi = true;
  for (let x = x0; x < x1; x += period) {
    const yy = snap(hi ? y - amp : y + amp);
    g.fillRect(snap(x), yy, snap(Math.min(period, x1 - x)), px);
    // vertical edge
    g.fillRect(snap(x), snap(y - amp), px, snap(amp * 2) + px);
    hi = !hi;
  }
}

function hud() {
  const s = { x: 0, w: W };
  const fs = Math.round(px * 3.2);
  g.font = `${fs}px "Press Start 2P"`;
  g.textBaseline = 'top';
  const m = px * 6;
  const top = P.hudY != null ? P.hudY : m;
  g.textAlign = 'left';
  g.fillStyle = C.magenta; g.fillText('1UP', s.x + m, top);
  g.fillStyle = C.white;   g.fillText('002026', s.x + m, top + fs * 1.6);
  if (P.hudCenter) {
    g.textAlign = 'center';
    g.fillStyle = C.magenta; g.fillText('HI-SCORE', s.x + s.w / 2, top);
    g.fillStyle = C.white;   g.fillText('999999', s.x + s.w / 2, top + fs * 1.6);
  }
  g.textAlign = 'right';
  g.fillStyle = C.cyan;    g.fillText('BPM 140', s.x + s.w - m, top);
  g.fillStyle = C.yellow;  g.fillText('ON AIR', s.x + s.w - m, top + fs * 1.6);
  const aw = g.measureText('ON AIR').width;
  g.fillStyle = '#ff3b3b'; // REC lamp
  g.fillRect(snap(s.x + s.w - m - aw - fs * 1.4), snap(top + fs * 1.6), snap(fs), snap(fs));
}

function note(x, y, s, color) {
  // 8th-note sprite, 7x10 grid
  const map = [
    '...XXX.',
    '...X.XX',
    '...X..X',
    '...X...',
    '...X...',
    '...X...',
    '.XXX...',
    'XXXX...',
    'XXXX...',
    '.XX....',
  ];
  g.fillStyle = color;
  map.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === 'X') g.fillRect(snap(x + i * s), snap(y + j * s), s, s);
  }));
}

function links(x, y) {
  // contact line along the bottom of the safe area, on a dark strip
  const fs = Math.round(px * 2.6);
  g.font = `${fs}px "Press Start 2P"`;
  g.textBaseline = 'middle'; g.textAlign = 'center';
  const sep = '   \u25C6   ';
  const text = LINKS.join(sep);
  const tw = g.measureText(text).width;
  g.fillStyle = 'rgba(7,5,26,0.8)';
  g.fillRect(snap(x - tw / 2 - px * 4), snap(y - fs), snap(tw + px * 8), snap(fs * 2));
  let cx = x - tw / 2;
  g.textAlign = 'left';
  LINKS.forEach((t, i) => {
    g.fillStyle = [C.white, C.yellow, C.cyan][i % 3];
    g.fillText(t, snap(cx), y);
    cx += g.measureText(t).width;
    if (i < LINKS.length - 1) {
      g.fillStyle = C.magenta; g.fillText(sep, snap(cx), y);
      cx += g.measureText(sep).width;
    }
  });
}

function scanlines() {
  g.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = 0; y < H; y += px) g.fillRect(0, y, W, Math.max(1, px / 3));
  // vignette
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}
