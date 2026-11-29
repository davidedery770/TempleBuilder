import { ButtonSet } from '../core/ui.js';
import { text, glow, circle, roundRect } from '../core/art.js';
import { backdrop, wrap } from './shared.js';

/**
 * "איזה פך טהור?" — אתגר הסיום של שלב 11.
 *
 * ״בדקו ולא מצאו אלא פך אחד של שמן שהיה מונח בחותמו של כהן גדול, ולא היה בו
 * אלא להדליק יום אחד״ (שבת כ״א ע״ב). שישה כדים במחבוא; כל רמז שנמצא בשלב פוסל
 * בדיוק כד אחד, ורק ארבעת הרמזים יחד מזהים בוודאות את הפך הטהור. בלי רמזים
 * אפשר לנחש. טעות אינה מענישה: הכד מסומן, ההסבר אומר איזה רמז הוא סותר, וממשיכים.
 */
export const CLUES = {
  seal: { icon: '👑', text: 'הַפַּךְ הָיָה חָתוּם בְּחוֹתָמוֹ שֶׁל הַכֹּהֵן הַגָּדוֹל.', source: 'שַׁבָּת כ״א ע״ב',
    test: j => j.seal === 'kohen', why: 'עַל הַכַּד הַזֶּה אֵין חוֹתָם שֶׁל הַכֹּהֵן הַגָּדוֹל.' },
  intact: { icon: '🔒', text: 'אִישׁ לֹא פָּתַח אוֹתוֹ — הַחוֹתָם עוֹד שָׁלֵם.', source: 'שַׁבָּת כ״א ע״ב',
    test: j => j.intact, why: 'הַחוֹתָם שָׁבוּר — מִישֶׁהוּ פָּתַח אֶת הַכַּד, וְהַשֶּׁמֶן נִטְמָא.' },
  small: { icon: '🏺', text: 'הָיָה בּוֹ שֶׁמֶן לְהַדְלִיק יוֹם אֶחָד בִּלְבַד — פַּךְ קָטָן.', source: 'שַׁבָּת כ״א ע״ב',
    test: j => j.size === 'small', why: 'הַכַּד הַזֶּה גָּדוֹל מִדַּי — בַּפַּךְ הָיָה שֶׁמֶן לְיוֹם אֶחָד בִּלְבַד.' },
  olive: { icon: '🫒', text: 'בַּמְּנוֹרָה מַדְלִיקִים רַק שֶׁמֶן זַיִת זָךְ.', source: 'שְׁמוֹת כ״ז, כ׳',
    test: j => j.mark === 'olive', why: 'עַל הַכַּד מְצֻיָּרִים עֲנָבִים — יֵשׁ בּוֹ יַיִן, לֹא שֶׁמֶן זַיִת.' },
};
export const CLUE_ORDER = ['seal', 'intact', 'small', 'olive'];

/** הכדים במחבוא, מימין לשמאל. רק אחד עומד בכל הרמזים; כל אחד מהאחרים נפסל בגלל רמז אחר. */
export const JARS = [
  { id: 'j1', size: 'small', seal: 'kohen', intact: true, mark: 'grapes' },
  { id: 'j2', size: 'small', seal: 'kohen', intact: false, mark: 'olive' },
  { id: 'j3', size: 'large', seal: 'none', intact: false, mark: 'grapes' },
  { id: 'pure', size: 'small', seal: 'kohen', intact: true, mark: 'olive' },
  { id: 'j5', size: 'small', seal: 'other', intact: true, mark: 'olive' },
  { id: 'j6', size: 'large', seal: 'kohen', intact: true, mark: 'olive' },
];
export const isPure = j => CLUE_ORDER.every(id => CLUES[id].test(j));

export class JarSealGame {
  constructor(game, params = {}) {
    this.game = game;
    this.speaker = params.speaker || 'יְהוּדָה הַמַּכַּבִּי';
    this.found = new Set((params.clues || []).filter(id => CLUES[id]));
    this.out = new Set(params.progress?.out || []);
    this.misses = params.progress?.misses || 0;
    this.focus = -1;
    this.phase = 'intro';
    this.feedback = ''; this.t = 0; this.wonAt = 0;
    this.finished = false; this.result = null;
    this.buttons = new ButtonSet();
  }

  get progress() { return { out: [...this.out], misses: this.misses }; }
  get narrationKey() { return this.phase + ':' + this.feedback; }
  get narrationText() {
    if (this.phase === 'intro') return INTRO;
    if (this.phase === 'won') return DONE;
    return this.feedback;
  }

