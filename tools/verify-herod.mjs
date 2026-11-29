/**
 * verify-herod.mjs — שלב 12 (תפארת הורדוס) בלי דפדפן.
 *
 * בודק את ההיגיון הלימודי: כל משפט של הלל מתאים לריב אחד בדיוק (כך שהבחירה דורשת
 * הבנה ולא ניחוש לפי סדר), טעות מסבירה את המשפט ואת לב הריב, ריב חוסם עד שמשכינים
 * שלום, הסוף משתנה לפי בעלי הברית, וכל מקום בדגם אפשר לבחור גם בגיבוי הדו־ממדי.
 */
import assert from 'node:assert/strict';
import { PlayScene } from '../src/scenes/play.js';
import { Camera } from '../src/core/camera.js';
import { SaveData } from '../src/core/storage.js';
import { TILE } from '../src/game/tilemap.js';
import { QuarrelGame, QUARRELS, SAYINGS, SAYING_ORDER } from '../src/minigames/quarrel.js';
import { TempleModelGame } from '../src/minigames/templeModel.js';
import { AREAS, MODEL_QUESTIONS, areaAtPlan } from '../src/data/templeMount3d.js';
import { TRIVIA } from '../src/data/trivia.js';
import { CODEX, getCard } from '../src/data/codex.js';
import { getLevel } from '../src/data/levels.js';
import { themeForScene } from '../src/data/musicThemes.js';

let stored = null;
globalThis.localStorage = { getItem: () => stored, setItem: (_, v) => { stored = v; } };
globalThis.window = new EventTarget();
const audio = new Proxy({ music: { duck() {} } }, { get: (o, k) => o[k] || (() => {}) });
const input = (keys = []) => ({ pressed: a => keys.includes(a), down: a => keys.includes(a),
  axisX: keys.includes('right') ? 1 : keys.includes('left') ? -1 : 0,
  pointer: { inside: false, x: -1, y: -1 }, clicked: false, over: () => false, flush() {} });
const ctx = new Proxy({ globalAlpha: 1 }, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? s => ({ width: s.length * 7 })
  : ['createLinearGradient', 'createRadialGradient'].includes(k) ? () => ({ addColorStop() {} })
  : (...args) => args.forEach(a => { if (typeof a === 'number') assert.ok(Number.isFinite(a), String(k)); }) });
let checks = 0;
const check = (name, fn) => { stored = null; fn(); checks++; console.log('PASS ' + name); };

function scene() {
  const s = new PlayScene(), went = [];
  s.game = { width: 960, height: 540, camera: new Camera(960, 540), audio, save: new SaveData(), input: input() };
  s.scenes = { transitioning: false, go: (name, params) => went.push({ name, params }) };
  s.enter({ levelId: 12 });
  return { s, went };
}
function frame(s, keys = [], pressed = []) {
  const control = input(keys); control.pressed = a => pressed.includes(a);
  s.player.update(1 / 60, control, s.map, audio);
  s._updatePickups(1 / 60, audio); s._updateNPCs(audio); s._updateCheckpoints(audio);
  s._updateStations(control, audio);
  while (s.hud.dialogOpen) s.hud.advanceDialog();
}
const place = (s, col, row) => { const p = s.player; p.x = col * TILE; p.y = row * TILE - p.h - 1; p.vx = p.vy = 0; frame(s); };
const resolve = (s, st, perfect = true) => {
  s._openStation(st, audio);
  assert.ok(s.mini instanceof QuarrelGame, 'the quarrel opened');
  s.mini.finished = true; s.mini.result = { success: true, perfect, progress: {} };
  s._finishMini(audio);
};

check('stage 12 is a ready chapter challenge with music, sourced trivia and six cards (one special)', () => {
  const meta = getLevel(12);
  assert.ok(meta.ready && meta.isBossLevel);
  assert.equal(themeForScene('play', 12), 'herod');
  assert.ok(TRIVIA[12].length >= 6 && TRIVIA[12].every(q => q.options.length === 4 && q.source && q.explain));
  const cards = CODEX.filter(c => c.level === 12);
  assert.equal(cards.length, 6);
  assert.deepEqual(cards.filter(c => c.special).map(c => c.id), ['ahavat_chinam']);
  const { s } = scene();
  for (const id of [...s.npcs, ...s.stations].map(n => n.cardId).filter(Boolean)) assert.ok(getCard(id), id);
});

