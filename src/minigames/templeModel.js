import { ButtonSet } from '../core/ui.js';
import { text, glow, circle, roundRect } from '../core/art.js';
import { backdrop, wrap } from './shared.js';
import { AREAS, MODEL_QUESTIONS, areaAtPlan } from '../data/templeMount3d.js';

/**
 * "דגם הר הבית" — אתגר הפרק בשלב 12.
 *
 * שני שלבים: סיור חופשי בדגם (סיבוב, קירוב, נגיעה באזור מציגה שם והסבר), ואז
 * "איפה זה?" — חמש שאלות שהתשובה עליהן היא מקום בדגם. התשובות הן מקומות שעברו
 * בהם בשלב, כך שהדגם בודק הבנה של המרחב ולא זיכרון של מילים. טעות מציגה מה
 * נלחץ ומה תפקידו, וממשיכים. בלי WebGL מוצג אותו דגם במבט־על שאפשר ללחוץ עליו.
 */
const VIEW = { x: 180, y: 104, w: 600, h: 320 };
const WORLD = { x0: -66, x1: 66, z0: -52, z1: 52 };

const rightText = a => `נָכוֹן! ${a.name}: ${a.about}`;
const wrongText = a => `זֶה ${a.name} — ${a.about} נַסּוּ מָקוֹם אַחֵר.`;
/** every sentence this game can speak, for the voice catalog */
export function voiceLines() {
  return [TOUR, DONE, ...MODEL_QUESTIONS.map(q => q.q), ...AREAS.flatMap(a => [rightText(a), wrongText(a)])];
}

export class TempleModelGame {
  constructor(game, params = {}) {
    this.game = game;
    this.speaker = 'מדריך הסדנה';
    this.phase = 'tour';
    this.qi = Math.min(MODEL_QUESTIONS.length, params.progress?.answered || 0);
    if (this.qi >= MODEL_QUESTIONS.length) this.phase = 'won';
    this.misses = params.progress?.misses || 0;
    this.seen = new Set();
    this.marked = new Map();
    this.hover = null; this.focus = -1;
    this.info = null; this.feedback = '';
    this.t = 0; this.wonAt = 0; this.wrongAt = -9;
    this.view = null; this.mode = 'plan';
    this.press = null;
    this.finished = false; this.result = null;
    this.buttons = new ButtonSet();
    if (typeof document !== 'undefined' && !params.forcePlan) this._load(game);
  }

  async _load(game) {
    try {
      const { TempleMountView3D } = await import('../core/templeMountView3d.js');
      if (this.finished) return;
      this.view = new TempleMountView3D({ pixelRatio: game?._k || 1, width: VIEW.w, height: VIEW.h });
      this.mode = '3d';
    } catch {
      this.view = null; this.mode = 'plan';
    }
  }

  get progress() { return { answered: this.qi, misses: this.misses }; }
  get question() { return MODEL_QUESTIONS[this.qi] || null; }
  get narrationKey() { return `${this.phase}:${this.qi}:${this.feedback}`; }
  get narrationText() {
    if (this.phase === 'tour') return TOUR;
    if (this.phase === 'won') return DONE;
    return this.feedback || this.question?.q || '';
  }

  _close(cancelled) {
    this.finished = true;
    this.view?.dispose(); this.view = null;
    this.result = { kind: 'templeModel', success: !cancelled && this.phase === 'won', cancelled,
      perfect: this.misses === 0, progress: this.progress };
  }

  /** the area under a screen point (in game canvas pixels), in either view */
  areaAt(x, y) {
    if (x < VIEW.x || y < VIEW.y || x > VIEW.x + VIEW.w || y > VIEW.y + VIEW.h) return null;
    if (this.mode === '3d' && this.view && !this.view.failed) return this.view.pick(x - VIEW.x, y - VIEW.y);
    const wx = WORLD.x0 + (x - VIEW.x) / VIEW.w * (WORLD.x1 - WORLD.x0);
    const wz = WORLD.z0 + (y - VIEW.y) / VIEW.h * (WORLD.z1 - WORLD.z0);
    return areaAtPlan(wx, wz)?.id || null;
  }

