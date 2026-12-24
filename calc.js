/**
 * 全馬課表計算
 * 可在 Node 與瀏覽器使用。
 */

const PERCENTILES = {
  low: { '5k': { lower: -0.019, upper: 0.099 }, '10k': { lower: -0.042, upper: 0.068 }, sampleNote: true },
  mid: { '5k': { lower: -0.034, upper: 0.056 }, '10k': { lower: -0.048, upper: 0.067 }, sampleNote: false },
  high: { '5k': { lower: -0.052, upper: 0.029 }, '10k': { lower: -0.051, upper: 0.012 }, sampleNote: false },
};

/**
 * @param {number} T 成績秒數
 * @param {number} D 5000 或 10000
 * @param {number} km 等級代表值 35/52/75
 */
function predictMarathonSeconds(T, D, km) {
  const v_r = 42195 / (T * (42195 / D) ** 1.07);
  const v = 0.16018617 + 0.83076202 * v_r + 0.06423826 * (km / 1.609344 / 10);
  return 42195 / v;
}

/** 推估可維持 60 分鐘的配速（秒／公里） */
function calcP60(T, D) {
  const d = D * (3600 / T) ** (1 / 1.06);
  return 3600 / (d / 1000);
}

/** 推估 5K 配速（秒／公里） */
function calcP5(T, D) {
  return (T * (5000 / D) ** 1.06) / 5;
}

function roundToMinute(seconds) {
  return Math.round(seconds / 60) * 60;
}

function marathonDisplayRange(marathonSec, distanceKey, tierKey) {
  const p = PERCENTILES[tierKey][distanceKey];
  const low = roundToMinute(marathonSec * (1 + p.lower));
  const high = roundToMinute(marathonSec * (1 + p.upper));
  return { low, high, point: marathonSec, upper: p.upper, lower: p.lower, sampleNote: PERCENTILES[tierKey].sampleNote };
}

function formatDuration(seconds) {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }
  return `${m}:${String(sec).padStart(2, '0')}`;
}

/** 全馬推估範圍顯示：已取整到分鐘時不顯示 :00 秒 */
function formatMarathonRange(lowSec, highSec) {
  const fmt = (seconds) => {
    const s = Math.round(seconds);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}`;
    return `${m}`;
  };
  return `${fmt(lowSec)} – ${fmt(highSec)}`;
}

function formatPace(secPerKm) {
  const s = Math.round(secPerKm);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function formatPaceRange(lowSec, highSec) {
  return `${formatPace(lowSec)} – ${formatPace(highSec)}`;
}

/**
 * @param {number} marathonSec 全馬推估秒數（點估）
 * @param {number} upper 全馬範圍上界比例（如 0.099）
 */
function trainingZones(marathonSec, upper, P60, P5) {
  const mp = marathonSec / 42.195;
  return {
    easy: { low: mp * 1.08, high: mp * 1.2, label: '輕鬆跑、長跑', feel: '能完整聊天' },
    marathon: { low: mp, high: mp * (1 + upper), label: '馬拉松配速', feel: '專注但穩定' },
    threshold: { low: P60 * 1.0, high: P60 * 1.03, label: '閾值', feel: '只能說短句' },
    sub_threshold: { low: P60 * 1.03, high: P60 * 1.08, label: '閾值以下', feel: '還能說短句，跑完覺得還能再做一組' },
    interval: { low: P5 * 0.99, high: P5 * 1.03, label: '間歇', feel: '很喘，但每組速度一致' },
  };
}

/**
 * 解析成績欄位（不修改 DOM）。
 * @param {{ minutesRaw: string, secondsRaw: string }} raw
 */
function parseTimeFields(raw) {
  const minRaw = String(raw.minutesRaw ?? '').trim();
  const secRaw = String(raw.secondsRaw ?? '').trim();
  if (minRaw === '' || secRaw === '') {
    return { ok: false, message: '請填寫分與秒；留空時無法計算。' };
  }
  if (!/^\d+$/.test(minRaw) || !/^\d+$/.test(secRaw)) {
    return { ok: false, message: '分與秒請輸入非負整數。' };
  }
  const minutes = parseInt(minRaw, 10);
  const seconds = parseInt(secRaw, 10);
  if (seconds > 59) {
    return { ok: false, message: '秒數請在 0–59 之間。' };
  }
  return { ok: true, minutes, seconds };
}

function validateRaceInput(distance, minutes, seconds) {
  const totalSec = minutes * 60 + seconds;
  if (distance === '5k') {
    const min = 14 * 60;
    const max = 50 * 60;
    if (totalSec < min || totalSec > max) {
      return { ok: false, message: '5K 成績請落在 14:00–50:00，請再檢查輸入。' };
    }
  } else {
    const min = 29 * 60;
    const max = 105 * 60;
    if (totalSec < min || totalSec > max) {
      return { ok: false, message: '10K 成績請落在 29:00–105:00，請再檢查輸入。' };
    }
  }
  return { ok: true, totalSec };
}

function computeAll(distance, totalSec, tierKey) {
  const D = distance === '5k' ? 5000 : 10000;
  const km = { low: 35, mid: 52, high: 75 }[tierKey];
  const marathonSec = predictMarathonSeconds(totalSec, D, km);
  const range = marathonDisplayRange(marathonSec, distance, tierKey);
  const P60 = calcP60(totalSec, D);
  const P5 = calcP5(totalSec, D);
  const zones = trainingZones(marathonSec, range.upper, P60, P5);
  return { marathonSec, range, P60, P5, zones, km };
}

const calcApi = {
  PERCENTILES,
  predictMarathonSeconds,
  calcP60,
  calcP5,
  roundToMinute,
  marathonDisplayRange,
  formatDuration,
  formatMarathonRange,
  formatPace,
  formatPaceRange,
  parseTimeFields,
  trainingZones,
  validateRaceInput,
  computeAll,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = calcApi;
}
if (typeof globalThis !== 'undefined') {
  Object.assign(globalThis, calcApi);
}