/**
 * hanukkahArt.js — שלב 11: נס פך השמן.
 *
 * ירושלים וחצר בית ה׳ בימי החשמונאים. העולם מצויר בצבע מלא, ושכבת "טיהור"
 * מעליו מאפירה כל אזור שעוד לא טוהר; כשמשלימים את משימת האזור, הצבע חוזר.
 * אין במשחק פסלים, חיילים או מראות חילול: העשן האפור מסמל את הטומאה,
 * ואור המטה מפזר אותו. המחשה, לא שחזור.
 */

import { circle, glow, text, hashNoise, roundRect } from './art.js';
import { artTime } from './visualMotion.js';

export const T11 = { city: [0, 79], court: [80, 169], chambers: [170, 299] };
const zoneOf = c => c <= T11.city[1] ? 'city' : c <= T11.court[1] ? 'court' : 'chambers';

export function drawHanukkahBackdrop(ctx, W, H, camX, camY, time, menorahLit = 0) {
  const t = artTime(time);
  const mid = (camX + W / 2) / 32;
  const inside = Math.max(0, Math.min(1, (mid - 172) / 14));   // the chambers are an indoor stone hall
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#5aa6dc'); sky.addColorStop(0.62, '#bfe0f4'); sky.addColorStop(1, '#f6ead0');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // winter sun (Kislev) and soft clouds
  glow(ctx, W * 0.22 - camX * 0.01, 92, 120, '#fff2c0', 0.55);
  circle(ctx, W * 0.22 - camX * 0.01, 92, 30, '#fff6d8');
  for (let i = 0; i < 5; i++) {
    const x = ((i * 320 - camX * 0.05 + t * 4) % (W + 320) + W + 320) % (W + 320) - 160;
    for (let k = 0; k < 4; k++) circle(ctx, x + k * 28, 70 + (i % 3) * 26 - (k % 2) * 9, 20, 'rgba(255,255,255,0.9)');
  }
  // the hills around Jerusalem, with olive groves
  ctx.fillStyle = '#9fbf8c';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W + 8; x += 8) {
    const wx = (x + camX * 0.1) * 0.0045;
    ctx.lineTo(x, H * 0.6 - camY * 0.08 - Math.sin(wx) * 28 - Math.sin(wx * 2.6) * 10);
  }
  ctx.lineTo(W, H); ctx.fill();
  for (let i = 0; i < 26; i++) {
    const x = ((i * 70 - camX * 0.1) % (W + 140) + W + 140) % (W + 140) - 70;
    circle(ctx, x, H * 0.6 - camY * 0.08 + 8 + hashNoise(i, 4) * 14, 7, '#7a9c66');
  }
  // the House on the mountain, seen from the city
  const hx = 2900 - camX * 0.3, hy = H * 0.62 - camY * 0.18;
  if (hx > -260 && hx < W + 260 && inside < 1) {
    ctx.save(); ctx.globalAlpha = 1 - inside;
    ctx.fillStyle = '#efe6cf'; ctx.fillRect(hx - 170, hy - 40, 340, 40);
    ctx.fillStyle = '#f5eedc'; ctx.fillRect(hx - 110, hy - 150, 220, 110);
    ctx.fillStyle = '#ece0be'; ctx.fillRect(hx - 50, hy - 210, 100, 60);
    ctx.fillStyle = '#d9b75a'; ctx.fillRect(hx - 110, hy - 156, 220, 6); ctx.fillRect(hx - 50, hy - 216, 100, 6);
    ctx.fillStyle = '#c9b48a'; ctx.fillRect(hx - 18, hy - 100, 36, 60);
    ctx.restore();
  }
  // city houses of Jerusalem stone
  const cityAlpha = Math.max(0, Math.min(1, (96 - mid) / 24));
  if (cityAlpha > 0) {
    ctx.save(); ctx.globalAlpha = cityAlpha;
    for (let i = 0; i < 22; i++) {
      const x = i * 110 - camX * 0.32 + hashNoise(i, 7) * 40, h = 56 + hashNoise(i, 8) * 60, y = H * 0.72 - camY * 0.2;
      if (x < -90 || x > W + 90) continue;
      ctx.fillStyle = hashNoise(i, 9) > 0.5 ? '#ead8b0' : '#e2cc9e'; ctx.fillRect(x, y - h, 76, h + 220);
      ctx.fillStyle = '#b89a66'; ctx.fillRect(x + 12, y - h + 16, 12, 16); ctx.fillRect(x + 48, y - h + 16, 12, 16);
      ctx.fillStyle = '#9a7a4a'; ctx.fillRect(x + 30, y - 30, 16, 30);
      if (hashNoise(i, 10) > 0.55) {   // a family's Hanukkah lamp in the window — a later custom, shown as decoration
        glow(ctx, x + 18, y - h + 24, 12, '#ffcf6a', 0.5 + 0.2 * Math.sin(t * 6 + i));
      }
    }
    ctx.restore();
  }
  // the courtyard colonnade
  const courtAlpha = Math.max(0, Math.min(1, 1 - Math.abs(mid - 125) / 70)) * (1 - inside);
  if (courtAlpha > 0) {
    ctx.save(); ctx.globalAlpha = courtAlpha;
    const y = H * 0.74 - camY * 0.25;
    ctx.fillStyle = '#e8dcbc'; ctx.fillRect(0, y - 150, W, 22);
    for (let i = 0; i < 16; i++) {
      const x = ((i * 90 - camX * 0.4) % (W + 90) + W + 90) % (W + 90) - 45;
      ctx.fillStyle = '#efe5c8'; ctx.fillRect(x - 9, y - 128, 18, 160);
      ctx.fillStyle = '#d6c69c'; ctx.fillRect(x - 13, y - 132, 26, 6);
    }
    ctx.restore();
  }
  // the chambers: an indoor hall of dressed stone, lit by small windows
  if (inside > 0) {
    ctx.save(); ctx.globalAlpha = inside;
    ctx.fillStyle = '#cdbb94'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(140,118,80,0.45)'; ctx.lineWidth = 1;
    const ox = -(camX * 0.6) % 64, oy = -(camY * 0.6) % 32;
    for (let r = -1; r < H / 32 + 2; r++) for (let k = -1; k < W / 64 + 2; k++) {
      ctx.strokeRect(ox + k * 64 + (r % 2) * 32, oy + r * 32, 64, 32);
    }
    for (let i = 0; i < 6; i++) {
      const x = ((i * 220 - camX * 0.6) % (W + 220) + W + 220) % (W + 220) - 110;
      ctx.fillStyle = '#9fd0ec'; ctx.fillRect(x, 70, 26, 40);
      glow(ctx, x + 13, 90, 60, '#fff1c0', 0.35);
    }
    if (menorahLit > 0) glow(ctx, W / 2, H / 2, W * 0.7, '#ffe6a0', 0.25 * menorahLit);
    ctx.restore();
  }
}

