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
  const dayHeaders = ['週次', '階段', '總公里', ...daysOrder.map((d) => `週${d}`)];
  const weekRows = [
    {
      height: 28,
      cells: dayHeaders.map((h) => ({ v: h, style: 'header' })),
    },
  ];
  for (const w of model.weekRows) {
    const cells = [
      { v: w.week, type: 'n', style: 'number' },
      { v: w.phase, style: 'text' },
      { v: w.totalKm, type: 'n', style: 'number' },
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
    const mainLines = row.main ? 1 : 0;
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

  const metaRows = model.metaLines.map((pair, i) => ({
    height: 20,
    cells: [
      { v: pair[0], style: i === 0 ? 'header' : 'text' },
      { v: pair[1] ?? '', style: 'text' },
    ],
  }));

  const filterRef = `A1:G${detailRows.length}`;
  const filterDatabase = `$A$1:$G$${detailRows.length}`;

  return [
    {
      name: '16週課表',
      rows: weekRows,
      cols: [5, 18, 10, ...Array(7).fill(16)],
      freeze: { xSplit: 1, ySplit: 1, topLeftCell: 'B2' },
      fitToPage: true,
      page: { landscape: true },
      printTitles: '$1:$1',
      mergeCells: [mergeFootnote],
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
      cols: [16, 64],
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
  const bytes = buildExcelBytes(model);
  const blob = new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = model.filename;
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
}