  choose(id, audio) {
    const area = AREAS.find(a => a.id === id);
    if (!area) return;
    if (this.phase === 'tour') {
      this.seen.add(id); this.info = area;
      audio?.menuMove?.();
      return;
    }
    if (this.phase !== 'quiz') return;
    if (id === this.question.answer) {
      this.marked.set(id, 'right');
      this.feedback = rightText(area);
      this.qi++;
      audio?.correct?.();
      if (this.qi >= MODEL_QUESTIONS.length) { this.phase = 'won'; this.wonAt = this.t; audio?.relic?.(); }
    } else {
      this.misses++;
      this.marked.set(id, 'wrong'); this.wrongAt = this.t;
      this.feedback = wrongText(area);
      audio?.wrong?.();
    }
  }

  update(dt, input, audio) {
    this.t += dt;
    if (this.view?.failed) { this.view.dispose(); this.view = null; this.mode = 'plan'; }
    // a wrong mark fades after a moment, so the model stays readable
    for (const [id, m] of this.marked) if (m === 'wrong' && this.t - this.wrongAt > 1.6) this.marked.delete(id);
    if (this.t < 0.18) return;
    if (input.pressed('back')) { this._close(true); return; }

    const btn = this.phase === 'tour'
      ? [{ id: 'go', x: 360, y: 484, w: 240, h: 34, label: this.seen.size >= 3 ? 'מִבְחַן הַבּוֹנֶה ←' : `סַיְּרוּ בַּדֶּגֶם (${this.seen.size}/3)`, size: 16 }]
      : this.phase === 'won' ? [{ id: 'go', x: 360, y: 484, w: 240, h: 34, label: 'הַמְשֵׁךְ', size: 17 }] : [];
    this.buttons.set(btn);
    const choice = this.buttons.update(input);
    if (choice === 'go' || (input.pressed('confirm') && this.focus < 0)) {
      if (this.phase === 'tour' && this.seen.size >= 3) { this.phase = 'quiz'; this.info = null; this.feedback = ''; return; }
      if (this.phase === 'won' && this.t - this.wonAt > 0.8) { this._close(false); return; }
    }
    if (this.phase === 'won') return;

    // keyboard: arrows move between areas, Enter chooses (no pointer needed)
    if (input.pressed('left')) this.focus = (this.focus + 1) % AREAS.length;
    if (input.pressed('right')) this.focus = (this.focus - 1 + AREAS.length) % AREAS.length;
    if (input.pressed('up') && this.view) this.view.zoom(-1);
    if (input.pressed('down') && this.view) this.view.zoom(1);
    if (this.focus >= 0 && (input.pressed('confirm') || input.pressed('jump'))) { this.choose(AREAS[this.focus].id, audio); return; }

    // pointer: drag rotates the 3D model; a tap without dragging chooses the area under it
    const p = input.pointer || {};
    const over = p.x >= VIEW.x && p.y >= VIEW.y && p.x <= VIEW.x + VIEW.w && p.y <= VIEW.y + VIEW.h;
    this.hover = over ? this.areaAt(p.x, p.y) : (this.focus >= 0 ? AREAS[this.focus].id : null);
    if (over && input.wheel && this.view) this.view.zoom(input.wheel);
    if (over && input.clicked) this.press = { x: p.x, y: p.y, lx: p.x, ly: p.y, moved: 0 };
    if (this.press) {
      if (input.pointerCancelled) { this.press = null; return; }
      const dx = p.x - this.press.lx, dy = p.y - this.press.ly;
      this.press.moved += Math.abs(dx) + Math.abs(dy);
      if (this.press.moved > 6 && this.view) this.view.orbit(dx, dy);
      this.press.lx = p.x; this.press.ly = p.y;
      if (!p.down) {
        const tap = this.press.moved <= 6;
        this.press = null;
        if (tap) { const id = this.areaAt(p.x, p.y); if (id) this.choose(id, audio); }
      } else if (input) input.cursor = this.press.moved > 6 ? 'grabbing' : 'pointer';
    } else if (over && input) input.cursor = this.hover ? 'pointer' : 'grab';
  }