/** אבן ירושלמית בחוץ, אבן מסותתת חלקה בלשכות, ושערים כבדים ('B'). */
export function hanukkahTilePainter(ctx, ch, x, y, col, row, layer, map) {
  if (ch !== '#' && ch !== 'B') return false;
  const n = hashNoise(col, row), top = !map.isSolid(col, row - 1);
  if (ch === 'B') {
    const g = ctx.createLinearGradient(x, 0, x + 32, 0);
    g.addColorStop(0, '#7a5a34'); g.addColorStop(0.5, '#a7804c'); g.addColorStop(1, '#7a5a34');
    ctx.fillStyle = g; ctx.fillRect(x, y, 32, 32);
    ctx.fillStyle = '#4e3a22'; ctx.fillRect(x, y + 13, 32, 5);
    circle(ctx, x + 8, y + 15, 2.5, '#d8b46a'); circle(ctx, x + 24, y + 15, 2.5, '#d8b46a');
    ctx.strokeStyle = '#5a4428'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, 31, 31);
    return true;
  }
  if (zoneOf(col) === 'chambers') {
    ctx.fillStyle = n > 0.5 ? '#d8c6a0' : '#d0bd95'; ctx.fillRect(x, y, 32, 32);
    ctx.strokeStyle = '#ad9668'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, 31, 31);
    if (top) { ctx.fillStyle = '#ecdcb6'; ctx.fillRect(x, y, 32, 4); }
  } else {
    ctx.fillStyle = n > 0.5 ? '#ecdcb4' : '#e2cfa2'; ctx.fillRect(x, y, 32, 32);
    ctx.strokeStyle = '#c6aa72'; ctx.lineWidth = 1;
    ctx.strokeRect(x + (row % 2) * 16, y + 1, 30, 14); ctx.strokeRect(x, y + 16, 30, 14);
    if (top) { ctx.fillStyle = '#f8eccc'; ctx.fillRect(x, y, 32, 3); }
  }
  return true;
}

