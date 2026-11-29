/**
 * templeMount3d.js — דגם הר הבית בימי הורדוס, לאתגר הסיום של שלב 12.
 *
 * יחידת עולם אחת = 5 אמות. מערב = x שלילי, מזרח = x חיובי, צפון = z שלילי, דרום = z חיובי.
 * מידות פנימיות לפי משנה מידות (עזרת נשים 135×135, ההיכל כמאה אמה) הן קירוב; צורת הרחבה
 * והסטיו לפי יוסף בן מתתיהו, בהמחשה. זהו דגם לימודי סמלי, לא שחזור ארכיאולוגי.
 *
 * כל אזור (`AREAS`) מכיל: שם, תיאור קצר, גופים לתלת־ממד, ומלבן במבט־על לגיבוי דו־ממדי.
 */

const box = (x, z, w, d, h, material, y = 0) => ({ kind: 'box', position: [x, y + h / 2, z], size: [w, h, d], material });
const col = (x, z, h, r, material, y = 0) => ({ kind: 'cylinder', position: [x, y + h / 2, z], size: [r, r, h], material });

export const PLATFORM = { w: 130, d: 100, h: 4 };
const TOP = PLATFORM.h;

function stoa() {
  const nodes = [box(0, 45, 124, 9, 0.6, 'marble', TOP), box(0, 45, 126, 10, 1.2, 'roof', TOP + 11)];
  for (let row = 0; row < 4; row++) for (let i = 0; i < 21; i++)
    nodes.push(col(-60 + i * 6, 41.5 + row * 2.4, 11, 0.45, 'marble', TOP));
  return nodes;
}
function soreg() {
  const nodes = [], x0 = -46, x1 = 42, z0 = -30, z1 = 30, h = 0.9;
  nodes.push(box((x0 + x1) / 2, z0, x1 - x0, 0.4, h, 'lattice', TOP), box((x0 + x1) / 2, z1, x1 - x0, 0.4, h, 'lattice', TOP));
  nodes.push(box(x0, 0, 0.4, z1 - z0, h, 'lattice', TOP), box(x1, -18, 0.4, 24, h, 'lattice', TOP), box(x1, 18, 0.4, 24, h, 'lattice', TOP));
  return nodes;
}
function women() {
  const x0 = 12, s = 27, h = 5, cx = x0 + s / 2;
  return [
    box(cx, 0, s, s, 0.3, 'floor', TOP),
    box(cx, -s / 2, s, 1, h, 'wall', TOP), box(cx, s / 2, s, 1, h, 'wall', TOP),
    box(x0 + s, -9, 1, 9, h, 'wall', TOP), box(x0 + s, 9, 1, 9, h, 'wall', TOP),
    ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => box(cx + a * 10.5, b * 10.5, 5, 5, 5.6, 'wall', TOP)),
  ];
}
function steps() {
  const nodes = [];
  for (let i = 0; i < 5; i++) nodes.push(box(10.5 - i * 0.9, 0, 0.9, 14 - i * 1.4, 0.35 * (i + 1), 'marble', TOP + 0.3));
  nodes.push(box(6.6, -4.2, 1.6, 1.6, 9, 'bronze', TOP + 2), box(6.6, 4.2, 1.6, 1.6, 9, 'bronze', TOP + 2), box(6.6, 0, 1.6, 10, 1.4, 'bronze', TOP + 11));
  return nodes;
}
function court() {
  const x0 = -40, x1 = 6, d = 27, h = 6, cx = (x0 + x1) / 2;
  return [
    box(cx, 0, x1 - x0, d, 0.5, 'floor', TOP + 1.8),
    box(cx, -d / 2, x1 - x0, 1, h, 'wall', TOP + 1.8), box(cx, d / 2, x1 - x0, 1, h, 'wall', TOP + 1.8),
    box(x0, 0, 1, d, h, 'wall', TOP + 1.8),
  ];
}
function altar() {
  return [box(-8, 0, 6.4, 6.4, 2, 'altar', TOP + 2.3), box(-8, 4.5, 2.2, 4, 1.2, 'altar', TOP + 2.3),
    box(-8, 0, 1.6, 1.6, 0.6, 'fire', TOP + 4.3)];
}
function heichal() {
  return [
    box(-30, 0, 18, 14, 20, 'heichal', TOP + 2.3),
    box(-20.5, 0, 3, 20, 20, 'heichal', TOP + 2.3),
    box(-20.5, 0, 3.2, 20.4, 0.7, 'gold', TOP + 22.3),
    box(-18.9, 0, 0.3, 4, 8, 'gold', TOP + 2.3),
  ];
}

