import { ButtonSet } from '../core/ui.js';
import { text, glow, circle, roundRect, drawNPC } from '../core/art.js';
import { backdrop, wrap } from './shared.js';

/**
 * "משכינים שלום" — המכניקה המרכזית של שלב 12.
 *
 * הלל לימד ארבעה משפטים. בכל ריב בדרך שומעים את שני הצדדים, ובוחרים איזה משפט
 * מתאים *למצב הזה*. זה לא חידון זיכרון: כל ארבעת המשפטים גלויים תמיד, וצריך להבין
 * מה כל אחד מלמד כדי להחיל אותו. בחירה לא מתאימה מסבירה מה המשפט הזה מלמד ומה
 * עומד בלב הריב, וממשיכים. אין עונש; "מושלם" רק לבחירה ראשונה נכונה.
 */
export const SAYINGS = {
  judge: { text: 'אַל תָּדִין אֶת חֲבֵרְךָ עַד שֶׁתַּגִּיעַ לִמְקוֹמוֹ', source: 'אָבוֹת ב׳, ד׳',
    teaches: 'לִפְנֵי שֶׁכּוֹעֲסִים — לְנַסּוֹת לְהָבִין מָה בֶּאֱמֶת קָרָה לַשֵּׁנִי.' },
  hated: { text: 'מַה שֶּׁשָּׂנוּא עָלֶיךָ — אַל תַּעֲשֶׂה לַחֲבֵרְךָ', source: 'שַׁבָּת ל״א ע״א',
    teaches: 'לֹא לַעֲשׂוֹת לְאַחֵר מָה שֶׁהָיָה מַכְאִיב לָנוּ.' },
  peace: { text: 'הֱוֵי מִתַּלְמִידָיו שֶׁל אַהֲרֹן — אוֹהֵב שָׁלוֹם וְרוֹדֵף שָׁלוֹם', source: 'אָבוֹת א׳, י״ב',
    teaches: 'לֹא רַק לֹא לָרִיב — לָלֶכֶת וְלַעֲשׂוֹת שָׁלוֹם בֵּין אֲחֵרִים.' },
  now: { text: 'אִם אֵין אֲנִי לִי מִי לִי… וְאִם לֹא עַכְשָׁיו — אֵימָתַי?', source: 'אָבוֹת א׳, י״ד',
    teaches: 'לָקַחַת אַחְרָיוּת וְלַעֲשׂוֹת בְּעַצְמִי — וְעַכְשָׁיו.' },
};
export const SAYING_ORDER = ['judge', 'hated', 'peace', 'now'];