/**
 * שכבת הטיהור: מאפירה כל אזור לפי `1 - purify`. משתמשת בהרכבת 'saturation'
 * (אפור מעל צבע = גוון בלי רוויה), עם קצוות רכים בגבולות האזורים.
 */
export function drawPurifyOverlay(ctx, zones, camX, W, H) {
  const first = Math.min(...zones.map(z => z.x0)), last = Math.max(...zones.map(z => z.x1));
  ctx.save();
  ctx.globalCompositeOperation = 'saturation';
  for (const z of zones) {
    const a = 1 - z.purify;
    if (a <= 0.01) continue;
    const x0 = z.x0 - camX, x1 = z.x1 - camX;
    if (x1 < 0 || x0 > W) continue;
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    const edge = Math.min(0.45, 48 / Math.max(1, x1 - x0));
    // soft edges only between zones; the map's own ends stay fully grey
    g.addColorStop(0, `rgba(128,128,128,${z.x0 <= first ? a : 0})`);
    g.addColorStop(edge, `rgba(128,128,128,${a})`);
    g.addColorStop(1 - edge, `rgba(128,128,128,${a})`);
    g.addColorStop(1, `rgba(128,128,128,${z.x1 >= last ? a : 0})`);
    ctx.fillStyle = g;
    ctx.fillRect(Math.max(0, x0), 0, Math.min(W, x1) - Math.max(0, x0), H);
  }
  ctx.restore();
  // a faint grey veil, so an unpurified zone also reads as dimmer, not only paler
  ctx.save();
  for (const z of zones) {
    const a = (1 - z.purify) * 0.18;
    if (a <= 0.005) continue;
    const x0 = Math.max(0, z.x0 - camX), x1 = Math.min(W, z.x1 - camX);
    if (x1 <= x0) continue;
    ctx.fillStyle = `rgba(70,66,62,${a})`; ctx.fillRect(x0, 0, x1 - x0, H);
  }
  ctx.restore();
}

/** אבן שלמה (גוויל) לבנייה: עגולה, בלי סימני כלי */
export function drawWholeStone(ctx, x, y, size, t) {
  const cx = x + size / 2, cy = y + size / 2 + Math.sin(t * 3) * 2;
  glow(ctx, cx, cy, size * 1.2, '#fff6d8', 0.35);
  ctx.fillStyle = '#efe6d2';
  ctx.beginPath(); ctx.ellipse(cx, cy, size * 0.55, size * 0.42, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a99a7a'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath(); ctx.ellipse(cx - 4, cy - 4, size * 0.2, size * 0.1, 0.2, 0, Math.PI * 2); ctx.fill();
}

/** אבן מסותתת בברזל: פינות חדות וקווי אזמל — אינה מתאימה למזבח */
export function drawIronStone(ctx, x, y, size, t, rejected) {
  const cx = x + size / 2, cy = y + size / 2;
  ctx.fillStyle = '#d6cdb8'; ctx.fillRect(cx - size * 0.5, cy - size * 0.38, size, size * 0.76);
  ctx.strokeStyle = '#8a7e66'; ctx.lineWidth = 1.5; ctx.strokeRect(cx - size * 0.5, cy - size * 0.38, size, size * 0.76);
  ctx.strokeStyle = '#6e6658'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) {
    const sx = cx - size * 0.38 + i * size * 0.24;
    ctx.beginPath(); ctx.moveTo(sx, cy - size * 0.3); ctx.lineTo(sx + 4, cy + size * 0.3); ctx.stroke();
  }
  // a little iron chisel resting on the stone
  ctx.fillStyle = '#6f7880'; ctx.fillRect(cx + size * 0.2, cy - size * 0.62, 4, 12);
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(cx + size * 0.2 - 1, cy - size * 0.8, 6, 7);
  if (rejected) text(ctx, '✗', cx, cy - size * 0.9 + Math.sin(t * 3) * 2, { size: 16, color: '#b04a3a' });
}