  draw(ctx) {
    backdrop(ctx, 0.6);
    const g = ctx.createLinearGradient(0, 0, 0, 540);
    g.addColorStop(0, 'rgba(232,242,250,0.97)'); g.addColorStop(1, 'rgba(244,236,214,0.97)');
    ctx.fillStyle = g; roundRect(ctx, 60, 14, 840, 512, 18); ctx.fill();
    ctx.strokeStyle = '#9ab0c4'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'דֶּגֶם הַר הַבַּיִת', 480, 44, { size: 28, color: '#3a4a5a', weight: '700', outline: null });
    const sub = this.phase === 'tour' ? (this.mode === '3d' ? 'גּוֹרְרִים לְסִבּוּב · גַּלְגֶּלֶת לְקֵרוּב · נוֹגְעִים בְּמָקוֹם' : 'נוֹגְעִים בְּמָקוֹם כְּדֵי לִלְמֹד מָה הוּא')
      : this.phase === 'quiz' ? `שְׁאֵלָה ${this.qi + 1} מִתּוֹךְ ${MODEL_QUESTIONS.length}` : '';
    text(ctx, sub, 480, 74, { size: 14, color: '#6a7a8a', outline: null });

    ctx.save(); roundRect(ctx, VIEW.x, VIEW.y, VIEW.w, VIEW.h, 10); ctx.clip();
    if (this.mode === '3d' && this.view && !this.view.failed) {
      try {
        this.view.setState(this.hover, this.marked);
        this.view.draw(ctx, VIEW, this.game?._k || 1);
      } catch { this.view?.dispose(); this.view = null; this.mode = 'plan'; this._plan(ctx); }
    } else this._plan(ctx);
    ctx.restore();
    ctx.strokeStyle = '#8aa0b4'; ctx.lineWidth = 1.5; roundRect(ctx, VIEW.x, VIEW.y, VIEW.w, VIEW.h, 10); ctx.stroke();
    this._labels(ctx);