/** ארבעת הריבים. `heart` הוא מה שעומד בלב הריב — ההסבר כשבוחרים משפט אחר. */
export const QUARRELS = {
  merchants: {
    title: 'רִיב בַּסְּטָיו',
    a: { name: 'מוֹכֵר הַיּוֹנִים', line: 'הוּא דָּחַף אֶת הַדּוּכָן שֶׁלִּי! הוּא עָשָׂה אֶת זֶה בְּכַוָּנָה!', robe: '#c9a07a' },
    b: { name: 'מוֹכֵר הַשֶּׁמֶן', line: 'לֹא נָכוֹן! הָעֲגָלָה שֶׁלִּי הִתְגַּלְגְּלָה לְבַד בַּיְּרִידָה!', robe: '#8aa07a' },
    answer: 'judge',
    heart: 'מוֹכֵר הַיּוֹנִים כּוֹעֵס בְּלִי לָדַעַת מָה בֶּאֱמֶת קָרָה.',
    peace: 'הָעֲגָלָה הִתְגַּלְגְּלָה? לֹא יָדַעְתִּי… בּוֹא, אֶעֱזֹר לְךָ לַעֲצֹר אוֹתָהּ.',
  },
  friends: {
    title: 'שְׁנֵי חֲבֵרִים שֶׁלֹּא מְדַבְּרִים',
    a: { name: 'לֵוִי צָעִיר', line: 'אֲנִי לֹא מְדַבֵּר אִתּוֹ. שֶׁהוּא יָבוֹא רִאשׁוֹן!', robe: '#e6eef6' },
    b: { name: 'חֲבֵרוֹ', line: 'מָה פִּתְאוֹם אֲנִי? שֶׁהוּא יָבוֹא! אֲנִי מְחַכֶּה.', robe: '#f2ead6' },
    answer: 'peace',
    heart: 'כָּל אֶחָד מְחַכֶּה לַשֵּׁנִי. צָרִיךְ מִישֶׁהוּ שֶׁיֵּלֵךְ אֲלֵיהֶם וְיַעֲשֶׂה שָׁלוֹם.',
    peace: 'אַתָּה אוֹמֵר שֶׁגַּם הוּא מִצְטַעֵר? …גַּם אֲנִי. בּוֹא, חֲבֵרִים.',
  },
  guest: {
    title: 'אוֹרֵחַ שֶׁמְּגָרְשִׁים',
    a: { name: 'בַּעַל הַשִּׂמְחָה', line: 'אֲנִי לֹא רוֹצֶה שֶׁהוּא יַעֲמֹד אִתָּנוּ! שֶׁיֵּלֵךְ — וְשֶׁכֻּלָּם יִרְאוּ!', robe: '#b07a9a' },
    b: { name: 'הָאוֹרֵחַ', line: 'אֲבָל זֶה מְבַיֵּשׁ אוֹתִי מוּל כָּל הָאֲנָשִׁים…', robe: '#9aa8c0' },
    answer: 'hated',
    heart: 'מְבַיְּשִׁים אָדָם מוּל כֻּלָּם — וְאַף אֶחָד לֹא הָיָה רוֹצֶה שֶׁיַּעֲשׂוּ לוֹ כָּךְ.',
    peace: 'נָכוֹן… גַּם אֲנִי לֹא הָיִיתִי רוֹצֶה שֶׁיְּבַיְּשׁוּ אוֹתִי. בּוֹא, עֲמֹד אִתָּנוּ.',
  },
  workers: {
    title: 'מַדְרֵגָה סְדוּקָה',
    a: { name: 'פּוֹעֵל', line: 'הַמַּדְרֵגָה נִסְדְּקָה. אֲבָל זֶה לֹא הַתַּפְקִיד שֶׁלִּי.', robe: '#a8946a' },
    b: { name: 'פּוֹעֵל שֵׁנִי', line: 'גַּם לֹא שֶׁלִּי! מִישֶׁהוּ אַחֵר יְתַקֵּן… אוּלַי מָחָר.', robe: '#8a9aa0' },
    answer: 'now',
    heart: 'כָּל אֶחָד מְחַכֶּה שֶׁמִּישֶׁהוּ אַחֵר יִפְעַל, וּמְדַחֶה לְמָחָר.',
    peace: 'אִם לֹא אֲנַחְנוּ — מִי? בּוֹא נְתַקֵּן עַכְשָׁיו, יַחַד.',
  },
};

/** every sentence this game can speak, for the voice catalog */
export function voiceLines() {
  const out = [ASK];
  for (const q of Object.values(QUARRELS)) {
    out.push(`${q.a.line} ${q.b.line}`, q.peace);
    for (const id of SAYING_ORDER) if (id !== q.answer) out.push(wrongText(id, q));
  }
  return out;
}
const ASK = 'אֵיזֶה מִשְׁפָּט שֶׁל הִלֵּל מַתְאִים כָּאן?';
const wrongText = (id, q) => `הַמִּשְׁפָּט הַזֶּה מְלַמֵּד: ${SAYINGS[id].teaches} אֲבָל כָּאן — ${q.heart}`;