/** מגילת רמז קטנה עם חותם */
export function drawClueScroll(ctx, x, y, size, t) {
  const cx = x + size / 2, cy = y + size / 2 + Math.sin(t * 3) * 3;
  glow(ctx, cx, cy, size * 1.6, '#fff0a8', 0.5 + 0.15 * Math.sin(t * 4));
  ctx.fillStyle = '#f6e8c4'; ctx.fillRect(cx - size * 0.5, cy - size * 0.35, size, size * 0.7);
  ctx.fillStyle = '#d9c08a'; ctx.fillRect(cx - size * 0.58, cy - size * 0.42, 5, size * 0.84); ctx.fillRect(cx + size * 0.5, cy - size * 0.42, 5, size * 0.84);
  ctx.strokeStyle = '#a8905c'; ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(cx - size * 0.35, cy - 4 + i * 4); ctx.lineTo(cx + size * 0.3, cy - 4 + i * 4); ctx.stroke(); }
  circle(ctx, cx + size * 0.2, cy + size * 0.22, 4, '#b8332a');
}

/** אתר המזבח בחצר: סימון מקווקו עם מונה האבנים, ואחרי הבנייה — מזבח אבנים שלמות עם אש */
export function drawAltarSite(ctx, site, camX, camY, stones, required, built, time) {
  const t = artTime(time);
  const x = site.x - camX, gy = site.ground - camY;
  if (x < -160 || x > 1120) return;
  if (!built) {
    ctx.save(); ctx.setLineDash([6, 5]); ctx.strokeStyle = '#8a7650'; ctx.lineWidth = 2;
    ctx.strokeRect(x - 56, gy - 60, 112, 60); ctx.restore();
    for (let i = 0; i < Math.min(stones, required); i++) {
      const sx = x - 40 + (i % 3) * 40, sy = gy - 14 - Math.floor(i / 3) * 24;
      ctx.fillStyle = '#efe6d2'; ctx.beginPath(); ctx.ellipse(sx, sy, 18, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a99a7a'; ctx.lineWidth = 1; ctx.stroke();
    }
    text(ctx, `${Math.min(stones, required)}/${required}`, x, gy - 84 + Math.sin(t * 3) * 2, { size: 16, color: '#fff3c4' });
    return;
  }
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - (r === 2 ? 1 : 0); k++) {
    const sx = x - 48 + k * 32 + (r % 2) * 16, sy = gy - 14 - r * 22;
    ctx.fillStyle = hashNoise(k, r) > 0.5 ? '#f1e9d6' : '#e6dcc4';
    ctx.beginPath(); ctx.ellipse(sx, sy, 17, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a99a7a'; ctx.lineWidth = 1; ctx.stroke();
  }
  // ramp (כבש) on the south side
  ctx.fillStyle = '#e2d7bd'; ctx.beginPath(); ctx.moveTo(x + 56, gy); ctx.lineTo(x + 118, gy); ctx.lineTo(x + 56, gy - 50); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const fx = x - 30 + i * 15, h = 22 + Math.sin(t * 7 + i * 1.7) * 7;
    ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(fx - 7, gy - 66); ctx.quadraticCurveTo(fx, gy - 66 - h * 1.4, fx + 7, gy - 66); ctx.fill();
    ctx.fillStyle = '#fff1a0'; ctx.beginPath(); ctx.moveTo(fx - 3, gy - 66); ctx.quadraticCurveTo(fx, gy - 66 - h * 0.8, fx + 3, gy - 66); ctx.fill();
  }
  glow(ctx, x, gy - 80, 80, '#ffcf70', 0.35);
}

