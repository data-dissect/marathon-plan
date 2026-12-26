/**
 * 課表匯出用資料（與網頁顯示共用計算與文字邏輯）
 */
const EXPORT_DAYS_ORDER = ['一', '二', '三', '四', '五', '六', '日'];

const EXPORT_TIER_LABELS = { low: '40 公里以下', mid: '40–65 公里', high: '65 公里以上' };
const EXPORT_METHOD_LABELS = { standard: '一般常規', threshold: '單次閾值（社群改編）' };
const EXPORT_DISTANCE_LABELS = { '5k': '5K', '10k': '10K' };
const EXPORT_WARMUP_NOTE = '總公里數含熱身與收操，熱身收操用輕鬆跑配速。';
const TOOL_URL = 'https://data-dissect.github.io/marathon-plan/';

const DISCLAIMER_LINES = [
  '依據文獻設計，不代表整份課表經研究證實。推估時間不是保證。',
  '開始前，請確認最近一個月跑過接近第 1 週長跑的距離（13／16／20 公里）。達不到就先累積跑量。',
  '出現疼痛或身體不適請先停練；有慢性病、久未運動或懷孕，請先諮詢醫療人員。',
];

const TIER_WARNING_LINE =
  '這個跑量跑全馬，後段通常會比較辛苦。時間允許的話，先把跑量練起來再報名。';

function exportPlanKey(tier, method) {
  return `${tier}_${method === 'standard' ? 'standard' : 'threshold'}`;
}

function exportRoundKm(km) {
  return Math.round(km * 10) / 10;
}

function exportKmLabel(km) {
  const r = exportRoundKm(km);
  const n = Number(r);
  const s = Number.isInteger(n) ? String(n) : String(r);
  return `${s}K`;
}

function computePlanSummaryStats(weeks) {
  let totalKmExRace = 0;
  let peakWeekKm = 0;
  let maxLongRunKm = 0;
  for (const w of weeks) {
    // 比賽週的 total_km 只含賽前練跑，不含 42.195
    totalKmExRace += w.total_km;
    if (w.total_km > peakWeekKm) peakWeekKm = w.total_km;
    for (const d of w.days) {
      if (d.type === 'long' && d.km > maxLongRunKm) maxLongRunKm = d.km;
    }
  }
  return {
    totalKmExRace: exportRoundKm(totalKmExRace),
    peakWeekKm,
    maxLongRunKm,
  };
}

function exportZonePaceText(zones, zoneKey) {
  const z = zones[zoneKey];
  return formatPaceRange(z.low, z.high);
}

function exportMainShort(main) {
  if (!main) return '';
  return main.replace(/組間慢跑\s*(\d+)(?:[–-]\d+)?\s*分鐘/g, '休 $1 分');
}

function exportMarathonSplitKm(day) {
  if (!day) return null;
  if (day.mp_km) return day.mp_km;
  const m = day.main && day.main.match(/最後\s*(\d+(?:\.\d+)?)\s*公里用馬拉松配速/);
  return m ? parseFloat(m[1]) : null;
}

function exportDayPaceDisplayLines(day, zones) {
  if (!day) return [];
  const mpKm = exportMarathonSplitKm(day);
  if (mpKm != null && day.km > mpKm) {
    const easyKm = exportRoundKm(day.km - mpKm);
    const easy = exportZonePaceText(zones, 'easy');
    const mp = exportZonePaceText(zones, 'marathon');
    return [`前 ${exportKmLabel(easyKm)} ${easy}`, `後 ${exportKmLabel(mpKm)} ${mp}`];
  }
  if (day.type === 'quality' && day.zone && zones[day.zone]) {
    return [exportZonePaceText(zones, day.zone)];
  }
  if (day.zone && zones[day.zone]) {
    return [exportZonePaceText(zones, day.zone)];
  }
  return [];
}

/** @returns {string[]} 總表格內分行（不含 HTML） */
function exportDayTableCellLines(day, zones) {
  if (!day) return ['休息'];
  const lines = [`${day.name} ${exportRoundKm(day.km)}`];
  const main = exportMainShort(day.main);
  const mpKm = exportMarathonSplitKm(day);
  const mainIsMpOnly =
    day.main && mpKm != null && day.main.match(/最後\s*\d+(?:\.\d+)?\s*公里用馬拉松配速/);
  if (main && !(mainIsMpOnly && exportDayPaceDisplayLines(day, zones).length > 1)) {
    lines.push(main);
  }
  for (const pl of exportDayPaceDisplayLines(day, zones)) lines.push(pl);
  return lines;
}