export class QuarrelGame {
  constructor(game, params = {}) {
    this.game = game;
    this.speaker = 'מְסַפֵּר';
    this.q = QUARRELS[params.quarrel] || QUARRELS.merchants;
    this.id = params.quarrel || 'merchants';
    this.phase = 'listen';
    this.misses = params.progress?.misses || 0;
    this.tried = new Set(params.progress?.tried || []);
    this.focus = -1; this.feedback = '';
    this.t = 0; this.doneAt = 0;
    this.finished = false; this.result = null;
    this.buttons = new ButtonSet();
  }

  get progress() { return { misses: this.misses, tried: [...this.tried] }; }
  get narrationKey() { return `${this.id}:${this.phase}:${this.feedback}`; }
  get narrationText() {
    if (this.phase === 'listen') return `${this.q.a.line} ${this.q.b.line}`;
    if (this.phase === 'done') return this.q.peace;
    return this.feedback || ASK;
  }

  _close(cancelled) {
    this.finished = true;
    this.result = { kind: 'quarrel', success: !cancelled && this.phase === 'done', cancelled,
      perfect: this.misses === 0, progress: this.progress };
  }

  _card(i) { return { x: 676 - i * 196, y: 310, w: 184, h: 116 }; }

  pick(id, audio) {
    if (this.phase !== 'choose' || !SAYINGS[id] || this.tried.has(id)) return;
    if (id === this.q.answer) {
      this.phase = 'done'; this.doneAt = this.t; this.feedback = '';
      audio?.relic?.();
      return;
    }
    this.misses++; this.tried.add(id);
    this.feedback = wrongText(id, this.q);
    audio?.wrong?.();
  }

  update(dt, input, audio) {
    this.t += dt;
    if (this.t < 0.18) return;
    if (input.pressed('back')) { this._close(true); return; }
    const items = this.phase === 'choose'
      ? SAYING_ORDER.map((id, i) => ({ id, ...this._card(i), label: '', size: 1 })).filter(b => !this.tried.has(b.id))
      : [{ id: 'go', x: 360, y: 468, w: 240, h: 40, label: this.phase === 'listen' ? 'מָה אוֹמֵר הִלֵּל?' : 'הַמְשֵׁךְ', size: 18 }];
    this.buttons.set(items);
    const choice = this.buttons.update(input);
    if (this.phase !== 'choose') {
      const ready = this.phase === 'listen' || this.t - this.doneAt > 1;
      if (ready && (choice === 'go' || input.pressed('confirm') || input.pressed('jump'))) {
        if (this.phase === 'listen') this.phase = 'choose'; else this._close(false);
      }
      return;
    }
    const left = SAYING_ORDER.filter(id => !this.tried.has(id));
    const at = left.indexOf(SAYING_ORDER[this.focus]);
    if (input.pressed('left')) this.focus = SAYING_ORDER.indexOf(left[Math.min(left.length - 1, at + 1)]);
    if (input.pressed('right')) this.focus = SAYING_ORDER.indexOf(left[Math.max(0, at < 0 ? 0 : at - 1)]);
    for (let n = 1; n <= 4; n++) if (input.pressed('opt' + n)) { this.pick(SAYING_ORDER[n - 1], audio); return; }
    if (choice) { this.pick(choice, audio); return; }
    if (this.focus >= 0 && (input.pressed('confirm') || input.pressed('jump'))) this.pick(SAYING_ORDER[this.focus], audio);
  }

