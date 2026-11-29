import { TILE } from '../game/tilemap.js';

/**
 * שלב 12 — תפארת הורדוס. בית שני בשיא פארו, ושנאת חינם מתחת לפאר.
 *
 * המכניקה: משכינים שלום. הלל מלמד ארבעה משפטים. בכל ריב בדרך בוחרים את המשפט
 * שמתאים למצב (מיני־משחק `quarrel`). שלושה ריבים חוסמים את הדרך, והרביעי,
 * ביציע העליון של הסטיו, הוא רשות. סוף השלב משתנה לפי מספר בעלי הברית:
 * רק מי שהשכין שלום בכל הארבעה פותח את כרטיסיית "אהבת חינם".
 * אתגר הפרק: דגם הר הבית בתלת־ממד — "איפה זה?" על מקומות שעברו בהם.
 *
 * אזורים: הסטיו המלכותי (0–109), הרחבה והסורג (110–209), עזרת נשים וחמש עשרה המעלות (210–319).
 * אין קרב ואין חיילים; בגלל ההמולה יש רק יונים שנבהלו וגדיים שברחו מהדוכנים.
 */
const COLS = 320, ROWS = 20;
const TERRAIN = [
  [0, 109, 15],                                   // הסטיו המלכותי
  [110, 209, 14],                                 // הרחבה
  [210, 249, 15],                                 // עזרת נשים
  [250, 254, 14], [255, 259, 13], [260, 319, 12], // חמש עשרה המעלות ומעליהן
];
export const STEPS = { from: 250, to: 264 };
const surface = c => TERRAIN.find(([a, b]) => c >= a && c <= b)?.[2] ?? 15;
const pos = (c, h = 0) => ({ x: c * TILE, y: surface(c) * TILE - h });
const onLedge = (c, row, h) => ({ x: c * TILE + 6, y: row * TILE - h });

/** כותרות העמודים בסטיו הן מדפים, והיציע העליון (שורה 8) מוביל לריב הרשות */
const LEDGES = [
  [19, 12, 3], [29, 12, 3], [39, 12, 3], [44, 9, 3], [54, 12, 3], [62, 12, 3], [66, 9, 16],
  [124, 11, 3], [138, 11, 3], [172, 11, 3], [184, 11, 3], [232, 12, 3], [238, 9, 3],
];
export const QUARREL_SPOTS = [
  { quarrel: 'merchants', col: 88, blocks: true, robeA: '#c9a07a', robeB: '#8aa07a' },
  { quarrel: 'friends', col: 74, row: 9, blocks: false, robeA: '#e6eef6', robeB: '#f2ead6' },
  { quarrel: 'guest', col: 150, blocks: true, robeA: '#b07a9a', robeB: '#9aa8c0' },
  { quarrel: 'workers', col: 203, blocks: true, robeA: '#a8946a', robeB: '#8a9aa0' },
];

