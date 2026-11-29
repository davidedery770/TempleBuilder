import { TILE } from '../game/tilemap.js';
import { T11 } from '../core/hanukkahArt.js';

/**
 * שלב 11 — נס פך השמן. בית שני, ימי החשמונאים.
 *
 * העיקרון: הלימוד הוא המכניקה, לא שער לפניה.
 * א. ירושלים: יהודה המכבי מצטרף ומלווה את השחקן. רק יחד פותחים את השער הכבד.
 * ב. העזרה: בונים מזבח חדש. אוספים רק "אבנים שלמות" (דברים כ״ז, ו׳). אבן שסותתה
 *    בברזל נראית אחרת ואינה נאספת (שמות כ׳, כ״ב; משנה מידות ג׳, ד׳).
 *    הדלת פנימה נפתחת רק אחרי המזבח. זה הסדר במכבים א׳ ד׳.
 * ג. הלשכות: ארבעה רמזים מפוזרים בשלב, ובמחבוא בוחרים את הפך הטהור מבין שישה.
 *    בלי הרמזים אפשר רק לנחש (שבת כ״א ע״ב; שמות כ״ז, כ׳).
 * המקדש מוצג כבר כ"מחולל" באפור בלבד. אין פסלים, חיילים או קרב.
 */
const COLS = 300, ROWS = 20;
const TERRAIN = [
  [0, 79, 15],                                       // העיר
  [80, 169, 14],                                     // העזרה
  [170, 195, 15], [196, 215, 12], [216, 235, 15],    // הלשכות
  [236, 260, 13], [261, 299, 15],
];
const surface = c => TERRAIN.find(([a, b]) => c >= a && c <= b)?.[2] ?? 15;
const pos = (c, h = 0) => ({ x: c * TILE, y: surface(c) * TILE - h });
const onLedge = (c, row, h) => ({ x: c * TILE + 6, y: row * TILE - h });

/** שערים כבדים: הראשון נפתח עם יהודה, השני רק אחרי בניית המזבח */
export const GATES = [
  { id: 'city', col: 76, row: 8, w: 2, h: 7 },
  { id: 'inner', col: 168, row: 6, w: 2, h: 8 },
];
const LEDGES = [
  [12, 12, 4], [18, 9, 4], [44, 12, 3],              // גגות בעיר
  [92, 11, 4], [118, 11, 3], [140, 11, 4], [147, 8, 4], [158, 11, 3],   // העזרה
  [204, 9, 4], [226, 12, 3], [231, 9, 4], [246, 10, 3],                // הלשכות
];
/** ארבעת הרמזים, לפי הסדר שבו פוגשים אותם */
export const CLUE_SPOTS = [
  { clue: 'seal', col: 20, row: 9 },
  { clue: 'intact', col: 149, row: 8 },
  { clue: 'small', col: 206, row: 9 },
  { clue: 'olive', col: 233, row: 9 },
];

