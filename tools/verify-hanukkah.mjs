/**
 * verify-hanukkah.mjs — שלב 11 (נס פך השמן) בלי דפדפן.
 *
 * הלימוד הוא המכניקה, ולכן הבדיקות בודקות את ההיגיון הלימודי ולא רק את המפה:
 * כל רמז פוסל כד אחר ורק ארבעתם יחד מזהים את הפך; אבן מסותתת אינה נאספת;
 * הדלת הפנימית מחכה למזבח; יהודה חייב להגיע כדי לפתוח שער; וכל אזור חוזר לצבעו.
 */
import assert from 'node:assert/strict';
import { PlayScene } from '../src/scenes/play.js';
import { Camera } from '../src/core/camera.js';
import { SaveData } from '../src/core/storage.js';
import { TILE } from '../src/game/tilemap.js';
import { JarSealGame, JARS, CLUES, CLUE_ORDER, isPure } from '../src/minigames/jarSeal.js';
import { CLUE_SPOTS } from '../src/data/level11.js';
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
  pointer: { inside: false }, clicked: false, over: () => false, flush() {} });
const ctx = new Proxy({ globalAlpha: 1 }, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? s => ({ width: s.length * 7 })
  : ['createLinearGradient', 'createRadialGradient'].includes(k) ? () => ({ addColorStop() {} })
  : (...args) => args.forEach(a => { if (typeof a === 'number') assert.ok(Number.isFinite(a), String(k)); }) });
let checks = 0;
const check = (name, fn) => { stored = null; fn(); checks++; console.log('PASS ' + name); };

function scene() {
  const s = new PlayScene(), went = [];
  s.game = { width: 960, height: 540, camera: new Camera(960, 540), audio, save: new SaveData(), input: input() };
  s.scenes = { transitioning: false, go: (name, params) => went.push({ name, params }) };
  s.enter({ levelId: 11 });
  return { s, went };
}
function frame(s, keys = [], pressed = []) {
  const control = input(keys); control.pressed = a => pressed.includes(a);
  s.player.update(1 / 60, control, s.map, audio);
  s._updateEnemies(1 / 60, audio);
  s._updatePickups(1 / 60, audio); s._updateNPCs(audio); s._updateCheckpoints(audio);
  s._updateHanukkah(1 / 60, audio);
  while (s.hud.dialogOpen) s.hud.advanceDialog();
}
const place = (s, col, row) => { const p = s.player; p.x = col * TILE; p.y = row * TILE - p.h - 1; p.vx = p.vy = 0; frame(s); };

check('stage 11 is ready, bright, with its own music, sourced trivia and six cards', () => {
  const meta = getLevel(11);
  assert.ok(meta.ready && !meta.isBossLevel);
  assert.equal(themeForScene('play', 11), 'hanukkah');
  assert.ok(TRIVIA[11].length >= 6 && TRIVIA[11].every(q => q.options.length === 4 && q.source && q.explain));
  const cards = CODEX.filter(c => c.level === 11);
  assert.equal(cards.length, 6);
  const { s } = scene();
  for (const id of [...s.npcs, ...s.stations].map(n => n.cardId).filter(Boolean)) assert.ok(getCard(id), id);
  for (const id of ['new_altar', 'oil_jar']) assert.ok(getCard(id), id);
});

check('the clues are a real deduction: each removes a different jar, and only all four isolate the pure one', () => {
  assert.equal(JARS.filter(isPure).length, 1);
  const candidates = clues => JARS.filter(j => clues.every(id => CLUES[id].test(j)));
  assert.equal(candidates(CLUE_ORDER).length, 1);
  for (const skip of CLUE_ORDER) {
    const three = CLUE_ORDER.filter(id => id !== skip);
    assert.ok(candidates(three).length >= 2, `without "${skip}" the choice must stay uncertain`);
    assert.ok(JARS.some(j => !CLUES[skip].test(j) && three.every(id => CLUES[id].test(j))), `"${skip}" alone rules out a jar`);
  }
  assert.deepEqual(CLUE_SPOTS.map(c => c.clue).sort(), [...CLUE_ORDER].sort());
});