  _close(cancelled) {
    this.finished = true;
    this.result = { kind: 'jarSeal', success: !cancelled && this.phase === 'won', cancelled,
      perfect: this.misses === 0, progress: this.progress };
  }

  _jarRect(i) { return { x: 772 - i * 124, y: 236, w: 104, h: 150 }; }
  _left() { return JARS.map((j, i) => i).filter(i => !this.out.has(JARS[i].id)); }

  pick(i, audio) {
    const j = JARS[i];
    if (this.phase !== 'play' || !j || this.out.has(j.id)) return;
    if (isPure(j)) {
      this.phase = 'won'; this.wonAt = this.t;
      this.feedback = '';
      audio.relic?.();
      return;
    }
    this.misses++;
    this.out.add(j.id);
    // Explain with a clue the child already holds when possible, so the hint teaches what they found.
    const fails = CLUE_ORDER.filter(id => !CLUES[id].test(j));
    const broken = fails.find(id => this.found.has(id)) || fails[0];
    const missing = !this.found.has(broken);
    this.feedback = CLUES[broken].why + (missing ? ' (אֶת הָרֶמֶז הַזֶּה עוֹד לֹא מְצָאתֶם בַּשָּׁלָב.)' : '');
    audio.wrong?.();
  }

  update(dt, input, audio) {
    this.t += dt;
    if (this.t < 0.18) return;
    if (input.pressed('back')) { this._close(true); return; }
    const items = this.phase === 'play'
      ? this._left().map(i => ({ id: 'jar' + i, ...this._jarRect(i), label: '', size: 1 }))
      : [{ id: 'go', x: 360, y: 462, w: 240, h: 42, label: this.phase === 'intro' ? 'מַתְחִילִים לְחַפֵּשׂ' : 'הַמְשֵׁךְ', size: 18 }];
    this.buttons.set(items);
    const choice = this.buttons.update(input);
    if (this.phase !== 'play') {
      const ready = this.phase === 'intro' || this.t - this.wonAt > 1.2;
      if (ready && (choice === 'go' || input.pressed('confirm') || input.pressed('jump'))) {
        if (this.phase === 'intro') this.phase = 'play'; else this._close(false);
      }
      return;
    }
    const left = this._left();
    const at = left.indexOf(this.focus);
    if (input.pressed('left')) this.focus = left[Math.min(left.length - 1, at + 1)];
    if (input.pressed('right')) this.focus = left[Math.max(0, at < 0 ? 0 : at - 1)];
    if (choice) { this.pick(Number(choice.slice(3)), audio); return; }
    if (this.focus >= 0 && left.includes(this.focus) && (input.pressed('confirm') || input.pressed('jump'))) this.pick(this.focus, audio);
  }