/** 總表／Excel 第 1 張表共用（真正換行） */
function exportDayTableCellText(day, zones) {
  return exportDayTableCellLines(day, zones).join('\n');
}

function exportWeekColumnText(week) {
  const line1 = `第 ${week.week} 週`;
  if (week.week === 16) return `${line1}\n比賽週`;
  if (week.recovery) return `${line1}\n恢復週`;
  if (week.phase === '減量') return `${line1}\n減量`;
  return `${line1}\n${week.phase}`;
}

function exportWeekTotalDisplay(week) {
  if (week.week === 16) return `${week.total_km}\n＋全馬`;
  return String(week.total_km);
}

function exportDayPacePlain(day, zones, options = {}) {
  const includeWarmup = options.includeWarmupNote !== false;
  const lines = [];
  if (day.type === 'quality' && day.zone && zones[day.zone]) {
    lines.push(`主課配速 ${exportZonePaceText(zones, day.zone)}／公里`);
    if (includeWarmup) lines.push(EXPORT_WARMUP_NOTE);
  } else if (day.zone === 'easy' && day.mp_km) {
    const easy = exportZonePaceText(zones, 'easy');
    const mp = exportZonePaceText(zones, 'marathon');
    const easyKm = exportRoundKm(day.km - day.mp_km);
    lines.push(`共 ${day.km} 公里：${easyKm} 公里輕鬆跑 ${easy}；${day.mp_km} 公里馬拉松配速 ${mp}`);
  } else if (day.zone && zones[day.zone]) {
    lines.push(`配速 ${exportZonePaceText(zones, day.zone)}／公里`);
  }
  return lines.join('\n');
}

function exportDayFeel(day, zones) {
  if (!day || day.type === 'race') return '';
  if (day.zone && zones[day.zone]) return zones[day.zone].feel;
  return '';
}

function exportDayKind(day) {
  if (!day) return 'rest';
  if (day.type === 'race') return 'race';
  if (day.type === 'quality') return 'quality';
  if (day.type === 'long') return 'long';
  if (day.type === 'easy') return 'easy';
  return 'easy';
}

function exportDayCellLines(day, zones, options = {}) {
  if (!day) return ['休息'];
  const lines = [day.name, `${day.km} 公里`];
  if (day.main) lines.push(day.main);
  const pace = exportDayPacePlain(day, zones, options);
  if (pace) lines.push(pace);
  return lines;
}

function exportWeekPhaseLabel(week) {
  if (week.week === 16) return '比賽週（另加全馬 42.195 公里）';
  let label = week.phase;
  if (week.recovery) label += '／恢復週';
  return label;
}

function exportRaceWeekTotalText(week) {
  return `賽前 ${week.total_km} 公里＋全馬 42.195`;
}

function exportDetailKm(day) {
  if (!day) return 0;
  if (day.type === 'race') return 42.195;
  return day.km;
}

