/**
 * 由 buildExportModel 產生三個工作表的 xlsx
 */
if (typeof module !== 'undefined' && module.exports) {
  require('./xlsx.js');
}

function planExportConsts() {
  if (typeof EXPORT_DAYS_ORDER !== 'undefined' && typeof EXPORT_WARMUP_NOTE !== 'undefined') {
    return { daysOrder: EXPORT_DAYS_ORDER, warmupNote: EXPORT_WARMUP_NOTE };
  }
  const pe = require('./plan-export.js');
  return { daysOrder: pe.EXPORT_DAYS_ORDER, warmupNote: pe.EXPORT_WARMUP_NOTE };
}

function kindToStyle(kind) {
  if (kind === 'rest') return 'rest';
  if (kind === 'quality') return 'quality';
  if (kind === 'long') return 'long';
  if (kind === 'race') return 'race';
  return 'text';
}

function heightForLines(lineCount) {
  return Math.max(22, lineCount * 15 + 8);
}

function maxLinesInWeekDay(day) {
  return String(day.text || '休息').split('\n').length;
}

function buildWorkbookSheets(model) {
  const { daysOrder, warmupNote } = planExportConsts();
  const footnote = warmupNote;
  const dayHeaders = ['週次', '總公里', ...daysOrder.map((d) => `週${d}`)];
  const weekRows = [
    {
      height: 28,
      cells: dayHeaders.map((h) => ({ v: h, style: 'header' })),
    },
  ];
  for (const w of model.weekRows) {
    const cells = [
      { v: w.weekCol, style: 'text' },
      w.week === 16
        ? { v: w.totalDisplay, style: 'text' }
        : { v: w.totalKm, type: 'n', style: 'number' },
    ];
    let maxLines = 1;
    for (const d of daysOrder) {
      const day = w.days[d];
      maxLines = Math.max(maxLines, maxLinesInWeekDay(day));
      cells.push({ v: day.text, style: kindToStyle(day.kind) });
    }
    weekRows.push({ height: heightForLines(maxLines), cells });
  }

  const footnoteRowIndex = weekRows.length + 1;
  weekRows.push({
    height: 36,
    cells: [{ v: footnote, style: 'footnote' }],
  });
  const mergeFootnote = `A${footnoteRowIndex}:${colNameLetter(dayHeaders.length - 1)}${footnoteRowIndex}`;

  const detailHeader = ['週次', '星期', '課名', '公里', '主課內容', '配速', '體感'];
  const detailRows = [
    {
      height: 24,
      cells: detailHeader.map((h) => ({ v: h, style: 'header' })),
    },
  ];
  for (const row of model.detailRows) {
    const paceLines = row.pace ? row.pace.split('\n').length : 1;
    const mainLines = row.name.includes('\n') ? 3 : row.main ? 1 : 0;
    const lineCount = Math.max(1, paceLines + mainLines);
    const isRest = row.name === '休息';
    detailRows.push({
      height: heightForLines(lineCount),
      cells: [
        { v: row.week, type: 'n', style: 'number' },
        { v: `週${row.dayName}`, style: 'text' },
        { v: row.name, style: kindToStyle(row.kind) },
        isRest ? { v: 0, type: 'n', style: 'rest' } : { v: row.km, type: 'n', style: kindToStyle(row.kind) },
        { v: row.main, style: kindToStyle(row.kind) },
        { v: row.pace, style: 'text' },
        { v: row.feel, style: 'text' },
      ],
    });
  }

  const metaRows = [];
  for (const pair of model.metaLines) {
    if (pair[0] === '全馬推估範圍') {
      metaRows.push({
        height: 20,
        cells: [
          { v: pair[0], style: 'header' },
          { v: pair[1] ?? '', style: 'text' },
        ],
      });
      metaRows.push({
        height: 24,
        cells: [
          { v: '訓練配速', style: 'header' },
          { v: '配速', style: 'header' },
          { v: '體感', style: 'header' },
        ],
      });
      for (const row of model.zoneTableRows || []) {
        metaRows.push({
          height: 20,
          cells: [
            { v: row[0], style: 'text' },
            { v: row[1], style: 'number' },
            { v: row[2], style: 'text' },
          ],
        });
      }
      continue;
    }
    metaRows.push({
      height: 20,
      cells: [
        { v: pair[0], style: pair[0] === '項目' ? 'header' : 'text' },
        { v: pair[1] ?? '', style: 'text' },
      ],
    });
  }
  if (model.referencePapers?.length) {
    metaRows.push({
      height: 22,
      cells: [
        { v: '參考論文', style: 'header' },
        { v: model.referencesIntro || '', style: 'text' },
        { v: '', style: 'text' },
      ],
    });
    for (const p of model.referencePapers) {
      metaRows.push({
        height: 40,
        cells: [
          { v: '', style: 'text' },
          {
            v: `${p.cite}：${p.use}。https://doi.org/${p.doi}`,
            style: 'footnote',
          },
          { v: '', style: 'text' },
        ],
      });
    }
  }

  const filterRef = `A1:G${detailRows.length}`;
  const filterDatabase = `$A$1:$G$${detailRows.length}`;

  const ps = model.planStats || {};
  const conditionPairs = [
    ['項目', '內容'],
    ['路跑成績', model.metaLines.find((p) => p[0] === '路跑成績')?.[1] || ''],
    ['週跑量', model.metaLines.find((p) => p[0] === '週跑量')?.[1] || ''],
    ['練法', model.metaLines.find((p) => p[0] === '練法')?.[1] || ''],
    ['全馬推估', model.rangeText],
    ['16 週總公里（不含比賽）', ps.totalKmExRace],
    ['最長一次長跑（公里）', ps.maxLongRunKm],
    ['最高一週跑量（公里）', ps.peakWeekKm],
  ];
  if (model.guide) conditionPairs.push(...model.guide);
  const conditionRows = conditionPairs.map((pair, i) => ({
    height: i >= 8 ? 68 : 22,
    cells: [
      { v: pair[0], style: i === 0 ? 'header' : 'text' },
      pair[0].includes('公里') && typeof pair[1] === 'number'
        ? { v: pair[1], type: 'n', style: 'number' }
        : { v: pair[1] ?? '', style: 'text' },
    ],
  }));

  return [
    {
      name: '16週課表',
      rows: weekRows,
      cols: [11, 8, ...Array(7).fill(14)],
      freeze: { xSplit: 1, ySplit: 1, topLeftCell: 'B2' },
      fitToPage: true,
      page: { landscape: true },
      printTitles: '$1:$1',
      mergeCells: [mergeFootnote],
    },
    {
      name: '條件',
      rows: conditionRows,
      cols: [22, 36],
      fitToPage: true,
      page: { landscape: false },
      printTitles: '$1:$1',
    },
    {
      name: '每日明細',
      rows: detailRows,
      cols: [6, 8, 14, 8, 28, 24, 18],
      freeze: { ySplit: 1, topLeftCell: 'A2' },
      fitToPage: true,
      page: { landscape: true },
      printTitles: '$1:$1',
      autoFilter: filterRef,
      filterDatabase,
    },
    {
      name: '配速與說明',
      rows: metaRows,
      cols: [16, 22, 40],
      fitToPage: true,
      page: { landscape: false },
      printTitles: '$1:$1',
    },
  ];
}

function colNameLetter(col) {
  let c = col + 1;
  let s = '';
  while (c > 0) {
    const r = (c - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    c = Math.floor((c - 1) / 26);
  }
  return s;
}

function buildExcelBytes(model) {
  const sheets = buildWorkbookSheets(model);
  return buildXlsxBytes(sheets);
}

function downloadExcel(model) {
  downloadXlsxBytes(buildExcelBytes(model), model.filename);
}

function downloadXlsxBytes(bytes, filename) {
  const blob = new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { buildWorkbookSheets, buildExcelBytes, downloadExcel };
}
if (typeof globalThis !== 'undefined') {
  globalThis.buildExcelBytes = buildExcelBytes;
  globalThis.downloadExcel = downloadExcel;
  globalThis.downloadXlsxBytes = downloadXlsxBytes;
}