check('a wrong jar is marked and explained by the clue it breaks; the pure jar ends in success', () => {
  const m = new JarSealGame({}, { clues: ['seal', 'intact'] });
  m.t = 1; m.update(0.1, input(['confirm']), audio);
  assert.equal(m.phase, 'play');
  const broken = JARS.findIndex(j => j.seal === 'kohen' && !j.intact);
  m.pick(broken, audio);
  assert.ok(m.out.has(JARS[broken].id) && /שָׁבוּר/.test(m.feedback));
  const big = JARS.findIndex(j => j.size === 'large' && j.seal === 'kohen');
  m.pick(big, audio);
  assert.match(m.feedback, /לֹא מְצָאתֶם/, 'a missing clue is named as still waiting in the stage');
  m.draw(ctx);
  m.pick(JARS.findIndex(isPure), audio);
  assert.equal(m.phase, 'won');
  m.t += 2; m.update(0.1, input(['confirm']), audio);
  assert.ok(m.result.success && !m.result.perfect);
  const clean = new JarSealGame({}, { clues: CLUE_ORDER });
  clean.phase = 'play'; clean.pick(JARS.findIndex(isPure), audio); clean.t = 5; clean.wonAt = 0;
  clean.update(0.1, input(['confirm']), audio);
  assert.ok(clean.result.perfect);
});

check('every clue sits on a ledge chain a child can climb with real jumps', () => {
  const { s } = scene();
  const p = s.player, map = s.map;
  const groundRow = c => { for (let r = 5; r < map.rows; r++) if (map.isSolid(c, r)) return r; return map.rows; };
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
  for (const spot of CLUE_SPOTS) {
    // walk the ledge chain downward from the clue's ledge to the ground, then climb it with physics
    const chain = [];
    let row = spot.row, col = spot.col;
    while (row < groundRow(col)) {
      chain.unshift({ col, row });
      let next = null;
      for (let r = row + 1; r <= row + 3 && !next; r++) for (let dc = -8; dc <= 8 && !next; dc++) {
        const c = col + dc;
        if (map.isPlatform(c, r) || (r === groundRow(c) && map.isSolid(c, r))) next = { col: c, row: r };
      }
      assert.ok(next, `no step below the "${spot.clue}" ledge at ${col},${row}`);
      if (next.row === groundRow(next.col)) { chain.unshift(next); break; }
      ({ col, row } = next);
    }
    for (let i = 0; i + 1 < chain.length; i++) {
      const a = chain[i], b = chain[i + 1], dir = b.col >= a.col ? 'right' : 'left';
      let ok = false;
      for (const off of [0, 1, 2, -1, -2, 3, -3]) if (!ok) ok = jumpTo(b.col + (dir === 'right' ? -2 : 2) + off, a.row, dir, b.row);
      assert.ok(ok, `"${spot.clue}": ${a.col},${a.row} → ${b.col},${b.row}`);
    }
    place(s, spot.col, spot.row);
    for (let i = 0; i < 8; i++) frame(s);
    assert.ok(s.clues.has(spot.clue), `collected the "${spot.clue}" clue`);
  }
});

check('the city gate waits for Judah, opens with him, and the city regains its colour', () => {
  const { s } = scene();
  const p = s.player, gate = s.gates[0];
  place(s, 73, 15);
  for (let i = 0; i < 30; i++) frame(s, ['right']);
  assert.ok(!gate.open && p.x < gate.x, 'without Judah the gate holds');
  place(s, 7, 15);                    // meet Judah
  assert.ok(s.npcs[0].talked);
  for (let f = 0; f < 1600 && !gate.open; f++) frame(s, ['right'], f % 50 === 0 ? ['jump'] : []);
  assert.ok(gate.open, `gate opened (player ${(p.x / TILE).toFixed(1)}, Judah ${(s.npcs[0].x / TILE).toFixed(1)})`);
  for (let i = 0; i < 300; i++) frame(s);
  assert.equal(s.zones[0].purify, 1);
  assert.equal(s.zones[1].purify, 0);
  s.draw(ctx);
});

check('Judah walks up and pushes the gate even when the child waits a few steps back', () => {
  const { s } = scene();
  s.npcs[0].talked = true; s.npcs[0].x = 66 * TILE;
  place(s, 72, 15);
  for (let f = 0; f < 600 && !s.gates[0].open; f++) frame(s);
  assert.ok(s.gates[0].open, `Judah at column ${(s.npcs[0].x / TILE).toFixed(1)}`);
});