/** מחבוא הפכים בלשכה: גומחה בקיר עם כדים; אחרי ההצלחה — פך קטן זוהר */
export function drawJarNiche(ctx, c, camX, camY, done, time) {
  const t = artTime(time);
  const x = c.x - camX, y = c.y - camY;
  ctx.fillStyle = '#7d6a4a'; roundRect(ctx, x - 20, y + 10, c.w + 40, c.h - 10, 10); ctx.fill();
  ctx.fillStyle = '#3e3324'; roundRect(ctx, x - 10, y + 20, c.w + 20, c.h - 24, 8); ctx.fill();
  const jars = [[0.1, 1.2], [0.35, 0.8], [0.6, 1.05], [0.85, 0.75]];
  for (const [fx, s] of jars) {
    const jx = x + c.w * fx, jy = y + c.h - 6;
    ctx.fillStyle = done ? '#8a6a44' : '#a07a4c';
    ctx.beginPath(); ctx.ellipse(jx, jy - 16 * s, 10 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(jx - 4 * s, jy - 36 * s, 8 * s, 8 * s);
  }
  if (done) {
    const jx = x + c.w / 2, jy = y + c.h * 0.45 + Math.sin(t * 2) * 3;
    glow(ctx, jx, jy, 46, '#ffe08a', 0.7);
    drawSmallJar(ctx, jx, jy, 1, true);
  } else {
    text(ctx, '🔍', x + c.w / 2, y - 6 + Math.sin(t * 3) * 3, { size: 20, outline: null });
  }
}

/** פך קטן; `sealed` מוסיף חותם אדום על הפקק */
export function drawSmallJar(ctx, cx, cy, s = 1, sealed = true) {
  ctx.fillStyle = '#c89a5a';
  ctx.beginPath(); ctx.ellipse(cx, cy + 6 * s, 11 * s, 14 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(cx - 4 * s, cy - 14 * s, 8 * s, 10 * s);
  ctx.strokeStyle = '#8a6232'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx, cy + 6 * s, 11 * s, 14 * s, 0, 0, Math.PI * 2); ctx.stroke();
  if (sealed) circle(ctx, cx, cy - 15 * s, 4.5 * s, '#b8332a');
}

/** המנורה בלשכה אחרי מציאת הפך: שבעה קנים מוארים */
export function drawRestoredMenorah(ctx, x, groundY, camX, camY, lit, time) {
  const t = artTime(time);
  const cx = x - camX, gy = groundY - camY;
  if (cx < -120 || cx > 1080) return;
  ctx.strokeStyle = '#d9b04a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, gy - 8); ctx.lineTo(cx, gy - 110); ctx.stroke();
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath(); ctx.arc(cx, gy - 110, i * 18, Math.PI, 0, true); ctx.stroke();
  }
  ctx.fillStyle = '#c99a30'; ctx.fillRect(cx - 24, gy - 10, 48, 10);
  for (let i = -3; i <= 3; i++) {
    const fx = cx + i * 18, fy = gy - 112 - (i === 0 ? 0 : 0);
    ctx.fillStyle = '#e9c45a'; ctx.fillRect(fx - 5, fy - 4, 10, 5);
    if (lit > 0) {
      ctx.save(); ctx.globalAlpha = Math.min(1, lit);
      glow(ctx, fx, fy - 12, 24, '#ffd77a', 0.6);
      ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(fx - 4, fy - 4); ctx.quadraticCurveTo(fx + Math.sin(t * 8 + i) * 2, fy - 22, fx + 4, fy - 4); ctx.fill();
      ctx.restore();
    }
  }
  ctx.lineCap = 'butt';
}

/** ענן עשן אפור — סמל הטומאה; אור מפזר אותו */
export function drawSmoke(ctx, x, y, w, h, { animTime = 0 } = {}) {
  const cx = x + w / 2, cy = y + h / 2;
  for (let i = 0; i < 5; i++) {
    const a = animTime * 1.6 + i * 1.3;
    circle(ctx, cx + Math.cos(a) * w * 0.25, cy + Math.sin(a * 1.3) * h * 0.2, w * (0.26 + 0.05 * Math.sin(a * 2)), `rgba(92,90,96,${0.55 - i * 0.05})`);
  }
  circle(ctx, cx - 4, cy - 2, 2, '#e8e2d0'); circle(ctx, cx + 4, cy - 2, 2, '#e8e2d0');
}

/** עכבר קטן בלשכות */
export function drawMouse(ctx, x, y, w, h, { facing = 1, animTime = 0 } = {}) {
  const cx = x + w / 2, by = y + h;
  ctx.save(); ctx.translate(cx, by); ctx.scale(facing, 1);
  ctx.fillStyle = '#8e8478'; ctx.beginPath(); ctx.ellipse(0, -7, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
  circle(ctx, 10, -9, 5, '#8e8478'); circle(ctx, 9, -14, 3, '#c9a8a0');
  circle(ctx, 12, -10, 1.2, '#1e1a16');
  ctx.strokeStyle = '#8e8478'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-11, -6); ctx.quadraticCurveTo(-20, -12 + Math.sin(animTime * 10) * 3, -24, -4); ctx.stroke();
  ctx.restore();
}
