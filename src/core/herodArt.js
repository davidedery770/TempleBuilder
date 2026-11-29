/**
 * herodArt.js — שלב 12: תפארת הורדוס.
 *
 * הר הבית המורחב: הסטיו המלכותי עם שורות עמודים, רחבה גדולה, הסורג עם שלט האזהרה,
 * עזרת נשים וחמש עשרה המעלות אל שער ניקנור. שיש לבן־כחלחל "כמו גלי הים"
 * (בבא בתרא ד׳ ע״א). המחשה, לא שחזור.
 */

import { circle, glow, text, hashNoise, drawNPC } from './art.js';
import { artTime } from './visualMotion.js';

export const T12 = { stoa: [0, 109], plaza: [110, 209], courts: [210, 319] };
const zoneOf = c => c <= T12.stoa[1] ? 'stoa' : c <= T12.plaza[1] ? 'plaza' : 'courts';

export function drawHerodBackdrop(ctx, W, H, camX, camY, time) {
  const t = artTime(time);
  const mid = (camX + W / 2) / 32;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#5ea8d8'); sky.addColorStop(0.6, '#cfe6f6'); sky.addColorStop(1, '#f2f4f6');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  glow(ctx, W * 0.82, 80, 130, '#fff6d0', 0.6); circle(ctx, W * 0.82, 80, 30, '#fffbe8');
  for (let i = 0; i < 5; i++) {
    const x = ((i * 330 - camX * 0.05 + t * 5) % (W + 330) + W + 330) % (W + 330) - 165;
    for (let k = 0; k < 4; k++) circle(ctx, x + k * 28, 66 + (i % 3) * 24 - (k % 2) * 9, 19, 'rgba(255,255,255,0.92)');
  }
  // Mount of Olives across the valley, to the east
  ctx.fillStyle = '#a9c09a';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W + 8; x += 8) { const wx = (x + camX * 0.08) * 0.004; ctx.lineTo(x, H * 0.6 - camY * 0.06 - Math.sin(wx) * 24 - Math.sin(wx * 2.4) * 9); }
  ctx.lineTo(W, H); ctx.fill();
  // the House itself, white and gold, rising over the courts
  const hx = 2600 - camX * 0.3, hy = H * 0.66 - camY * 0.2;
  if (hx > -260 && hx < W + 260) {
    glow(ctx, hx, hy - 160, 220, '#fff4c8', 0.3 + 0.05 * Math.sin(t * 2));
    ctx.fillStyle = '#f7f3ea'; ctx.fillRect(hx - 120, hy - 230, 240, 230);
    ctx.fillStyle = '#efe8d6'; ctx.fillRect(hx - 70, hy - 270, 140, 40);
    ctx.fillStyle = '#e8c25a'; ctx.fillRect(hx - 120, hy - 236, 240, 6); ctx.fillRect(hx - 70, hy - 276, 140, 6);
    for (let i = 0; i < 16; i++) { ctx.fillStyle = '#e8c25a'; ctx.fillRect(hx - 118 + i * 15.5, hy - 244, 2, 8); }   // golden spikes on the roof
    ctx.fillStyle = '#d6b45a'; ctx.fillRect(hx - 24, hy - 160, 48, 160);
    ctx.fillStyle = '#c99a3a'; ctx.fillRect(hx - 30, hy - 168, 60, 8);
  }
  // the Royal Stoa: rows of columns under a long roof
  const stoaAlpha = Math.max(0, Math.min(1, (122 - mid) / 18));
  if (stoaAlpha > 0) {
    ctx.save(); ctx.globalAlpha = stoaAlpha;
    const y = H * 0.76 - camY * 0.35;
    ctx.fillStyle = '#e9e2d0'; ctx.fillRect(0, y - 250, W, 30);
    ctx.fillStyle = '#d8ccb0'; ctx.fillRect(0, y - 222, W, 6);
    for (const [k, alpha] of [[0.55, 0.55], [0.75, 1]]) {
      for (let i = 0; i < 20; i++) {
        const x = ((i * 70 - camX * k) % (W + 70) + W + 70) % (W + 70) - 35;
        ctx.globalAlpha = stoaAlpha * alpha;
        ctx.fillStyle = '#f3efe6'; ctx.fillRect(x - 8, y - 216, 16, 230);
        ctx.fillStyle = '#d9cfb6'; ctx.fillRect(x - 12, y - 220, 24, 8);   // Corinthian capital, simplified
        circle(ctx, x - 7, y - 214, 3, '#cbbf9e'); circle(ctx, x + 7, y - 214, 3, '#cbbf9e');
      }
    }
    ctx.restore();
  }
  // the outer wall of the courts across the plaza
  const courtsAlpha = Math.max(0, Math.min(1, (mid - 120) / 30));
  if (courtsAlpha > 0) {
    ctx.save(); ctx.globalAlpha = courtsAlpha;
    const y = H * 0.74 - camY * 0.25;
    ctx.fillStyle = '#efe9da'; ctx.fillRect(0, y - 120, W, 140);
    for (let i = 0; i < 14; i++) {
      const x = ((i * 120 - camX * 0.4) % (W + 120) + W + 120) % (W + 120) - 60;
      ctx.fillStyle = '#ddd2b8'; ctx.fillRect(x - 3, y - 120, 6, 140);
    }
    ctx.fillStyle = '#e2c46a'; ctx.fillRect(0, y - 124, W, 4);
    ctx.restore();
  }
}