export function buildLevel11() {
  const action = Array.from({ length: ROWS }, () => Array(COLS).fill('.'));
  const back = action.map(r => [...r]), front = action.map(r => [...r]);
  for (const [a, b, row] of TERRAIN) for (let c = a; c <= b; c++) {
    for (let y = row; y < ROWS; y++) action[y][c] = '#';
    if (c % 9 === 0 && c < T11.chambers[0]) front[row - 1][c] = 'g';
  }
  // walls above each gate reach the top of the map, so the way through is only the gate itself
  for (const g of GATES) for (let r = 0; r < g.row + g.h; r++)
    for (let c = g.col; c < g.col + g.w; c++) action[r][c] = r < g.row ? '#' : 'B';
  for (const [c, r, w] of LEDGES) for (let x = c; x < c + w; x++) action[r][x] = '=';

  const human = (id, name, col, extra = {}) => ({
    id, name, ...pos(col, 56), w: 30, h: 56, robe: '#e3d6b8', sash: '#6a5a3a', ...extra,
  });

  const wholeStones = [[88, null], [93, 11], [106, null], [119, 11], [142, 11], [159, 11]];
  const ironStones = [98, 112, 134, 153];

  return {
    id: 11, cols: COLS, rows: ROWS,
    back: back.map(r => r.join('')), action: action.map(r => r.join('')), front: front.map(r => r.join('')),
    spawn: pos(2, 46), hideMaterials: true, hanukkah: true, challengeFree: true, maxSparks: 3,
    gates: GATES.map(g => ({ ...g, x: g.col * TILE, y: g.row * TILE, pw: g.w * TILE, ph: g.h * TILE })),
    zones: [
      { id: 'city', x0: 0, x1: (T11.city[1] + 1) * TILE },
      { id: 'court', x0: T11.court[0] * TILE, x1: (T11.court[1] + 1) * TILE },
      { id: 'chambers', x0: T11.chambers[0] * TILE, x1: COLS * TILE },
    ],
    altar: { x: 128 * TILE, ground: 14 * TILE, required: wholeStones.length },
    menorahAt: { x: 286 * TILE, ground: 15 * TILE },
    companion: 'judah',
    npcs: [
      human('judah', 'יְהוּדָה הַמַּכַּבִּי', 7, { robe: '#5a6f8a', sash: '#d9b04a', beardColor: '#3a2a1a', companion: true,
        cardId: 'yehuda_maccabi', lines: [
          'שָׁלוֹם! אֲנִי יְהוּדָה, בְּנוֹ שֶׁל מַתִּתְיָהוּ הַכֹּהֵן. חָזַרְנוּ לִירוּשָׁלַיִם — וּבֵית הַמִּקְדָּשׁ מְחֻלָּל.',
          'רְאוּ כַּמָּה הַכֹּל אָפֹר. נְטַהֵר אוֹתוֹ יַחַד, מָקוֹם אַחַר מָקוֹם, וְהַצֶּבַע יַחֲזֹר.',
          'אֲנִי אֵלֵךְ אִתְּכֶם. אֶת הַשְּׁעָרִים הַכְּבֵדִים נִפְתַּח יַחַד. וְשִׂימוּ לֵב לִמְגִלּוֹת עִם חוֹתָם — הֵן רְמָזִים!',
        ] }),
      human('builder_elder', 'זְקַן הַבּוֹנִים', 84, { cardId: 'new_altar', lines: [
        'הַמִּזְבֵּחַ הַיָּשָׁן נִטְמָא. אֶת אֲבָנָיו גָּנַזְנוּ בְּצַד, וְנִבְנֶה מִזְבֵּחַ חָדָשׁ.',
        'הַתּוֹרָה אוֹמֶרֶת: ״אֲבָנִים שְׁלֵמוֹת תִּבְנֶה אֶת מִזְבַּח ה׳״. אֲבָנִים שֶׁבַּרְזֶל לֹא נָגַע בָּהֶן.',
        'הִסְתַּכְּלוּ הֵיטֵב: אֶבֶן עִם סִימָנֵי אִזְמֵל וּפִנּוֹת חַדּוֹת — לֹא לַמִּזְבֵּחַ. הָבִיאוּ שֵׁשׁ אֲבָנִים שְׁלֵמוֹת אֶל הַסִּימוּן.',
      ] }),
    ],
    /** יהודה נשאר בפתח הלשכות ומשאיר את החיפוש לשחקן */
    judahStays: { col: 172, lines: [
      'אֲנִי אֶשְׁמֹר כָּאן בַּפֶּתַח. אֶת הַפַּךְ תְּחַפְּשׂוּ אַתֶּם — אַתֶּם כְּבָר יוֹדְעִים מָה לְחַפֵּשׂ.',
      'כָּל רֶמֶז שֶׁמְּצָאתֶם יַעֲזֹר לָכֶם לִבְחֹר. בְּלִי רְמָזִים — אֶפְשָׁר רַק לְנַחֵשׁ.',
    ] },
    stations: [
      human('hanukkah_trivia', 'כֹּהֵן זָקֵן', 222, { kind: 'trivia', cardId: 'iron_menorah', robe: '#f2ead6', role: 'priest',
        params: { count: 3, title: 'יְמֵי הַחֲנֻכָּה', speaker: 'כֹּהֵן זָקֵן' } }),
    ],
    checkpoints: [24, 60, 84, 122, 162, 178, 214, 250, 270].map(c => ({ ...pos(c, 34), w: 34, h: 34 })),
    enemies: [
      { type: 'smoke', x: 40 * TILE, y: 11 * TILE },
      { type: 'smoke', x: 64 * TILE, y: 10 * TILE },
      { type: 'smoke', x: 100 * TILE, y: 10 * TILE },
      { type: 'smoke', x: 136 * TILE, y: 9 * TILE },
      { type: 'smoke', x: 156 * TILE, y: 10 * TILE },
      { type: 'mouse', ...pos(184, 18), patrolLeft: 176 * TILE, patrolRight: 194 * TILE },
      { type: 'mouse', ...pos(220, 18), patrolLeft: 217 * TILE, patrolRight: 234 * TILE },
      { type: 'mouse', ...pos(266, 18), patrolLeft: 262 * TILE, patrolRight: 276 * TILE },
    ],
    pickups: [
      ...wholeStones.map(([c, row]) => ({ type: 'wholeStone', ...(row ? onLedge(c, row, 30) : { x: c * TILE + 6, y: surface(c) * TILE - 30 }) })),
      ...ironStones.map(c => ({ type: 'ironStone', x: c * TILE + 4, y: surface(c) * TILE - 26 })),
      ...CLUE_SPOTS.map(s => ({ type: 'clue', kind: s.clue, ...onLedge(s.col, s.row, 34) })),
      ...[34, 101, 180, 240].map(c => ({ type: 'health', ...pos(c, 26) })),
      { type: 'spark', x: 45 * TILE + 8, y: 9 * TILE },
      { type: 'spark', x: 120 * TILE + 8, y: 8 * TILE },
      { type: 'spark', x: 247 * TILE + 8, y: 7 * TILE },
    ],
    challenge: { id: 'jarSeal', kind: 'jarSeal', ...pos(278, 100), w: 72, h: 100, params: { speaker: 'יְהוּדָה הַמַּכַּבִּי' } },
    exit: { ...pos(293, 96), w: 56, h: 96 },
  };
}