  draw(ctx) {
    backdrop(ctx, 0.55);
    const g = ctx.createLinearGradient(0, 0, 0, 540);
    g.addColorStop(0, 'rgba(244,234,208,0.97)'); g.addColorStop(1, 'rgba(226,210,172,0.97)');
    ctx.fillStyle = g; roundRect(ctx, 70, 16, 820, 508, 18); ctx.fill();
    ctx.strokeStyle = '#b08a4a'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'אֵיזֶה פַּךְ טָהוֹר?', 480, 50, { size: 30, color: '#5a4426', weight: '700', outline: null });
    text(ctx, '״וְלֹא מָצְאוּ אֶלָּא פַּךְ אֶחָד שֶׁל שֶׁמֶן״ · שַׁבָּת כ״א ע״ב', 480, 80, { size: 14, color: '#8a7350', outline: null });
    this._clues(ctx);
    if (this.phase === 'intro') {
      wrap(ctx, INTRO, 780, 250, 600, 30, { size: 19, color: '#4a3a24', outline: null });
      text(ctx, `מְצָאתֶם ${this.found.size} מִתּוֹךְ 4 רְמָזִים`, 480, 410, { size: 18, color: this.found.size === 4 ? '#4a6a3a' : '#8a5a2a', weight: '700', outline: null });
      return this.buttons.draw(ctx, this.t);
    }
    if (this.phase === 'won') return this._won(ctx);
    JARS.forEach((j, i) => {
      const r = this._jarRect(i), out = this.out.has(j.id), f = i === this.focus && !out;
      ctx.fillStyle = f ? '#fff4d6' : out ? 'rgba(200,190,170,0.5)' : '#fbf4e2';
      roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
      ctx.strokeStyle = f ? '#e2a43a' : '#cdb88e'; ctx.lineWidth = f ? 3 : 1.5; ctx.stroke();
      ctx.save(); if (out) ctx.globalAlpha = 0.35;
      drawJar(ctx, r.x + r.w / 2, r.y + r.h - 20, j, this.t + i);
      ctx.restore();
      if (out) text(ctx, '✗', r.x + r.w / 2, r.y + 40, { size: 34, color: '#a8442e', outline: null });
    });
    text(ctx, 'בִּחְרוּ אֶת הַפַּךְ שֶׁמַּתְאִים לְכָל הָרְמָזִים', 480, 410, { size: 18, color: '#5a4426', outline: null });
    if (this.feedback) wrap(ctx, this.feedback, 820, 446, 680, 24, { size: 16, color: '#8a3a22', outline: null });
  }

  _clues(ctx) {
    CLUE_ORDER.forEach((id, i) => {
      const c = CLUES[id], on = this.found.has(id), x = 690 - i * 200, y = 98;
      ctx.fillStyle = on ? '#fff8e4' : 'rgba(150,140,120,0.25)';
      roundRect(ctx, x, y, 190, 112, 10); ctx.fill();
      ctx.strokeStyle = on ? '#c9a24a' : '#a89c84'; ctx.lineWidth = 1.5; ctx.stroke();
      text(ctx, on ? c.icon : '?', x + 95, y + 20, { size: on ? 20 : 22, color: '#8a7350', outline: null });
      if (on) {
        wrap(ctx, c.text, x + 182, y + 46, 172, 19, { size: 13, color: '#4a3a24', outline: null });
        text(ctx, c.source, x + 95, y + 100, { size: 11, color: '#9a8460', outline: null });
      } else {
        text(ctx, 'רֶמֶז שֶׁלֹּא נִמְצָא', x + 95, y + 60, { size: 14, color: '#7a6e58', outline: null });
      }
    });
  }

  _won(ctx) {
    const k = Math.min(8, Math.floor((this.t - this.wonAt) / 0.35) + 1);
    const cx = 480, base = 330;
    glow(ctx, cx, base - 60, 220, '#ffe6a0', 0.35);
    drawJar(ctx, cx, base + 50, JARS.find(isPure), this.t);
    for (let i = 0; i < 8; i++) {
      const x = 690 - i * 60, lit = i < k;
      ctx.fillStyle = '#c9a24a'; ctx.fillRect(x - 10, base - 40, 20, 8);
      if (lit) {
        glow(ctx, x, base - 56, 20, '#ffd77a', 0.7);
        ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(x - 5, base - 40);
        ctx.quadraticCurveTo(x + Math.sin(this.t * 8 + i) * 2, base - 66, x + 5, base - 40); ctx.fill();
      }
      text(ctx, String(i + 1), x, base - 20, { size: 12, color: '#8a7350', outline: null });
    }
    text(ctx, 'נִמְצָא הַפַּךְ הַטָּהוֹר!', 480, 232, { size: 26, color: '#4a6a3a', weight: '700', outline: null });
    wrap(ctx, DONE, 780, 400, 600, 24, { size: 16, color: '#4a3a24', outline: null });
    for (let i = 0; i < 14; i++) circle(ctx, 200 + i * 42, 448 + Math.sin(this.t * 4 + i) * 5, 2.5, i % 2 ? '#ffd36a' : '#ffffff');
    if (this.t - this.wonAt > 1.2) this.buttons.draw(ctx, this.t);
  }
}