/** שיש לבן וכחלחל בשורות מתחלפות, "כמו גלי הים"; 'P' (קהל) אינו מצויר כאריח */
export function herodTilePainter(ctx, ch, x, y, col, row, layer, map) {
  if (ch === 'P') return true;
  if (ch !== '#') return false;
  const top = !map.isSolid(col, row - 1), n = hashNoise(col, row);
  const blue = (row + (zoneOf(col) === 'courts' ? 1 : 0)) % 2 === 0;
  ctx.fillStyle = blue ? (n > 0.5 ? '#dfe8ee' : '#d6e2ea') : (n > 0.5 ? '#f6f3ec' : '#efebe2');
  ctx.fillRect(x, y, 32, 32);
  ctx.strokeStyle = blue ? '#b8c8d4' : '#d4ccbc'; ctx.lineWidth = 1;
  ctx.strokeRect(x + ((row % 2) * 16), y + 0.5, 32, 31);
  if (blue) {   // a soft wave line through the blue rows
    ctx.strokeStyle = 'rgba(120,150,180,0.35)';
    ctx.beginPath(); ctx.moveTo(x, y + 18);
    ctx.quadraticCurveTo(x + 8, y + 12 + Math.sin(col) * 2, x + 16, y + 18); ctx.quadraticCurveTo(x + 24, y + 24, x + 32, y + 18); ctx.stroke();
  }
  if (top) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 32, 3); }
  // the fifteen steps: every column is one step, with its own edge and riser line
  if (top && map.stepCols && col >= map.stepCols[0] && col <= map.stepCols[1]) {
    ctx.fillStyle = '#e8e2d4'; ctx.fillRect(x, y, 32, 32);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 32, 4);
    ctx.fillStyle = '#c8bea8'; ctx.fillRect(x, y + 4, 2, 28);
    text(ctx, String(col - map.stepCols[0] + 1), x + 16, y + 18, { size: 10, color: '#a89878', outline: null });
  }
  return true;
}

/** עמוד שיש קדמי בסטיו, עם כותרת — כותרות העמודים הן גם מדפים לטיפוס */
export function drawStoaColumn(ctx, x, topY, groundY, camX, camY) {
  const sx = x - camX;
  if (sx < -40 || sx > 1000) return;
  const y0 = topY - camY, y1 = groundY - camY;
  const g = ctx.createLinearGradient(sx - 10, 0, sx + 10, 0);
  g.addColorStop(0, '#d8d0c0'); g.addColorStop(0.5, '#fbf8f2'); g.addColorStop(1, '#d8d0c0');
  ctx.fillStyle = g; ctx.fillRect(sx - 10, y0, 20, y1 - y0);
  ctx.strokeStyle = 'rgba(160,150,130,0.4)'; ctx.lineWidth = 1;
  for (const dx of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(sx + dx, y0 + 8); ctx.lineTo(sx + dx, y1); ctx.stroke(); }
}