    if (this.phase === 'tour') {
      if (this.info) {
        text(ctx, this.info.name, 480, 440, { size: 19, color: '#3a4a5a', weight: '700', outline: null });
        wrap(ctx, this.info.about, 800, 462, 640, 18, { size: 14, color: '#4a5a6a', outline: null });
      } else wrap(ctx, TOUR, 800, 446, 640, 22, { size: 15, color: '#4a5a6a', outline: null });
      this.buttons.draw(ctx, this.t);
      return;
    }
    if (this.phase === 'quiz') {
      text(ctx, this.question.q, 480, 448, { size: 18, color: '#3a3020', weight: '700', outline: null });
      if (this.feedback) wrap(ctx, this.feedback, 800, 478, 640, 20, { size: 14, color: /^נָכוֹן/.test(this.feedback) ? '#3a6a3a' : '#8a4a22', outline: null });
      return;
    }
    glow(ctx, 480, 452, 160, '#ffe6a0', 0.3);
    text(ctx, 'הַבּוֹנֶה מַכִּיר אֶת הַבַּיִת!', 480, 446, { size: 22, color: '#4a6a3a', weight: '700', outline: null });
    for (let i = 0; i < 12; i++) circle(ctx, 250 + i * 42, 438 + Math.sin(this.t * 4 + i) * 4, 2.5, i % 2 ? '#ffd36a' : '#9fd0ec');
    if (this.t - this.wonAt > 0.8) this.buttons.draw(ctx, this.t);
  }

  /** the same model seen from above — the fallback when WebGL is unavailable */
  _plan(ctx) {
    const sx = x => VIEW.x + (x - WORLD.x0) / (WORLD.x1 - WORLD.x0) * VIEW.w;
    const sz = z => VIEW.y + (z - WORLD.z0) / (WORLD.z1 - WORLD.z0) * VIEW.h;
    ctx.fillStyle = '#9fbf8c'; ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
    ctx.fillStyle = '#d9c69a'; ctx.fillRect(sx(-65), sz(-50), sx(65) - sx(-65), sz(50) - sz(-50));
    const fill = { stoa: '#efe9da', soreg: 'rgba(185,162,122,0.25)', women: '#e8dcc0', steps: '#f3efe6', court: '#e2d4b4', altar: '#cfc6b2', heichal: '#fbf7ee' };
    for (const a of AREAS) {
      const [x, z, w, d] = a.plan, mark = this.marked.get(a.id);
      ctx.fillStyle = mark === 'right' ? '#a8d8a0' : mark === 'wrong' ? '#f0c08a' : a.id === this.hover ? '#fff2b0' : fill[a.id];
      ctx.fillRect(sx(x), sz(z), sx(x + w) - sx(x), sz(z + d) - sz(z));
      ctx.strokeStyle = a.id === 'soreg' ? '#8a7450' : '#a89878'; ctx.lineWidth = a.id === 'soreg' ? 2 : 1;
      if (a.id === 'soreg') ctx.setLineDash([5, 4]);
      ctx.strokeRect(sx(x), sz(z), sx(x + w) - sx(x), sz(z + d) - sz(z));
      ctx.setLineDash([]);
    }
    text(ctx, 'מִזְרָח ←', VIEW.x + VIEW.w - 50, VIEW.y + 16, { size: 12, color: '#3a4a3a', outline: null });
  }

  /** names appear only while touring, or on areas already answered — the quiz shows the model bare */
  _labels(ctx) {
    for (const a of AREAS) {
      const show = this.phase === 'tour' ? a.id === this.hover || this.seen.has(a.id) : this.marked.get(a.id) === 'right' || this.phase === 'won';
      if (!show) continue;
      let pt;
      if (this.mode === '3d' && this.view && !this.view.failed) {
        const p = this.view.project(a.id);
        if (!p?.visible) continue;
        pt = { x: VIEW.x + p.x, y: VIEW.y + p.y };
      } else {
        const [x, z, w, d] = a.plan;
        pt = { x: VIEW.x + (x + w / 2 - WORLD.x0) / (WORLD.x1 - WORLD.x0) * VIEW.w, y: VIEW.y + (z + d / 2 - WORLD.z0) / (WORLD.z1 - WORLD.z0) * VIEW.h };
        if (a.id === 'soreg') pt.y = VIEW.y + (-32 - WORLD.z0) / (WORLD.z1 - WORLD.z0) * VIEW.h;
      }
      if (pt.x < VIEW.x || pt.x > VIEW.x + VIEW.w || pt.y < VIEW.y || pt.y > VIEW.y + VIEW.h) continue;
      text(ctx, a.name, pt.x, pt.y, { size: 13, color: '#ffffff', weight: '700', outlineWidth: 4 });
    }
  }
}

const TOUR = 'זֶה דֶּגֶם קָטָן שֶׁל הַר הַבַּיִת בִּימֵי הוֹרְדוֹס. סַיְּרוּ בּוֹ וְגַעוּ לְפָחוֹת בִּשְׁלוֹשָׁה מְקוֹמוֹת. אַחַר כָּךְ נִבְדֹּק אִם הַבּוֹנֶה יוֹדֵעַ אֵיפֹה כָּל דָּבָר.';
const DONE = '״מִי שֶׁלֹּא רָאָה בִּנְיַן הוֹרְדוֹס — לֹא רָאָה בִּנְיָן נָאֶה מִיָּמָיו.״ וְאַתֶּם לֹא רַק רְאִיתֶם — אַתֶּם יוֹדְעִים מָה הָיָה בְּכָל מָקוֹם.';