check('iron-dressed stones are never taken; six whole stones build the altar; only then the inner door opens', () => {
  const { s } = scene();
  const p = s.player;
  s.npcs[0].talked = true; s.gates[0].open = true;
  const iron = s.pickups.find(x => x.type === 'ironStone');
  p.x = iron.x; p.y = iron.y - 10; frame(s);
  assert.ok(!iron.collected && iron.rejected && s.wholeStones === 0);
  // the inner door refuses before the altar
  s.npcs[0].x = 165 * TILE; place(s, 166, 14);
  for (let i = 0; i < 20; i++) frame(s, ['right']);
  assert.ok(!s.gates[1].open && p.x < s.gates[1].x);
  // with too few stones the altar waits
  for (const st of s.pickups.filter(x => x.type === 'wholeStone').slice(0, 5)) { p.x = st.x; p.y = st.y - 6; frame(s); }
  assert.equal(s.wholeStones, 5);
  place(s, 128, 14); assert.ok(!s.altarBuilt);
  for (const st of s.pickups.filter(x => x.type === 'wholeStone' && !x.collected)) { p.x = st.x; p.y = st.y - 6; frame(s); }
  place(s, 128, 14);
  assert.ok(s.altarBuilt && s.cardsFound.has('new_altar'));
  for (let i = 0; i < 300; i++) frame(s);
  assert.equal(s.zones[1].purify, 1);
  place(s, 160, 14);
  for (let f = 0; f < 900 && !s.gates[1].open; f++) frame(s, ['right']);
  assert.ok(s.gates[1].open, 'inner door opened with Judah after the altar');
  for (let f = 0; f < 600 && p.x / TILE < 180; f++) frame(s, ['right']);
  assert.ok(s._judahInside && Math.abs(s.npcs[0].x / TILE - 172) < 1.5, 'Judah stays at the doorway');
});

check('the jar niche receives the found clues; success lights the menorah, colours the chambers and opens the gate', () => {
  const { s, went } = scene();
  const p = s.player, c = s.def.challenge;
  s.clues = new Set(['seal', 'olive']);
  p.x = c.x; p.y = c.y + c.h - p.h;
  s._updateHarvestFeatures(input(['confirm']), audio);
  assert.ok(s.mini instanceof JarSealGame);
  assert.deepEqual([...s.mini.found].sort(), ['olive', 'seal']);
  s.mini.finished = true; s.mini.result = { success: true, perfect: true, progress: {} };
  s._finishMini(audio);
  assert.ok(s.relicTaken && s.challengeDone && s.cardsFound.has('oil_jar'));
  for (let i = 0; i < 300; i++) s._updateHanukkah(1 / 60, audio);
  assert.equal(s.zones[2].purify, 1); assert.equal(s.menorahLit, 1);
  s.draw(ctx);
  p.x = s.def.exit.x; p.y = s.def.exit.y + 40; s._checkExit(audio);
  assert.equal(went.at(-1).name, 'summary');
  assert.equal(went.at(-1).params.hanukkah.clues, 2);
  assert.ok(s.game.save.hasRelic('oilJar'));
});

check('the main route is walkable end to end with real physics once the doors are open', () => {
  const { s } = scene();
  const p = s.player, map = s.map;
  for (const g of s.gates) { g.open = true; for (let r = g.row; r < g.row + g.h; r++) for (let c = g.col; c < g.col + g.w; c++) map.setChar('action', c, r, '.'); }
  let hold = 0;
  for (let f = 0; f < 12000 && p.x < s.def.exit.x; f++) {
    const col = Math.floor((p.x + p.w) / TILE), row = Math.floor((p.y + p.h - 2) / TILE);
    let wall = false;
    for (let dc = 1; dc <= 2; dc++) for (let r = row - 3; r <= row; r++) if (map.isSolid(col + dc, r)) wall = true;
    const jump = wall && p.onGround && hold <= 0;
    if (jump) hold = 24;
    frame(s, ['right', ...(hold-- > 0 ? ['jump'] : [])], jump ? ['jump'] : []);
    if (!p.alive) { p.respawn(); }
  }
  assert.ok(p.x >= s.def.exit.x, `reached the exit (stuck at column ${(p.x / TILE).toFixed(1)})`);
});

console.log(`\n${checks} Hanukkah checks passed`);