export function buildLevel12() {
  const action = Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
  const back = action.map(r => [...r]), front = action.map(r => [...r]);
  for (const [a, b, row] of TERRAIN) for (let c = a; c <= b; c++) {
    for (let y = row; y < ROWS; y++) action[y][c] = '#';
    if (c % 11 === 0 && c > 110) front[row - 1][c] = 'g';
  }
  for (const [c, r, w] of LEDGES) for (let x = c; x < c + w; x++) action[r][x] = '=';
  // a blocking quarrel fills its passage up to the top of the map: the way on is to make peace
  const quarrels = QUARREL_SPOTS.map(q => {
    const ground = q.row ?? surface(q.col);
    const unblocks = q.blocks ? { cols: [q.col + 3, q.col + 4], rows: [0, ground - 1] } : null;
    if (unblocks) for (const c of unblocks.cols) for (let r = 0; r <= unblocks.rows[1]; r++) action[r][c] = 'P';
    return {
      id: 'quarrel_' + q.quarrel, name: 'רִיב', kind: 'quarrel', required: true, quarrel: true, optional: !q.blocks,
      x: q.col * TILE, y: ground * TILE - 56, w: 70, h: 56, robeA: q.robeA, robeB: q.robeB, unblocks,
      params: { quarrel: q.quarrel },
    };
  });

  const human = (id, name, col, extra = {}) => ({
    id, name, ...pos(col, 56), w: 30, h: 56, robe: '#e8e2d0', sash: '#6a5a3a', ...extra,
  });

  return {
    id: 12, cols: COLS, rows: ROWS,
    back: back.map(r => r.join('')), action: action.map(r => r.join('')), front: front.map(r => r.join('')),
    spawn: pos(2, 46), hideMaterials: true, herod: true, challengeFree: true, maxSparks: 3,
    stoaColumns: Array.from({ length: 9 }, (_, i) => 20 + i * 10),
    soreg: { x0: 165 * TILE, x1: 194 * TILE, sign: 170 * TILE, ground: 14 * TILE },
    steps: { x0: STEPS.from * TILE, ground: 15 * TILE },
    alliesAt: { x: 268 * TILE, ground: 12 * TILE },
    npcs: [
      human('hillel', 'הִלֵּל הַזָּקֵן', 7, { robe: '#f0ead8', sash: '#8a7a5a', beardColor: '#f4f4f4', cardId: 'hillel', teachesSayings: true, lines: [
        'שָׁלוֹם! אֲנִי הִלֵּל. בָּאתִי מִבָּבֶל כְּדֵי לִלְמֹד תּוֹרָה, וְלִמַּדְתִּי דָּבָר אֶחָד מֵעַל הַכֹּל: לֶאֱהֹב אֶת הַבְּרִיּוֹת.',
        'הַר הַבַּיִת יָפֶה מְאֹד. אֲבָל יֵשׁ כָּאן הַרְבֵּה רִיבִים — וְשִׂנְאַת חִנָּם יְכוֹלָה לְהַפִּיל אֲפִלּוּ בִּנְיָן כָּזֶה.',
        'קְחוּ אִתְּכֶם אַרְבָּעָה מִשְׁפָּטִים שֶׁלִּי. בְּכָל רִיב הַקְשִׁיבוּ לִשְׁנֵי הַצְּדָדִים, וּבַחֲרוּ אֶת הַמִּשְׁפָּט שֶׁמַּתְאִים לָרִיב הַזֶּה.',
      ] }),
      human('stoa_guide', 'מַדְרִיךְ בַּסְּטָיו', 14, { cardId: 'royal_stoa', lines: [
        'זֶה הַסְּטָיו הַמַּלְכוּתִי: אַרְבַּע שׁוּרוֹת שֶׁל עַמּוּדִים, וּמֵעֲלֵיהֶם גַּג אָרֹךְ. כָּאן קוֹנִים וּמוֹכְרִים.',
        'אֶפְשָׁר לְטַפֵּס עַל הַכּוֹתָרוֹת. בַּיָּצִיעַ הָעֶלְיוֹן מִישֶׁהוּ צָרִיךְ עֶזְרָה — אִם תִּרְצוּ.',
      ] }),
      human('soreg_guard', 'לֵוִי שׁוֹמֵר', 168, { robe: '#e6eef6', sash: '#5a7fb0', cardId: 'soreg', lines: [
        'זֶה הַסּוֹרֵג — גָּדֵר נְמוּכָה סְבִיב הָעֲזָרוֹת. עַל הַשְּׁלָטִים כָּתוּב: נָכְרִי לֹא יִכָּנֵס פְּנִימָה מִכָּאן.',
        'לְכָל מָקוֹם בְּהַר הַבַּיִת יֵשׁ קְדֻשָּׁה מִשֶּׁלּוֹ. כְּכָל שֶׁמִּתְקָרְבִים לַהֵיכָל — הַקְּדֻשָּׁה גְּדֵלָה.',
      ] }),
      human('levite_steps', 'לֵוִי מְשׁוֹרֵר', 247, { robe: '#e6eef6', sash: '#5a7fb0', cardId: 'fifteen_steps', lines: [
        'אֵלֶּה חֲמֵשׁ עֶשְׂרֵה הַמַּעֲלוֹת. עֲלֵיהֶן אֲנַחְנוּ הַלְּוִיִּם עוֹמְדִים וְשָׁרִים — מַעֲלָה אַחַת לְכָל ״שִׁיר הַמַּעֲלוֹת״ בִּתְהִלִּים.',
        'לְמַעְלָה שַׁעַר נִיקָנוֹר, שֶׁדַּלְתוֹתָיו מִנְּחֹשֶׁת. מִשָּׁם נִכְנָסִים לַעֲזָרָה הַפְּנִימִית.',
      ] }),
    ],
    stations: [
      ...quarrels,
      human('herod_trivia', 'תַּלְמִיד שֶׁל הִלֵּל', 226, { kind: 'trivia', cardId: 'herod_building', beard: false,
        params: { count: 3, title: 'בֵּית הִלֵּל וּבִנְיַן הוֹרְדוֹס', speaker: 'תַּלְמִיד שֶׁל הִלֵּל' } }),
    ],
    checkpoints: [22, 50, 84, 114, 144, 176, 200, 230, 268, 296].map(c => ({ ...pos(c, 34), w: 34, h: 34 })),
    enemies: [
      { type: 'dove', x: 34 * TILE, y: 9 * TILE },
      { type: 'dove', x: 100 * TILE, y: 10 * TILE },
      { type: 'goat', ...pos(126, 30), patrolLeft: 116 * TILE, patrolRight: 140 * TILE },
      { type: 'dove', x: 160 * TILE, y: 9 * TILE },
      { type: 'goat', ...pos(180, 30), patrolLeft: 176 * TILE, patrolRight: 196 * TILE },
      { type: 'dove', x: 236 * TILE, y: 8 * TILE },
    ],
    pickups: [
      ...[[20, 12], [30, 12], [45, 9], [70, 9], [78, 9], [125, 11], [139, 11], [173, 11], [185, 11], [239, 9]]
        .map(([c, r]) => ({ type: 'marble', ...onLedge(c, r, 28) })),
      ...[[60, null], [118, null], [212, null], [280, null]].map(([c]) => ({ type: 'marble', x: c * TILE + 6, y: surface(c) * TILE - 28 })),
      ...[36, 132, 220, 284].map(c => ({ type: 'health', ...pos(c, 26) })),
      { type: 'spark', x: 80 * TILE + 8, y: 6 * TILE },
      { type: 'spark', x: 185 * TILE + 8, y: 7 * TILE },
      { type: 'spark', x: 239 * TILE + 8, y: 6 * TILE },
    ],
    challenge: { id: 'templeModel', kind: 'templeModel', ...pos(292, 100), w: 72, h: 100, params: {} },
    exit: { ...pos(311, 96), w: 56, h: 96 },
  };
}
