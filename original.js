/**
 * 挪威雙閾值原版一週。逐格對應 Casado 等 2023 表 2（改編自 Bakken），不縮放、不換算配速。
 * km 是表上寫明的距離加總（輕鬆跑＋以距離計的主課）；週二早上 5×6 分鐘只寫時間，不估公里數。
 */
const ORIGINAL_SOURCE = {
  cite: 'Casado 等 2023，International Journal of Environmental Research and Public Health，表 2（改編自 Bakken），CC BY 4.0 授權，本頁譯成中文並重新排版',
  doi: '10.3390/ijerph20053782',
};

const ORIGINAL_EASY_WRAP = ['前：輕鬆跑 5 公里', '後：輕鬆跑 2 公里'];

function originalSession(name, main, km) {
  return { kind: 'quality', km, lines: [name, ...main, ...ORIGINAL_EASY_WRAP] };
}

const ORIGINAL_WEEK = [
  { day: '一',
    am: { kind: 'easy', km: 15, lines: ['輕鬆跑 15 公里'] },
    pm: { kind: 'easy', km: 12, lines: ['輕鬆跑 12 公里', '＋衝刺、技術練習'] } },
  { day: '二',
    am: originalSession('閾值 5×6 分鐘', ['乳酸 2.5 mmol/L', '組間恢復 1 分鐘'], 7),
    pm: originalSession('閾值 10×1000 公尺', ['乳酸 3.5 mmol/L', '組間恢復 1 分鐘'], 17) },
  { day: '三',
    am: { kind: 'easy', km: 16, lines: ['輕鬆跑 16 公里', '＋重量訓練'] },
    pm: { kind: 'easy', km: 10, lines: ['輕鬆跑 10 公里', '＋衝刺、技術練習'] } },
  { day: '四',
    am: originalSession('閾值 5×2 公里', ['乳酸 2.5 mmol/L', '組間恢復 1 分鐘'], 17),
    pm: originalSession('閾值 25×400 公尺', ['乳酸 3.5 mmol/L', '組間恢復 30 秒'], 17) },
  { day: '五',
    am: { kind: 'easy', km: 15, lines: ['輕鬆跑 15 公里'] },
    pm: { kind: 'rest', km: 0, lines: ['休息'] } },
  { day: '六',
    am: originalSession('上坡 20×200 公尺', ['乳酸 8 mmol/L', '慢跑回起點 70 秒'], 11),
    pm: { kind: 'easy', km: 10, lines: ['輕鬆跑 10 公里'] } },
  { day: '日',
    am: { kind: 'long', km: 21, lines: ['輕鬆跑 21 公里'] },
    pm: { kind: 'rest', km: 0, lines: ['休息'] } },
];

const ORIGINAL_LISTED_KM = ORIGINAL_WEEK.reduce((sum, d) => sum + d.am.km + d.pm.km, 0);

const ORIGINAL_NOTES = [
  '這是世界級 1500／5000 公尺選手的一週範例，不是全馬課表，也不是建議你照著練。',
  '照論文原表呈現，沒有依你的成績或週跑量調整。',
  `表上寫明的距離加起來是 ${ORIGINAL_LISTED_KM} 公里，另加週二早上的 30 分鐘閾值（論文只寫時間）和組間恢復。論文寫這套練法每週最多到 150–180 公里。`,
  '原版用測血乳酸來控制強度，論文沒有給配速，所以這裡不換算。',
  '論文沒有提供 16 週全馬版本或賽前減量，並寫明用在全馬「仍不確定」。',
];

const ORIGINAL_FILENAME = '挪威雙閾值_原版一週.xlsx';

/** 原版一週的 Excel（一張表＋說明） */
function buildOriginalSheets() {
  const row = (label, slot) => ({
    height: 90,
    cells: [
      { v: label, style: 'header' },
      ...ORIGINAL_WEEK.map((d) => ({
        v: d[slot].lines.join('\n'),
        style: { rest: 'rest', quality: 'quality', long: 'long' }[d[slot].kind] || 'text',
      })),
    ],
  });
  const common = { fitToPage: true, printTitles: '$1:$1' };
  return [
    { ...common,
      name: '原版一週',
      rows: [
        { height: 28, cells: ['', ...ORIGINAL_WEEK.map((d) => `週${d.day}`)].map((v) => ({ v, style: 'header' })) },
        row('早上', 'am'),
        row('晚上', 'pm'),
      ],
      cols: [8, ...Array(7).fill(20)],
      freeze: { xSplit: 1, ySplit: 1, topLeftCell: 'B2' },
      page: { landscape: true } },
    { ...common,
      name: '說明與出處',
      rows: [
        { height: 24, cells: [{ v: '項目', style: 'header' }, { v: '內容', style: 'header' }] },
        ...ORIGINAL_NOTES.map((v) => ({ height: 52, cells: [{ v: '說明', style: 'text' }, { v, style: 'text' }] })),
        { height: 52, cells: [{ v: '出處', style: 'text' }, { v: `${ORIGINAL_SOURCE.cite} https://doi.org/${ORIGINAL_SOURCE.doi}`, style: 'text' }] },
        { height: 24, cells: [{ v: '工具網址', style: 'text' }, { v: 'https://data-dissect.github.io/marathon-plan/', style: 'text' }] },
      ],
      cols: [12, 70],
      page: { landscape: false } },
  ];
}

const originalApi = { ORIGINAL_SOURCE, ORIGINAL_WEEK, ORIGINAL_LISTED_KM, ORIGINAL_NOTES, ORIGINAL_FILENAME, buildOriginalSheets };
if (typeof module !== 'undefined' && module.exports) module.exports = originalApi;
if (typeof globalThis !== 'undefined') Object.assign(globalThis, originalApi);