/** כד לפי תכונותיו: גודל, חותם (של הכהן הגדול / אחר / בלי), שלמות החותם, וציור הזית או הענבים */
export function drawJar(ctx, cx, by, j, t = 0) {
  const s = j.size === 'small' ? 0.85 : 1.3;
  const bw = 26 * s, bh = 40 * s, top = by - bh * 2;
  ctx.fillStyle = '#c4945a';
  ctx.beginPath(); ctx.ellipse(cx, by - bh, bw, bh, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7e5a2e'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#b2834c'; ctx.fillRect(cx - 9 * s, top - 8 * s, 18 * s, 14 * s);
  ctx.strokeRect(cx - 9 * s, top - 8 * s, 18 * s, 14 * s);
  // painted mark on the belly
  if (j.mark === 'olive') {
    ctx.strokeStyle = '#4e6a2e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 12 * s, by - bh + 6 * s); ctx.quadraticCurveTo(cx, by - bh - 4 * s, cx + 12 * s, by - bh - 8 * s); ctx.stroke();
    for (const [dx, dy] of [[-6, -1], [2, -5], [9, -8]]) {
      ctx.fillStyle = '#6f8f3a'; ctx.beginPath(); ctx.ellipse(cx + dx * s, by - bh + dy * s - 4, 5 * s, 2.4 * s, -0.5, 0, Math.PI * 2); ctx.fill();
    }
    circle(ctx, cx + 4 * s, by - bh + 4 * s, 3.4 * s, '#3e4a22');
  } else {
    for (const [dx, dy] of [[0, -8], [-5, -3], [5, -3], [-2.5, 2], [2.5, 2], [0, 7]]) circle(ctx, cx + dx * s, by - bh + dy * s, 3.3 * s, '#6a2f6e');
    ctx.fillStyle = '#4e6a2e'; ctx.fillRect(cx - 1, by - bh - 14 * s, 2, 5 * s);
  }
  // seal on the stopper
  const sy = top - 10 * s;
  if (j.seal === 'none') {
    ctx.fillStyle = '#8a6a44'; ctx.fillRect(cx - 6 * s, sy - 2, 12 * s, 6);
    return;
  }
  const wax = j.seal === 'kohen' ? '#b8332a' : '#4a6a9a';
  if (j.intact) {
    circle(ctx, cx, sy, 8 * s, wax);
    if (j.seal === 'kohen') {   // a small gold crown — the High Priest's seal (a drawing, not a historical seal)
      ctx.fillStyle = '#f2cf5a';
      ctx.beginPath(); ctx.moveTo(cx - 5 * s, sy + 2 * s); ctx.lineTo(cx - 5 * s, sy - 3 * s); ctx.lineTo(cx - 2 * s, sy);
      ctx.lineTo(cx, sy - 4 * s); ctx.lineTo(cx + 2 * s, sy); ctx.lineTo(cx + 5 * s, sy - 3 * s); ctx.lineTo(cx + 5 * s, sy + 2 * s); ctx.fill();
    } else {
      ctx.strokeStyle = '#d8e4f4'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx - 4 * s, sy - 4 * s); ctx.lineTo(cx + 4 * s, sy + 4 * s); ctx.moveTo(cx + 4 * s, sy - 4 * s); ctx.lineTo(cx - 4 * s, sy + 4 * s); ctx.stroke();
    }
  } else {
    // a broken seal: two halves pushed apart, with a crack
    ctx.fillStyle = wax;
    ctx.beginPath(); ctx.arc(cx - 4 * s, sy + 1, 7 * s, Math.PI * 0.5, Math.PI * 1.5); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 5 * s, sy - 2, 7 * s, -Math.PI * 0.5, Math.PI * 0.5); ctx.fill();
    ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx, sy - 9 * s); ctx.lineTo(cx + 2, sy); ctx.lineTo(cx - 1, sy + 8 * s); ctx.stroke();
  }
}

/** every sentence this game can speak, for the voice catalog */
export function voiceLines() {
  const missing = ' (אֶת הָרֶמֶז הַזֶּה עוֹד לֹא מְצָאתֶם בַּשָּׁלָב.)';
  return [INTRO, DONE, ...CLUE_ORDER.flatMap(id => [CLUES[id].why, CLUES[id].why + missing])];
}

const INTRO = 'הַיְּוָנִים טִמְּאוּ אֶת כָּל הַשְּׁמָנִים שֶׁבַּהֵיכָל. עַכְשָׁו מְחַפְּשִׂים פַּךְ אֶחָד טָהוֹר. ' +
  'בַּמַּחְבּוֹא שִׁשָּׁה כַּדִּים — וְרַק אֶחָד מֵהֶם מַתְאִים לְכָל הָרְמָזִים שֶׁאֲסַפְתֶּם בַּדֶּרֶךְ. הִסְתַּכְּלוּ הֵיטֵב עַל הַחוֹתָם, עַל הַגֹּדֶל וְעַל הַצִּיּוּר.';
const DONE = '״נַעֲשָׂה בּוֹ נֵס וְהִדְלִיקוּ מִמֶּנּוּ שְׁמוֹנָה יָמִים. לְשָׁנָה אַחֶרֶת קְבָעוּם וַעֲשָׂאוּם יָמִים טוֹבִים בְּהַלֵּל וְהוֹדָאָה.״';
