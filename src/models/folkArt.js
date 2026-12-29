// ==========================================
// OG_RACE - BANGLADESHI RICKSHAW & TRUCK ART
// Canvas painters: flowers, elephants, borders, sunsets and lettering
// ==========================================

export const BN = '"Hind Siliguri","Noto Sans Bengali","Nirmala UI","Kohinoor Bangla","Bangla Sangam MN",sans-serif';

// Safari before 16 has no roundRect
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r = 0) {
    const [a, b, c, d] = Array.isArray(r) ? [0, 1, 2, 3].map((i) => r[i % r.length]) : [r, r, r, r];
    this.moveTo(x + a, y); this.arcTo(x + w, y, x + w, y + h, b); this.arcTo(x + w, y + h, x, y + h, c);
    this.arcTo(x, y + h, x, y, d); this.arcTo(x, y, x + w, y, a); this.closePath();
  };
}

export function flower(g, x, y, r, petal, core = '#ffd23f', n = 8, edge = '#ffffff') {
  g.save(); g.translate(x, y);
  for (let i = 0; i < n; i++) {
    g.save(); g.rotate((i / n) * Math.PI * 2);
    g.fillStyle = edge; g.beginPath(); g.ellipse(r * 0.58, 0, r * 0.46, r * 0.25, 0, 0, 7); g.fill();
    g.fillStyle = petal; g.beginPath(); g.ellipse(r * 0.56, 0, r * 0.39, r * 0.19, 0, 0, 7); g.fill();
    g.restore();
  }
  g.fillStyle = core; g.beginPath(); g.arc(0, 0, r * 0.27, 0, 7); g.fill();
  g.strokeStyle = 'rgba(60,20,0,.55)'; g.lineWidth = r * 0.05; g.stroke();
  g.restore();
}

export function leaf(g, x, y, len, ang, col = '#2f9e44') {
  g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = col;
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -len * 0.3, len, 0); g.quadraticCurveTo(len * 0.5, len * 0.3, 0, 0); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = Math.max(1, len * 0.04); g.beginPath(); g.moveTo(len * 0.1, 0); g.lineTo(len * 0.85, 0); g.stroke();
  g.restore();
}

export function sprig(g, x, y, r, petal, core) {
  [-2.5, -0.65, 2.5, 0.65].forEach((a) => leaf(g, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.95, a));
  flower(g, x, y, r, petal, core);
}

export function lotus(g, x, y, r, col = '#d6337c', light = '#ffd6e7') {
  g.save(); g.translate(x, y);
  [-1.15, 1.15, -0.62, 0.62, 0].forEach((a, i) => {
    g.save(); g.rotate(a); g.fillStyle = light; g.beginPath(); g.ellipse(0, -r * 0.5, r * 0.27, r * 0.55, 0, 0, 7); g.fill();
    g.fillStyle = col; g.beginPath(); g.ellipse(0, -r * 0.46, r * 0.2, r * 0.46, 0, 0, 7); g.fill(); g.restore();
  });
  g.restore();
}

export function elephant(g, x, y, s, body = '#6b5fa8', cloth = '#e03131', dir = 1) {
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  g.fillStyle = body;
  g.beginPath(); g.ellipse(0, 0, 0.5, 0.33, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(0.52, -0.12, 0.24, 0.25, 0, 0, 7); g.fill();
  [-0.36, -0.14, 0.14, 0.33].forEach((lx) => g.fillRect(lx - 0.07, 0.1, 0.14, 0.42));
  g.strokeStyle = body; g.lineWidth = 0.12; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0.7, -0.08); g.quadraticCurveTo(0.92, 0.12, 0.8, 0.4); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(0.42, -0.1, 0.13, 0.19, 0.2, 0, 7); g.fill();
  g.fillStyle = '#ffd43b'; g.fillRect(-0.28, -0.35, 0.5, 0.46); g.fillStyle = cloth; g.fillRect(-0.23, -0.32, 0.4, 0.38);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(-0.03, -0.13, 0.08, 0, 7); g.fill();
  g.fillStyle = '#111'; g.beginPath(); g.arc(0.6, -0.17, 0.03, 0, 7); g.fill();
  g.restore();
}

export function dots(g, x, y, w, step, r, cols) {
  for (let i = 0, k = x + step / 2; k < x + w; k += step, i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(k, y, r, 0, 7); g.fill(); }
}

export function scallops(g, x, y, w, step, h, cols) {
  for (let i = 0, k = x; k < x + w - 1; k += step, i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(k + step / 2, y, h, 0, Math.PI); g.fill(); }
}

export function stripes(g, x, y, w, h, step, cols) {
  for (let i = 0, k = x; k < x + w; k += step, i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(k, y, step + 1, h); }
}

