'use strict';
// Generates a 1200x630 social preview card per suit: public/images/og/suits/<slug>.jpg
// Run: node scripts/generate-og-suits.js   (canvas is a devDependency; output is committed)
const { createCanvas, loadImage, registerFont } = require('canvas');
const path = require('path');
const fs = require('fs');
const suits = require('../data/suits');

const F = path.join(__dirname, 'fonts');
registerFont(path.join(F, 'BebasNeue-Regular.ttf'), { family: 'Bebas Neue' });
registerFont(path.join(F, 'SpaceMono-Regular.ttf'), { family: 'Space Mono' });
registerFont(path.join(F, 'SpaceMono-Bold.ttf'), { family: 'Space Mono', weight: 'bold' });
registerFont(path.join(F, 'Inter-Regular.ttf'), { family: 'Inter' });

const OUT = path.join(__dirname, '../public/images/og/suits');
const IMG = path.join(__dirname, '../public/images/suits');
const W = 1200, H = 630;
const COLORS = { cyan: '#00c8d7', gold: '#c9a84c', red: '#b83030', purple: '#8b7fff', green: '#4caf82', white: '#f0ede6' };
const NATION = { us: 'UNITED STATES', soviet: 'SOVIET / RUSSIA', china: 'CHINA', esa: 'EUROPE' };

function fitText(ctx, text, maxW, size, family) {
  let s = size;
  do { ctx.font = `${s}px "${family}"`; s -= 2; } while (ctx.measureText(text).width > maxW && s > 40);
  return s + 2;
}

function wrap(ctx, text, maxW) {
  const words = text.split(' '); const lines = []; let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

function silhouette(ctx, cx, color) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.globalAlpha = 0.6;
  ctx.beginPath(); ctx.ellipse(cx, 175, 58, 64, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 70, 250); ctx.lineTo(cx - 62, 400); ctx.lineTo(cx + 62, 400); ctx.lineTo(cx + 70, 250); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 70, 255); ctx.lineTo(cx - 105, 390); ctx.moveTo(cx + 70, 255); ctx.lineTo(cx + 105, 390); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 30, 400); ctx.lineTo(cx - 36, 540); ctx.moveTo(cx + 30, 400); ctx.lineTo(cx + 36, 540); ctx.stroke();
  ctx.restore();
}

async function card(s) {
  const canvas = createCanvas(W, H); const ctx = canvas.getContext('2d');
  const accent = COLORS[s.color] || COLORS.cyan;
  ctx.fillStyle = '#0b0c10'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // Right: suit photo (black background) or outline
  const imgPath = path.join(IMG, s.slug + '.jpg');
  const right = 930;
  if (fs.existsSync(imgPath)) {
    const img = await loadImage(imgPath);
    const h = 560, w = img.width * (h / img.height);
    ctx.drawImage(img, right - w / 2, 35, w, h);
  } else {
    silhouette(ctx, right, accent);
  }

  // Left text block
  const L = 70, maxW = 700;
  ctx.fillStyle = accent; ctx.fillRect(L, 78, 46, 3);
  ctx.font = 'bold 18px "Space Mono"'; ctx.fillStyle = accent;
  const eyebrow = [NATION[s.nation] || s.nation.toUpperCase(), String(s.category || '').toUpperCase(), s.firstUse].filter(Boolean).join('  ·  ');
  ctx.fillText(eyebrow, L + 62, 88);

  const size = fitText(ctx, s.name.toUpperCase(), maxW, 132, 'Bebas Neue');
  ctx.fillStyle = '#ffffff'; ctx.font = `${size}px "Bebas Neue"`;
  ctx.fillText(s.name.toUpperCase(), L, 120 + size * 0.82);

  ctx.font = '26px "Inter"'; ctx.fillStyle = 'rgba(240,237,230,0.78)';
  const sub = [s.program, s.manufacturer].filter(Boolean).join('  ·  ');
  let y = 150 + size * 0.82 + 22;
  for (const line of wrap(ctx, sub, maxW).slice(0, 2)) { ctx.fillText(line, L, y); y += 36; }

  const specs = [
    s.pressurePsi != null && ['PRESSURE', `${s.pressurePsi} PSI`],
    (s.systemMassLb || s.massLb) != null && ['MASS', `${s.systemMassLb || s.massLb} LB`],
    s.evaDurationHr != null && ['EVA', `${s.evaDurationHr} HR`],
    !s.pressurePsi && s.era && ['ERA', s.era],
    s.status && ['STATUS', s.status],
  ].filter(Boolean).slice(0, 3);
  let x = L; const sy = 470;
  for (const [k, v] of specs) {
    ctx.font = '14px "Space Mono"'; ctx.fillStyle = 'rgba(240,237,230,0.5)'; ctx.fillText(k, x, sy);
    ctx.font = 'bold 22px "Space Mono"'; ctx.fillStyle = '#f0ede6'; ctx.fillText(String(v).toUpperCase(), x, sy + 32);
    x += Math.max(150, ctx.measureText(String(v).toUpperCase()).width + 44);
  }

  ctx.strokeStyle = 'rgba(201,168,76,0.3)'; ctx.beginPath(); ctx.moveTo(L, 560); ctx.lineTo(760, 560); ctx.stroke();
  ctx.font = '17px "Space Mono"'; ctx.fillStyle = 'rgba(0,200,215,0.8)';
  ctx.fillText('THESPACESUITS.COM  //  ENGINEERING ARCHIVE', L, 592);

  fs.writeFileSync(path.join(OUT, s.slug + '.jpg'), canvas.toBuffer('image/jpeg', { quality: 0.86 }));
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const s of suits) { await card(s); console.log('✓', s.slug); }
})();
