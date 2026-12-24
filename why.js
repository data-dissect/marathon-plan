/** 「為什麼這樣排？」說明文字 */
const WHY_ITEMS = {
  marathon_estimate: {
    title: '全馬推估',
    text: '只用短距離成績常會太樂觀。這裡把週跑量一起算進去，但個人差異仍很大。',
    level: 'C',
    source: '10.1186/s13102-016-0052-y',
  },
  easy: {
    title: '輕鬆跑',
    text: '以輕鬆跑為主是各種課表的共同點。精確比例沒有定論。',
    level: '比例＝設計選擇',
    source: '10.1007/s40279-024-02034-z',
  },
  long_progression: {
    title: '長跑加長',
    text: '每次不超過近四週最長一次的 110%。有研究發現單次超過 10–30% 時，過度使用傷害風險較高；這是關聯，10% 以內也不代表一定安全。',
    level: 'C',
    source: '10.1136/bjsports-2024-109380',
  },
  longest_long: {
    title: '最長長跑',
    text: '公開課表平均最長約 31–35 公里。跑量較少的等級只排到 26 公里，因為硬排 30 公里會占掉太多週跑量。',
    level: 'C＋設計選擇',
    source: '10.1186/s40798-024-00717-5',
  },
  taper: {
    title: '賽前減量',
    text: '統合分析支持總量減少約 41–60%、保留強度。研究對象是訓練有素的選手。',
    level: 'A（外推到業餘）',
    source: '10.1371/journal.pone.0282838',
  },
  standard: {
    title: '一般常規',
    text: '節奏、間歇、馬拉松配速輪流。各種強度分配誰比較好，目前沒有定論。',
    level: '設計選擇',
    source: '10.1007/s40279-024-02034-z',
  },
  threshold_method: {
    title: '單次閾值（社群改編）',
    text: '這不是挪威原版。原版是菁英 1500／5000 公尺選手的雙閾值，早晚各一次，每週最多到 150–180 公里。這裡是跑步社群的改法，一天只練一次；組數和公里數是我們設計的，沒有業餘全馬跑者的直接試驗。',
    level: 'D',
    source: '10.3390/ijerph20053782',
  },
  plan_structure: {
    title: '16 週、恢復週、每週幾堂',
    text: '沒有找到直接比較的試驗。',
    level: '設計選擇',
    source: '—',
  },
};

function doiHref(source) {
  if (!source || source === '—') return null;
  return `https://doi.org/${source}`;
}

function formatWhySourceHtml(source) {
  if (!source || source === '—') return '—';
  const href = doiHref(source);
  return `<a href="${href}" target="_blank" rel="noopener noreferrer">${source}</a>`;
}

/**
 * @returns {string|null} null 表示不顯示按鈕
 */
function getWhyKey(day, week, method, maxLongKm) {
  if (day.type === 'race') return null;
  if (day.type === 'easy' && day.name === '輕鬆跑') return 'easy';
  if (day.type === 'long') {
    if (day.km >= maxLongKm - 0.1) return 'longest_long';
    return 'long_progression';
  }
  if (day.type === 'quality') {
    if (week.phase === '比賽週') return 'taper';
    if (week.phase === '減量') return 'taper';
    if (method === 'threshold' && (day.zone === 'sub_threshold' || day.name.includes('閾值'))) {
      return 'threshold_method';
    }
    return 'standard';
  }
  return null;
}

function getWhyContent(key) {
  return WHY_ITEMS[key] || WHY_ITEMS.plan_structure;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { WHY_ITEMS, getWhyKey, getWhyContent, doiHref, formatWhySourceHtml };
}
if (typeof globalThis !== 'undefined') {
  globalThis.getWhyKey = getWhyKey;
  globalThis.getWhyContent = getWhyContent;
  globalThis.doiHref = doiHref;
  globalThis.formatWhySourceHtml = formatWhySourceHtml;
}