/** האזורים שאפשר ללחוץ עליהם. `plan` הוא מלבן במבט־על (x, z, w, d) לגיבוי הדו־ממדי. */
export const AREAS = [
  { id: 'stoa', name: 'הַסְּטָיו הַמַּלְכוּתִי', about: 'אוּלָם עַמּוּדִים גָּדוֹל בַּדָּרוֹם. כָּאן הָיוּ מִסְחָר וַהֲמֻלָּה.',
    nodes: stoa(), plan: [-62, 40, 124, 10] },
  { id: 'soreg', name: 'הַסּוֹרֵג', about: 'גָּדֵר נְמוּכָה. נָכְרִי לֹא נִכְנַס פְּנִימָה מִמֶּנָּה.',
    nodes: soreg(), plan: [-46, -30, 88, 60] },
  { id: 'women', name: 'עֶזְרַת נָשִׁים', about: 'הָעֲזָרָה הָרִאשׁוֹנָה. גַּם נָשִׁים נִכְנְסוּ אֵלֶיהָ.',
    nodes: women(), plan: [12, -13.5, 27, 27] },
  { id: 'steps', name: 'חֲמֵשׁ עֶשְׂרֵה הַמַּעֲלוֹת', about: 'עֲלֵיהֶן עָמְדוּ הַלְּוִיִּם וְשָׁרוּ שִׁיר הַמַּעֲלוֹת. מֵעֲלֵיהֶן — שַׁעַר נִיקָנוֹר.',
    nodes: steps(), plan: [5.5, -7, 6, 14] },
  { id: 'court', name: 'עֶזְרַת יִשְׂרָאֵל וְהַכֹּהֲנִים', about: 'הֶחָצֵר הַפְּנִימִית, סְבִיב הַמִּזְבֵּחַ וְהַהֵיכָל.',
    nodes: court(), plan: [-40, -13.5, 46, 27] },
  { id: 'altar', name: 'הַמִּזְבֵּחַ', about: 'מִזְבַּח הָאֲבָנִים בֶּחָצֵר, עִם כֶּבֶשׁ מִדָּרוֹם.',
    nodes: altar(), plan: [-11.2, -3.2, 6.4, 9.6] },
  { id: 'heichal', name: 'הַהֵיכָל', about: 'הַבִּנְיָן הַגָּבוֹהַּ. בּוֹ עָמְדוּ הַמְּנוֹרָה, הַשֻּׁלְחָן וּמִזְבַּח הַקְּטֹרֶת.',
    nodes: heichal(), plan: [-39, -10, 20, 20] },
];

/** שאלות "איפה זה?" — כל תשובה היא מקום שעברו בו בשלב או שמוזכר בכרטיסיות שלו */
export const MODEL_QUESTIONS = [
  { q: 'אֵיפֹה הָיוּ הַמִּסְחָר וְהַהֲמֻלָּה — שָׁם פָּגַשְׁנוּ אֶת הַסּוֹחֲרִים שֶׁרָבוּ?', answer: 'stoa' },
  { q: 'עַד אֵיזוֹ גָּדֵר נִכְנַס נָכְרִי? (רְאִינוּ אֶת הַשֶּׁלֶט בָּרְחָבָה)', answer: 'soreg' },
  { q: 'עַל מָה עָמְדוּ הַלְּוִיִּם וְשָׁרוּ שִׁיר הַמַּעֲלוֹת?', answer: 'steps' },
  { q: 'אֵיזוֹ עֲזָרָה הָיְתָה פְּתוּחָה גַּם לְנָשִׁים?', answer: 'women' },
  { q: 'בְּאֵיזֶה בִּנְיָן עָמְדָה הַמְּנוֹרָה?', answer: 'heichal' },
];

export function areaAtPlan(x, z) {
  // smaller, inner areas win over the large ones that contain them
  const hits = AREAS.filter(a => { const [px, pz, w, d] = a.plan; return x >= px && x <= px + w && z >= pz && z <= pz + d; });
  return hits.sort((a, b) => a.plan[2] * a.plan[3] - b.plan[2] * b.plan[3])[0] || null;
}