/** הסורג: גדר עץ נמוכה, ושלט האזהרה (שלטים כאלה נמצאו בחפירות, ביוונית) */
export function drawSoreg(ctx, x0, x1, groundY, camX, camY, signX) {
  const gy = groundY - camY;
  for (let x = x0; x <= x1; x += 14) {
    const sx = x - camX; if (sx < -20 || sx > 980) continue;
    ctx.fillStyle = '#a88a5a'; ctx.fillRect(sx, gy - 30, 3, 30);
  }
  const a = x0 - camX, b = x1 - camX;
  ctx.strokeStyle = '#a88a5a'; ctx.lineWidth = 2;
  for (const yy of [gy - 26, gy - 14]) { ctx.beginPath(); ctx.moveTo(a, yy); ctx.lineTo(b, yy); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(140,110,70,0.6)'; ctx.lineWidth = 1;
  for (let x = x0; x < x1; x += 14) { const sx = x - camX; ctx.beginPath(); ctx.moveTo(sx, gy - 26); ctx.lineTo(sx + 14, gy - 14); ctx.stroke(); }
  const s = signX - camX;
  if (s > -120 && s < 1080) {
    ctx.fillStyle = '#efe6cf'; ctx.fillRect(s - 52, gy - 96, 104, 50);
    ctx.strokeStyle = '#8a7450'; ctx.lineWidth = 2; ctx.strokeRect(s - 52, gy - 96, 104, 50);
    ctx.fillStyle = '#8a7450'; ctx.fillRect(s - 3, gy - 46, 6, 46);
    text(ctx, 'הַסּוֹרֵג', s, gy - 82, { size: 14, color: '#4a3a24', weight: '700', outline: null });
    text(ctx, 'נָכְרִי — עַד כָּאן', s, gy - 62, { size: 12, color: '#6a5a3a', outline: null });
  }
}

/**
 * חמש עשרה המעלות: האריחים עצמם מצוירים כמדרגות (ראו herodTilePainter), וכאן — תווי
 * השירה של הלויים מעליהן, ושער ניקנור מנחושת בראשן.
 */
export function drawFifteenSteps(ctx, x0, stepW, rise, groundY, camX, camY, time) {
  const t = artTime(time);
  for (let i = 1; i < 15; i += 3) {
    const sx = x0 + i * stepW - camX, top = groundY - (Math.floor(i / 5) + 1) * 32 - camY;
    if (sx < -40 || sx > 1000) continue;
    text(ctx, '♪', sx + stepW / 2, top - 40 + Math.sin(t * 3 + i) * 4, { size: 14, color: '#7a8aa8', outline: null });
  }
  const gx = x0 + 15 * stepW + 30 - camX, gy = groundY - 15 * rise - camY;
  if (gx > -120 && gx < 1080) {
    const g = ctx.createLinearGradient(gx - 40, 0, gx + 40, 0);
    g.addColorStop(0, '#b06e34'); g.addColorStop(0.5, '#f0b46a'); g.addColorStop(1, '#b06e34');
    ctx.fillStyle = g; ctx.fillRect(gx - 44, gy - 150, 16, 150); ctx.fillRect(gx + 28, gy - 150, 16, 150); ctx.fillRect(gx - 50, gy - 164, 100, 18);
    text(ctx, 'שַׁעַר נִיקָנוֹר', gx, gy - 176, { size: 13, color: '#6a4a2a', outline: null });
  }
}

/** שני אנשים שרבים בפתח; ענן קטן מעליהם עד שמשכינים שלום */
export function drawQuarrelPair(ctx, s, camX, camY, time, done) {
  const t = artTime(time);
  const x = s.x - camX, y = s.y - camY;
  const angry = done ? 0 : 1;
  drawNPC(ctx, x - 18, y, 30, 56, { robe: s.robeA, sash: '#6a5a3a', t: time, facing: 1, wave: done ? 0.6 : 0 });
  drawNPC(ctx, x + 22, y, 30, 56, { robe: s.robeB, sash: '#6a5a3a', t: time + 1, facing: -1, wave: done ? 0.6 : 0 });
  if (angry) {
    const cy = y - 34 + Math.sin(t * 3) * 2;
    circle(ctx, x + 18, cy, 13, 'rgba(110,110,120,0.75)'); circle(ctx, x + 32, cy - 4, 10, 'rgba(110,110,120,0.75)'); circle(ctx, x + 6, cy - 2, 9, 'rgba(110,110,120,0.75)');
    text(ctx, '⚡', x + 20, cy + 14, { size: 13, outline: null });
  } else {
    glow(ctx, x + 18, y + 10, 50, '#fff2b0', 0.35);
    text(ctx, '🤝', x + 18, y - 30, { size: 18, outline: null });
  }
}

/** אבן שיש לאיסוף: לבנה עם פס כחלחל גלי */
export function drawMarble(ctx, x, y, size, t) {
  const cx = x + size / 2, cy = y + size / 2 + Math.sin(t * 3) * 2;
  glow(ctx, cx, cy, size * 1.2, '#e6f2ff', 0.45);
  ctx.fillStyle = '#f8f6f0'; ctx.fillRect(cx - size * 0.5, cy - size * 0.4, size, size * 0.8);
  ctx.strokeStyle = '#9ab4c8'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - size * 0.5, cy);
  ctx.quadraticCurveTo(cx - size * 0.25, cy - 5, cx, cy); ctx.quadraticCurveTo(cx + size * 0.25, cy + 5, cx + size * 0.5, cy); ctx.stroke();
  ctx.strokeStyle = '#b8b0a0'; ctx.lineWidth = 1; ctx.strokeRect(cx - size * 0.5, cy - size * 0.4, size, size * 0.8);
}