/** Sign-painter lettering: drop shade, outline, fill; shrinks to maxW */
export function lettering(g, text, x, y, px, { fill = '#fff', edge = '#7a1210', shade = null, maxW = 0, font = BN, weight = 800 } = {}) {
  g.save(); g.translate(x, y);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.font = `${weight} ${px}px ${font}`;
  const w = g.measureText(text).width;
  if (maxW && w > maxW) { px *= maxW / w; g.font = `${weight} ${px}px ${font}`; }
  if (shade) { g.fillStyle = g.strokeStyle = shade; g.lineWidth = px * 0.2; g.strokeText(text, px * 0.06, px * 0.07); }
  g.strokeStyle = edge; g.lineWidth = px * 0.17; g.strokeText(text, 0, 0);
  g.fillStyle = fill; g.fillText(text, 0, 0);
  g.restore();
}

export function dashedRect(g, x, y, w, h, r, col, lw) {
  g.save(); g.strokeStyle = col; g.lineWidth = lw; g.setLineDash([lw * 2.6, lw * 1.8]);
  g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); g.restore();
}

/** Classic rickshaw back-panel painting: sunrise, river, village homes */
export function sunriseScene(g, w, h) {
  const sky = g.createLinearGradient(0, 0, 0, h * 0.5);
  sky.addColorStop(0, '#39a9b7'); sky.addColorStop(1, '#bfe6df');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const cx = w * 0.5, cy = h * 0.5;
  g.save(); g.beginPath(); g.rect(0, 0, w, cy); g.clip();
  g.strokeStyle = '#fff6c9'; g.lineWidth = h * 0.012;
  for (let i = 0; i < 46; i++) { const a = Math.PI + (i / 45) * Math.PI; g.beginPath(); g.moveTo(cx + Math.cos(a) * h * 0.4, cy + Math.sin(a) * h * 0.4); g.lineTo(cx + Math.cos(a) * h * 0.62, cy + Math.sin(a) * h * 0.62); g.stroke(); }
  const sun = g.createRadialGradient(cx, cy, 0, cx, cy, h * 0.42);
  sun.addColorStop(0, '#f0471f'); sun.addColorStop(0.55, '#ff9a1f'); sun.addColorStop(1, '#ffe45c');
  g.fillStyle = sun; g.beginPath(); g.arc(cx, cy, h * 0.42, 0, 7); g.fill();
  [[0.16, 0.26, 1], [0.36, 0.13, 0.7], [0.82, 0.14, 0.75], [0.7, 0.33, 0.5]].forEach(([x, y, s]) => {
    g.fillStyle = '#4e93cf'; [[-0.07, 0.02, 0.05], [0, 0, 0.075], [0.07, 0.02, 0.055]].forEach(([a, b, r]) => { g.beginPath(); g.arc(w * x + a * h * 2 * s, h * y + b * h * s, r * h * 1.7 * s, 0, 7); g.fill(); });
    g.fillStyle = '#ffffff'; [[-0.07, 0, 0.045], [0, -0.03, 0.065], [0.07, 0, 0.045]].forEach(([a, b, r]) => { g.beginPath(); g.arc(w * x + a * h * 2 * s, h * y + b * h * s, r * h * 1.6 * s, 0, 7); g.fill(); });
  });
  g.restore();
  g.fillStyle = '#1f86b8'; g.fillRect(0, cy, w, h);
  g.strokeStyle = '#c9f1ff'; g.lineWidth = h * 0.013;
  for (let r = 0; r < 9; r++) for (let i = 0; i < 16; i++) { const x = ((i + (r % 2) * 0.5) / 16) * w, y = cy + h * (0.045 + r * 0.05); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.028, y); g.stroke(); }
  g.fillStyle = '#7cb518'; g.beginPath(); g.moveTo(w, h * 0.62); g.quadraticCurveTo(w * 0.55, h * 0.74, w * 0.28, h); g.lineTo(w, h); g.fill();
  [[0.94, 0.52, 0.1], [0.86, 0.55, 0.08], [0.66, 0.52, 0.06]].forEach(([x, y, r]) => { g.fillStyle = '#1b7a35'; g.beginPath(); g.arc(w * x, h * y, h * r * 1.6, 0, 7); g.fill(); });
  [[0.5, '#2f7fc1'], [0.68, '#d6322b']].forEach(([x, roof]) => {
    g.fillStyle = '#f3b6d3'; g.fillRect(w * x, h * 0.64, w * 0.17, h * 0.17);
    g.fillStyle = roof; g.beginPath(); g.moveTo(w * (x - 0.02), h * 0.65); g.lineTo(w * (x + 0.035), h * 0.5); g.lineTo(w * (x + 0.155), h * 0.5); g.lineTo(w * (x + 0.19), h * 0.65); g.fill();
    g.fillStyle = '#4a2545'; g.fillRect(w * (x + 0.07), h * 0.69, w * 0.03, h * 0.12); g.fillRect(w * (x + 0.02), h * 0.69, w * 0.03, h * 0.05); g.fillRect(w * (x + 0.12), h * 0.69, w * 0.03, h * 0.05);
  });
}