check('each of Hillel\'s sayings fits exactly one quarrel, so choosing needs understanding', () => {
  const answers = Object.values(QUARRELS).map(q => q.answer);
  assert.deepEqual([...answers].sort(), [...SAYING_ORDER].sort());
  for (const q of Object.values(QUARRELS)) assert.ok(q.heart && q.peace && q.a.line && q.b.line);
  for (const id of SAYING_ORDER) assert.ok(SAYINGS[id].text && SAYINGS[id].source && SAYINGS[id].teaches);
});

check('a wrong saying explains what it teaches and what the quarrel is really about; the right one makes peace', () => {
  const m = new QuarrelGame({}, { quarrel: 'merchants' });
  m.t = 1; m.update(0.1, input(['confirm']), audio);
  assert.equal(m.phase, 'choose');
  m.pick('now', audio);
  assert.ok(m.feedback.includes(SAYINGS.now.teaches) && m.feedback.includes(QUARRELS.merchants.heart));
  m.pick('now', audio); assert.equal(m.misses, 1, 'a tried saying cannot be chosen twice');
  m.draw(ctx);
  m.pick('judge', audio);
  assert.equal(m.phase, 'done'); m.draw(ctx);
  m.t += 2; m.update(0.1, input(['confirm']), audio);
  assert.ok(m.result.success && !m.result.perfect);
});

check('a blocking quarrel holds the way until peace, and needs Hillel\'s teaching first', () => {
  const { s } = scene();
  const p = s.player, st = s.stations.find(x => x.params.quarrel === 'merchants');
  place(s, 88, 15);
  for (let i = 0; i < 90; i++) frame(s, ['right']);
  assert.ok(p.x < st.unblocks.cols[0] * TILE, 'the crowd holds the passage');
  s._openStation(st, audio);
  assert.equal(s.mini, null, 'without Hillel the quarrel does not open');
  place(s, 7, 15);
  assert.ok(s.sayingsKnown);
  resolve(s, st);
  assert.ok(st.done && s.quarrelsDone === 1 && s.allies.length === 2);
  place(s, 88, 15);
  for (let i = 0; i < 120; i++) frame(s, ['right']);
  assert.ok(p.x > st.unblocks.cols[1] * TILE, 'the way is open after peace');
});

check('every ledge has a step at most three tiles below it, close enough to jump from', () => {
  const { s } = scene();
  const map = s.map, groundTop = c => { for (let r = 5; r < map.rows; r++) if (map.isSolid(c, r) && map.charAt('action', c, r) !== 'P') return r; return map.rows; };
  for (let r = 0; r < map.rows; r++) for (let c = 0; c < map.cols; c++) {
    if (!map.isPlatform(c, r) || map.isPlatform(c - 1, r)) continue;   // the left end of each ledge
    let w = 0; while (map.isPlatform(c + w, r)) w++;
    let ok = false;
    for (let dc = -4; dc <= w + 3 && !ok; dc++) for (let dr = 1; dr <= 3 && !ok; dr++)
      ok = map.isPlatform(c + dc, r + dr) || groundTop(c + dc) === r + dr;
    assert.ok(ok, `ledge at column ${c}, row ${r} cannot be reached`);
  }
});

check('the optional gallery quarrel is reachable by real jumps from the stoa floor', () => {
  const { s } = scene();
  const p = s.player;
  const jumpTo = (col, row, dir, landRow) => {
    place(s, col, row);
    let airborne = false;
    for (let i = 0; i < 90; i++) {
      if (!p.onGround) airborne = true;
      if (airborne && p.onGround) break;
      frame(s, [dir, ...(i < 24 ? ['jump'] : [])], i === 0 ? ['jump'] : []);
    }
    return Math.abs(p.y + p.h - landRow * TILE) < 2;
  };
  const tryFrom = (cols, row, dir, land) => cols.some(c => jumpTo(c, row, dir, land));
  assert.ok(tryFrom([60, 61, 59, 61.5, 60.5], 15, 'right', 12), 'floor → capital');
  assert.ok(tryFrom([63, 62, 64, 62.5], 12, 'right', 9), 'capital → upper gallery');
  const st = s.stations.find(x => x.params.quarrel === 'friends');
  place(s, 74, 9);
  assert.equal(s.nearStation, st);
});