function buildFilename(distance, minutes, seconds, tier, method) {
  const dist = distance === '5k' ? '5K' : '10K';
  const t = `${minutes}m${String(seconds).padStart(2, '0')}s`;
  const tierPart = { low: '40以下km', mid: '40-65km', high: '65以上km' }[tier];
  const methodPart = method === 'standard' ? '一般常規' : '單次閾值';
  const raw = `全馬16週課表_${dist}-${t}_${tierPart}_${methodPart}.xlsx`;
  return raw.replace(/[\\/:*?"<>|]/g, '_');
}

/**
 * @returns {object|null} 輸入無效時 null
 */
function buildExportModel(input) {
  const { distance, tier, method, minutes, seconds, plansData } = input;
  const parsed = parseTimeFields({ minutesRaw: String(minutes), secondsRaw: String(seconds) });
  if (!parsed.ok) return null;
  const v = validateRaceInput(distance, parsed.minutes, parsed.seconds);
  if (!v.ok) return null;

  const computed = computeAll(distance, v.totalSec, tier);
  const key = exportPlanKey(tier, method);
  let weeks = plansData.plans[key];
  if (!weeks || weeks.length !== 16) return null;

  if (input.strength) weeks = strengthPlan(weeks, input.strength);
  const zones = computed.zones;
  const rangeText = formatMarathonRange(computed.range.low, computed.range.high);
  const timeStr = `${parsed.minutes}:${String(parsed.seconds).padStart(2, '0')}`;

  const weekRows = [];
  const detailRows = [];

  for (const week of weeks) {
    const dayMap = {};
    for (const d of week.days) dayMap[d.day] = d;

    const dayCells = {};
    for (const dayName of EXPORT_DAYS_ORDER) {
      const day = dayMap[dayName];
      const extra = week.extra?.[dayName];
      const withExtra = text => extra ? (day ? text + '\n' : '') + extra : text;
      dayCells[dayName] = {
        text: withExtra(exportDayTableCellText(day, zones)),
        kind: exportDayKind(day),
      };
      detailRows.push({
        week: week.week,
        dayName,
        name: withExtra(day ? day.name : '休息'),
        km: exportDetailKm(day),
        main: day?.main || '',
        pace: day ? exportDayPacePlain(day, zones, { includeWarmupNote: false }) : '',
        feel: exportDayFeel(day, zones),
        kind: exportDayKind(day),
        planDay: day,
      });
    }

    weekRows.push({
      week: week.week,
      phase: exportWeekPhaseLabel(week),
      weekCol: exportWeekColumnText(week),
      totalKm: week.total_km,
      totalDisplay: exportWeekTotalDisplay(week),
      days: dayCells,
    });
  }

  const zoneOrder = ['easy', 'marathon', 'threshold', 'sub_threshold', 'interval'];
  const zoneTableRows = zoneOrder.map((k) => {
    const z = zones[k];
    return [z.label, `${formatPaceRange(z.low, z.high)}／公里`, z.feel];
  });

  const metaLines = [
    ['項目', '內容'],
    ['路跑成績', `${EXPORT_DISTANCE_LABELS[distance]} ${timeStr}`],
    ['週跑量', EXPORT_TIER_LABELS[tier]],
    ['練法', EXPORT_METHOD_LABELS[method]],
    ['全馬推估範圍', rangeText],
    ['訓練課說明', EXPORT_WARMUP_NOTE],
    ['', ''],
    ...DISCLAIMER_LINES.map((line) => ['提醒', line]),
  ];
  if (tier === 'low') metaLines.push(['提醒', TIER_WARNING_LINE]);
  metaLines.push(['', ''], ['工具網址', TOOL_URL]);

  const planStats = computePlanSummaryStats(weeks);

  return {
    guide: input.strength ? strengthGuide(weeks, input.strength) : null,
    filename: buildFilename(distance, parsed.minutes, parsed.seconds, tier, method),
    rangeText,
    planStats,
    zones,
    weeks,
    weekRows,
    detailRows,
    zoneTableRows,
    referencePapers: typeof REFERENCE_PAPERS !== 'undefined' ? REFERENCE_PAPERS : [],
    referencesIntro: typeof REFERENCES_INTRO !== 'undefined' ? REFERENCES_INTRO : '',
    metaLines,
    summary: { distance, tier, method, minutes: parsed.minutes, seconds: parsed.seconds, timeStr },
  };
}

const exportApi = {
  EXPORT_DAYS_ORDER,
  EXPORT_WARMUP_NOTE,
  EXPORT_TIER_LABELS,
  EXPORT_METHOD_LABELS,
  TOOL_URL,
  buildExportModel,
  exportDayPacePlain,
  exportDayTableCellText,
  exportDayTableCellLines,
  exportDayPaceDisplayLines,
  exportWeekColumnText,
  exportWeekTotalDisplay,
  computePlanSummaryStats,
  exportDayCellLines,
  buildFilename,
};

if (typeof module !== 'undefined' && module.exports) {
  Object.assign(globalThis, require('./strength.js'));
  require('./calc.js');
  require('./references.js');
  module.exports = exportApi;
}
if (typeof globalThis !== 'undefined') {
  Object.assign(globalThis, exportApi);
}