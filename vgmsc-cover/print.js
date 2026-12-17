// Print-style helpers for the VGMsc SNS images, modelled on the 4th anniversary flyer:
// halftone kraft paper, misregistered offset shadows, offset ovals, brush blobs, outline triangle.
// Each page defines the canvas context `g`, `W` and `H` before calling these.

const INK = {
  paper: '#ecdb9f', paperDark: '#d6bf7c',
  red: '#e8604f', cyan: '#2fb5e0', green: '#35bd68', yellow: '#efdc45',
  purple: '#9a68c2', gray: '#5d5a57', black: '#1d1a1c', white: '#ffffff',
};

let seed = 4111; // fixed seed: renders are identical every time
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const rr = (a, b) => a + rnd() * (b - a);

function loadImage(src) {
  return new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ng; i.src = src; });
}

// recolor a single-color image (alpha mask) into any color
function tint(img, w, h, color) {
  const o = document.createElement('canvas'); o.width = Math.ceil(w); o.height = Math.ceil(h);
  const x = o.getContext('2d');
  x.drawImage(img, 0, 0, w, h);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color; x.fillRect(0, 0, w, h);
  return o;
}

// kraft paper: flat base, blotchy unevenness, then a fine CMY halftone dot layer
function paper() {
  g.fillStyle = INK.paper; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) {
    const x = rr(0, W), y = rr(0, H), r = rr(Math.min(W, H) * 0.2, Math.max(W, H) * 0.5);
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = rnd() > 0.5;
    grd.addColorStop(0, dark ? 'rgba(170,130,50,0.035)' : 'rgba(255,252,230,0.10)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
  }
}

// halftone grain over everything (call last); strength 0..1
function grain(strength = 1) {
  const t = document.createElement('canvas'); t.width = t.height = 240;
  const x = t.getContext('2d');
  const cols = ['0,160,220', '230,40,120', '250,220,0', '40,30,30'];
  for (let yy = 0; yy < 240; yy += 3) {
    for (let xx = 0; xx < 240; xx += 3) {
      if (rnd() > 0.55) continue;
      x.fillStyle = `rgba(${cols[(rnd() * 4) | 0]},${(0.06 + rnd() * 0.14) * strength})`;
      const s = rnd() > 0.85 ? 2 : 1;
      x.fillRect(xx + ((rnd() * 2) | 0), yy + ((rnd() * 2) | 0), s, s);
    }
  }
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = g.createPattern(t, 'repeat'); g.fillRect(0, 0, W, H);
  g.restore();
  // a few specks and fibres, like a real scan
  for (let i = 0; i < W * H / 16000; i++) {
    g.fillStyle = `rgba(40,30,20,${rr(0.15, 0.5)})`;
    g.beginPath(); g.arc(rr(0, W), rr(0, H), rr(0.4, 1.6), 0, 7); g.fill();
  }
}

// an oval with a second, offset oval behind it (as on the flyer's guest labels)
function offsetOval(cx, cy, rx, ry, rot, color, backColor, off) {
  g.save(); g.translate(cx, cy); g.rotate(rot);
  g.fillStyle = backColor;
  g.beginPath(); g.ellipse(off * 0.6, off, rx, ry, 0, 0, 7); g.fill();
  g.fillStyle = color;
  g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill();
  g.restore();
}

// rough-edged brush blob (the purple splash behind the flyer character)
function blob(cx, cy, rx, ry, color, wobble = 0.18, drips = 3) {
  g.fillStyle = color;
  g.beginPath();
  const n = 60, ph = [rr(0, 6), rr(0, 6), rr(0, 6)];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + wobble * (Math.sin(a * 3 + ph[0]) * 0.5 + Math.sin(a * 7 + ph[1]) * 0.3 + Math.sin(a * 13 + ph[2]) * 0.2) + rr(-0.03, 0.03);
    const x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.closePath(); g.fill();
  for (let i = 0; i < drips; i++) { // drips / splatter
    const a = rr(0, Math.PI * 2), d = rr(1.05, 1.35);
    g.beginPath(); g.arc(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, rr(3, 9) * (rx / 300 + 0.5), 0, 7); g.fill();
  }
}

function outlineTriangle(pts, color, width) {
  g.save();
  g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'miter';
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke();
  g.restore();
}

// text with a misregistered second impression behind it
function printText(text, x, y, font, color, shadow, off, opts = {}) {
  g.save();
  g.font = font;
  g.textAlign = opts.align || 'left'; g.textBaseline = opts.baseline || 'alphabetic';
  if (opts.skew) { g.translate(x, y); g.transform(1, 0, opts.skew, 1, 0, 0); x = 0; y = 0; }
  if (shadow) { g.fillStyle = shadow; g.fillText(text, x + off, y + off * 0.8); }
  g.fillStyle = color; g.fillText(text, x, y);
  g.restore();
}

function fitFont(text, fontFn, maxW, size) {
  do { g.font = fontFn(size); } while (g.measureText(text).width > maxW && --size > 6);
  return size;
}

// draw img into rect like object-fit: cover, centered on the focal point
function drawCover(img, x, y, w, h, fx = 0.5, fy = 0.5, zoom = 1) {
  const s = Math.max(w / img.width, h / img.height) * zoom;
  const sw = w / s, sh = h / s;
  const sx = Math.max(0, Math.min(img.width - sw, img.width * fx - sw / 2));
  const sy = Math.max(0, Math.min(img.height - sh, img.height * fy - sh / 2));
  g.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}