  draw(ctx) {
    backdrop(ctx, 0.55);
    const g = ctx.createLinearGradient(0, 0, 0, 540);
    g.addColorStop(0, 'rgba(240,244,250,0.97)'); g.addColorStop(1, 'rgba(236,228,206,0.97)');
    ctx.fillStyle = g; roundRect(ctx, 70, 16, 820, 508, 18); ctx.fill();
    ctx.strokeStyle = '#9ab0c4'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, this.q.title, 480, 48, { size: 27, color: '#3a4a5a', weight: '700', outline: null });
    text(ctx, 'מַשְׁכִּינִים שָׁלוֹם בְּעֶזְרַת מִשְׁנָתוֹ שֶׁל הִלֵּל', 480, 76, { size: 14, color: '#6a7a8a', outline: null });
    const calm = this.phase === 'done';
    this._side(ctx, this.q.a, 700, calm ? null : 1);
    this._side(ctx, this.q.b, 260, calm ? null : -1);
    if (calm) {
      glow(ctx, 480, 200, 140, '#fff2b0', 0.4);
      text(ctx, '🤝', 480, 196, { size: 40, outline: null });
      wrap(ctx, `״${this.q.peace}״`, 800, 300, 640, 26, { size: 18, color: '#3a5a3a', outline: null });
      const s = SAYINGS[this.q.answer];
      text(ctx, `${s.text} · ${s.source}`, 480, 400, { size: 15, color: '#6a5a3a', outline: null });
      for (let i = 0; i < 12; i++) circle(ctx, 250 + i * 42, 436 + Math.sin(this.t * 4 + i) * 4, 2.5, i % 2 ? '#ffd36a' : '#9fd0ec');
      if (this.t - this.doneAt > 1) this.buttons.draw(ctx, this.t);
      return;
    }
    if (this.phase === 'listen') { this.buttons.draw(ctx, this.t); return; }
    text(ctx, 'אֵיזֶה מִשְׁפָּט שֶׁל הִלֵּל מַתְאִים לָרִיב הַזֶּה?', 480, 290, { size: 17, color: '#3a3020', weight: '700', outline: null });
    SAYING_ORDER.forEach((id, i) => {
      const r = this._card(i), s = SAYINGS[id], out = this.tried.has(id), f = i === this.focus && !out;
      ctx.fillStyle = out ? 'rgba(190,180,160,0.4)' : f ? '#fff4d6' : '#fffaf0';
      roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
      ctx.strokeStyle = f ? '#e2a43a' : '#c8b890'; ctx.lineWidth = f ? 3 : 1.5; ctx.stroke();
      ctx.save(); if (out) ctx.globalAlpha = 0.4;
      wrap(ctx, `״${s.text}״`, r.x + r.w - 10, r.y + 24, r.w - 20, 21, { size: 14, color: '#3a3020', outline: null });
      text(ctx, s.source, r.x + r.w / 2, r.y + r.h - 14, { size: 11, color: '#8a7a5a', outline: null });
      ctx.restore();
      text(ctx, String(i + 1), r.x + 12, r.y + 12, { size: 11, color: '#b8a07a', outline: null });
    });
    if (this.feedback) wrap(ctx, this.feedback, 820, 446, 680, 22, { size: 15, color: '#8a4a22', outline: null });
  }

  /** a speaker with a speech bubble; `angry` puts a little storm cloud above them */
  _side(ctx, who, x, angry) {
    drawNPC(ctx, x - 15, 150, 30, 56, { robe: who.robe, sash: '#6a5a3a', t: this.t, facing: angry ? -angry : 1, beard: true });
    text(ctx, who.name, x, 222, { size: 13, color: '#4a4a4a', outline: null });
    if (angry) {
      circle(ctx, x, 132, 10, 'rgba(120,120,130,0.7)'); circle(ctx, x + 10, 128, 8, 'rgba(120,120,130,0.7)');
      text(ctx, '⚡', x + 4, 140, { size: 12, outline: null });
    }
    if (this.phase === 'done') return;
    const bw = 300, bx = x - bw / 2, by = 232;
    ctx.fillStyle = '#ffffff'; roundRect(ctx, bx, by, bw, 40, 10); ctx.fill();
    ctx.strokeStyle = '#c0c8d0'; ctx.lineWidth = 1; ctx.stroke();
    wrap(ctx, who.line, bx + bw - 8, by + 17, bw - 16, 16, { size: 12, color: '#2a2a2a', outline: null });
  }
}