check('the ending depends on the allies: only peace in all four quarrels opens "love without reason"', () => {
  for (const all of [false, true]) {
    const { s, went } = scene();
    s.sayingsKnown = true;
    for (const st of s.stations.filter(x => x.quarrel)) if (all || !st.optional) resolve(s, st);
    const c = s.def.challenge, p = s.player;
    p.x = c.x; p.y = c.y + c.h - p.h;
    s._updateHarvestFeatures(input(['confirm']), audio);
    assert.ok(s.mini instanceof TempleModelGame);
    s.mini.finished = true; s.mini.result = { success: true, perfect: true, progress: {} };
    s._finishMini(audio);
    assert.ok(s.relicTaken && s.cardsFound.has('herod_building'));
    s.draw(ctx);
    p.x = s.def.exit.x; p.y = s.def.exit.y + 40; s._checkExit(audio);
    assert.equal(went.at(-1).name, 'summary');
    assert.equal(s.cardsFound.has('ahavat_chinam'), all, all ? 'all four → special card' : 'three → no special card');
    assert.equal(went.at(-1).params.herod.peace, all ? 4 : 3);
  }
});

check('every model area can be chosen in the flat fallback, and every question has a real answer', () => {
  for (const a of AREAS) {
    let found = false;
    for (let x = -65; x <= 65 && !found; x += 0.5) for (let z = -50; z <= 50 && !found; z += 0.5) found = areaAtPlan(x, z)?.id === a.id;
    assert.ok(found, `${a.id} is clickable from above`);
  }
  for (const q of MODEL_QUESTIONS) assert.ok(AREAS.some(a => a.id === q.answer), q.answer);
});

check('the model: touring three places unlocks the quiz; wrong places explain; all answers win', () => {
  const m = new TempleModelGame({}, { forcePlan: true });
  m.t = 1;
  m.update(0.1, input(['confirm']), audio);
  assert.equal(m.phase, 'tour', 'the quiz waits for a short tour');
  for (const id of ['stoa', 'women', 'heichal']) m.choose(id, audio);
  m.update(0.1, input(['confirm']), audio);
  assert.equal(m.phase, 'quiz');
  m.draw(ctx);
  const wrong = AREAS.find(a => a.id !== m.question.answer);
  m.choose(wrong.id, audio);
  assert.ok(m.feedback.includes(wrong.name) && m.misses === 1);
  while (m.phase === 'quiz') m.choose(m.question.answer, audio);
  assert.equal(m.phase, 'won');
  m.t += 2; m.update(0.1, input(['confirm']), audio);
  assert.ok(m.result.success && !m.result.perfect);
  m.draw(ctx);
});

check('the main route is walkable end to end with real physics once peace is made', () => {
  const { s } = scene();
  const p = s.player, map = s.map;
  for (const st of s.stations) if (st.unblocks) for (const c of st.unblocks.cols) for (let r = 0; r <= st.unblocks.rows[1]; r++) map.setChar('action', c, r, '.');
  let hold = 0;
  for (let f = 0; f < 12000 && p.x < s.def.exit.x; f++) {
    const col = Math.floor((p.x + p.w) / TILE), row = Math.floor((p.y + p.h - 2) / TILE);
    let wall = false;
    for (let dc = 1; dc <= 2; dc++) for (let r = row - 3; r <= row; r++) if (map.isSolid(col + dc, r)) wall = true;
    const jump = wall && p.onGround && hold <= 0;
    if (jump) hold = 24;
    frame(s, ['right', ...(hold-- > 0 ? ['jump'] : [])], jump ? ['jump'] : []);
    while (s.mini) { s.mini = null; s.miniStation = null; }
  }
  assert.ok(p.x >= s.def.exit.x, `reached the exit (stuck at column ${(p.x / TILE).toFixed(1)})`);
});

console.log(`\n${checks} Herod checks passed`);