/** יונה שנבהלה — עפה בגל; נגיעה בה מבהילה גם את השחקן */
export function drawDove(ctx, x, y, w, h, { facing = 1, animTime = 0 } = {}) {
  const cx = x + w / 2, cy = y + h / 2, flap = Math.sin(animTime * 14);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(facing, 1);
  ctx.fillStyle = '#f4f4f8';
  ctx.beginPath(); ctx.ellipse(0, 0, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
  circle(ctx, 9, -4, 4.5, '#f4f4f8');
  ctx.fillStyle = '#e0a040'; ctx.beginPath(); ctx.moveTo(13, -4); ctx.lineTo(17, -3); ctx.lineTo(13, -2); ctx.fill();
  circle(ctx, 10, -5, 1, '#202020');
  ctx.fillStyle = '#dde0ea';
  ctx.beginPath(); ctx.moveTo(-2, -2); ctx.quadraticCurveTo(-6, -12 - flap * 7, -14, -6 - flap * 5); ctx.quadraticCurveTo(-8, -1, -2, -2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-16, -3); ctx.lineTo(-16, 3); ctx.fill();
  ctx.restore();
}

/** גדי שברח מהדוכנים — מקפץ על הרחבה */
export function drawGoat(ctx, x, y, w, h, { facing = 1, animTime = 0 } = {}) {
  const cx = x + w / 2, by = y + h, hop = Math.abs(Math.sin(animTime * 6)) * 2;
  ctx.save(); ctx.translate(cx, by - hop); ctx.scale(facing, 1);
  ctx.fillStyle = '#efe4d0'; ctx.beginPath(); ctx.ellipse(0, -12, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8c8ac';
  for (const lx of [-8, -3, 4, 9]) ctx.fillRect(lx, -6, 2.5, 6);
  circle(ctx, 13, -18, 6, '#efe4d0');
  ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(12, -23); ctx.quadraticCurveTo(9, -30, 5, -28); ctx.stroke();
  circle(ctx, 15, -19, 1.2, '#202020');
  ctx.fillStyle = '#d8c8ac'; ctx.beginPath(); ctx.moveTo(16, -13); ctx.lineTo(17, -8); ctx.lineTo(14, -12); ctx.fill();
  ctx.restore();
}

/** שולחן הדגם בסוף השלב: דגם קטן מכוסה, שמזמין לגעת */
export function drawModelTable(ctx, c, camX, camY, done, time) {
  const t = artTime(time);
  const x = c.x - camX, y = c.y + c.h - camY;
  ctx.fillStyle = '#8a6a44'; ctx.fillRect(x - 10, y - 40, c.w + 20, 8);
  ctx.fillRect(x - 4, y - 32, 6, 32); ctx.fillRect(x + c.w - 2, y - 32, 6, 32);
  ctx.fillStyle = '#d9c69a'; ctx.fillRect(x + 4, y - 52, c.w - 8, 12);
  ctx.fillStyle = '#f7f3ea'; ctx.fillRect(x + c.w / 2 - 12, y - 78, 24, 26);
  ctx.fillStyle = '#e8c25a'; ctx.fillRect(x + c.w / 2 - 12, y - 80, 24, 3);
  ctx.fillStyle = '#efe5cc'; ctx.fillRect(x + 8, y - 60, 20, 8); ctx.fillRect(x + c.w - 28, y - 60, 20, 8);
  if (!done) text(ctx, '🏛', x + c.w / 2, y - 102 + Math.sin(t * 3) * 3, { size: 20, outline: null });
  else glow(ctx, x + c.w / 2, y - 64, 60, '#fff2b0', 0.5);
}

/** בעלי הברית שהשלימו — עומדים יחד בחצר ומנופפים (סוף השלב משתנה לפיהם) */
export function drawAllies(ctx, allies, x0, groundY, camX, camY, time) {
  allies.forEach((a, i) => {
    const x = x0 + i * 44 - camX;
    if (x < -40 || x > 1000) return;
    drawNPC(ctx, x, groundY - 56 - camY, 28, 54, { robe: a.robe, sash: '#6a5a3a', t: time + i, wave: 0.8 });
  });
}
