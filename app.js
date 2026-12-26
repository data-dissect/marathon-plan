/* global PLANS_DATA, formatMarathonRange, formatPaceRange, validateRaceInput, parseTimeFields, computeAll, getWhyKey, getWhyContent, formatWhySourceHtml */

const english = new URLSearchParams(location.search).get('lang') === 'en';
const DAYS_ORDER = ['一', '二', '三', '四', '五', '六', '日'];

const TIER_LABELS = { low: '40 公里以下', mid: '40–65 公里', high: '65 公里以上' };
const METHOD_LABELS = { standard: '一般常規', threshold: '單次閾值（社群改編）' };
const DISTANCE_LABELS = { '5k': '5K', '10k': '10K' };

const DEFAULT_TIME = {
  '5k': { minutes: 25, seconds: 0 },
  '10k': { minutes: 52, seconds: 0 },
};

const state = {
  distance: '5k',
  tier: 'mid',
  method: 'standard',
};

/** 長片公開後才填網址；留空時不顯示「看影片」，避免連到私人影片 */
const VIDEO_URL = 'https://youtu.be/_SiOPgh3NaU';
const SUBSCRIBE_URL = 'https://www.youtube.com/@datadissect?sub_confirmation=1';

let timeEditedByUser = false;

const els = {
  distance: document.getElementById('distance'),
  min: document.getElementById('minutes'),
  sec: document.getElementById('seconds'),
  tier: document.getElementById('tier'),
  method: document.getElementById('method'),
  inputAlert: document.getElementById('input-alert'),
  results: document.getElementById('results'),
  summaryStrip: document.getElementById('summary-strip'),
  marathonEstimate: document.getElementById('marathon-estimate'),
  zones: document.getElementById('zones'),
  weekBars: document.getElementById('week-bars'),
  weeksContainer: document.getElementById('weeks-container'),
  tierWarning: document.getElementById('tier-warning'),
  printSummary: document.getElementById('print-summary'),
  btnExcel: document.getElementById('btn-excel'),
  modal: document.getElementById('why-modal'),
  modalTitle: document.getElementById('why-modal-title'),
  modalBody: document.getElementById('why-modal-body'),
  modalMeta: document.getElementById('why-modal-meta'),
};

function planKey() {
  return `${state.tier}_${state.method === 'standard' ? 'standard' : 'threshold'}`;
}

function maxLongKm(weeks) {
  let m = 0;
  for (const w of weeks) {
    for (const d of w.days) {
      if (d.type === 'long' && d.km > m) m = d.km;
    }
  }
  return m;
}

function bindSegmented(container, key) {
  container.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state[key] = btn.dataset.value;
      container.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      render();
    });
  });
}

function applyDefaultTime(distance) {
  const d = DEFAULT_TIME[distance];
  els.min.value = String(d.minutes);
  els.sec.value = String(d.seconds);
}

function bindDistance() {
  els.distance.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.value;
      if (next === state.distance) return;
      state.distance = next;
      els.distance.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      if (!timeEditedByUser) {
        applyDefaultTime(next);
      }
      render();
    });
  });
}

function parseInputs() {
  return parseTimeFields({ minutesRaw: els.min.value, secondsRaw: els.sec.value });
}

function whyButton(key) {
  if (!key) return '';
  return `<button type="button" class="btn-link why-btn" data-why="${key}">為什麼這樣排？</button>`;
}

function buildDayMap(week) {
  const map = {};
  for (const d of week.days) map[d.day] = d;
  return map;
}

function dayCellHtml(day, zones) {
  const lines = exportDayTableCellLines(day, zones);
  if (lines.length === 1 && lines[0] === '休息') {
    return '<div class="cell-line cell-rest">休息</div>';
  }
  const paceCount = day ? exportDayPaceDisplayLines(day, zones).length : 0;
  const paceStart = paceCount > 0 ? lines.length - paceCount : lines.length;
  const parts = lines.map((line, i) => {
    let cls = 'cell-line';
    if (i === 0) cls += ' cell-title';
    else if (i >= paceStart) cls += ' cell-pace';
    if (i === 0) {
      return `<div class="${cls}"><strong>${escapeHtml(line)}</strong></div>`;
    }
    return `<div class="${cls}">${escapeHtml(line)}</div>`;
  });
  return parts.join('');
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function weekColumnHtml(week) {
  const text = exportWeekColumnText(week);
  const [l1, l2] = text.split('\n');
  return `<div class="cell-line"><strong>${escapeHtml(l1)}</strong></div><div class="cell-line cell-phase">${escapeHtml(l2 || '')}</div>`;
}

function renderMasterTable(weeks, zones, method) {
  const maxLong = maxLongKm(weeks);
  const table = document.createElement('table');
  table.id = 'master-schedule';
  table.className = 'master-table';
  table.innerHTML = `
    <thead>
      <tr>
        <th class="col-week" scope="col">週次</th>
        <th class="col-total" scope="col">總公里<span class="th-unit">（公里）</span></th>
        ${DAYS_ORDER.map((d) => `<th scope="col">週${d}<span class="th-unit">（公里）</span></th>`).join('')}
      </tr>
    </thead>
    <tbody></tbody>
  `;
  const tbody = table.querySelector('tbody');

  for (const week of weeks) {
    const tr = document.createElement('tr');
    tr.dataset.week = String(week.week);
    if (week.recovery) tr.classList.add('row-recovery');
    if (week.phase === '減量') tr.classList.add('row-taper');
    if (week.week === 16) tr.classList.add('row-race-week');

    const weekCell = document.createElement('td');
    weekCell.className = 'col-week';
    weekCell.innerHTML = weekColumnHtml(week);

    const totalCell = document.createElement('td');
    totalCell.className = 'col-total mono';
    if (week.week === 16) {
      totalCell.innerHTML = `<div class="total-race"><div>${week.total_km}</div><div class="total-race-plus">＋全馬</div></div>`;
    } else {
      totalCell.textContent = exportWeekTotalDisplay(week);
    }

    tr.append(weekCell, totalCell);

    const dayMap = buildDayMap(week);
    for (const dayName of DAYS_ORDER) {
      const day = dayMap[dayName];
      const whyKey = day ? getWhyKey(day, week, method, maxLong) : null;
      const td = document.createElement('td');
      const kind = exportDayKind(day);
      td.className = `day-cell kind-${kind}`;
      if (whyKey) {
        td.dataset.why = whyKey;
        td.setAttribute('role', 'button');
        td.setAttribute('tabindex', '0');
        td.setAttribute('title', '點一下看為什麼這樣排');
      }
      const extra = week.extra?.[dayName];
      td.innerHTML = day || !extra ? dayCellHtml(day, zones) : '';
      if (extra) td.innerHTML += `<div class="lift-tag">${extra}</div>`;
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }

  els.weeksContainer.innerHTML = '';
  els.weeksContainer.appendChild(table);

  els.weeksContainer.querySelectorAll('.day-cell[data-why]').forEach((cell) => {
    const open = () => openWhy(cell.dataset.why);
    cell.addEventListener('click', open);
    cell.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });
}

function openWhy(key) {
  const item = getWhyContent(key);
  els.modalTitle.textContent = item.title;
  els.modalBody.textContent = item.text;
  els.modalMeta.innerHTML = `證據等級：${item.level}｜來源：${formatWhySourceHtml(item.source)}`;
  if (english) English.translate(els.modal);
  els.modal.classList.add('open');
}

function closeWhy() {
  els.modal.classList.remove('open');
}

function renderBars(weeks) {
  const maxKm = Math.max(...weeks.map((w) => w.total_km));
  els.weekBars.innerHTML = '';
  let raceWeek = null;
  for (const w of weeks) {
    const bar = document.createElement('div');
    bar.className = 'week-bar';
    if (w.week === 16) {
      bar.classList.add('race-week');
      raceWeek = w;
    } else if (w.recovery) bar.classList.add('recovery');
    else if (w.phase === '減量') bar.classList.add('taper');

    const heightPct = Math.max(12, (w.total_km / maxKm) * 100);
    bar.style.height = `${heightPct}%`;
    const weekLabel = w.week === 16 ? '比賽' : String(w.week);
    bar.title = w.week === 16 ? exportRaceWeekTotalText(w) : `第 ${w.week} 週：${w.total_km} 公里`;
    bar.innerHTML = `<span class="bar-label">${weekLabel}</span><span class="bar-km mono">${w.total_km}</span>`;
    els.weekBars.appendChild(bar);
  }
  const caption = document.getElementById('week-bars-caption');
  if (caption && raceWeek) {
    caption.textContent = `第 16 週長條僅顯示賽前跑量（不含比賽），高度 ${raceWeek.total_km} 公里；${exportRaceWeekTotalText(raceWeek)}。`;
  } else if (caption) caption.textContent = '';
}

function renderZones(zones) {
  const order = ['easy', 'marathon', 'threshold', 'sub_threshold', 'interval'];
  els.zones.innerHTML = order
    .map((key) => {
      const z = zones[key];
      return `<tr><td>${z.label}</td><td class="mono">${formatPaceRange(z.low, z.high)}</td><td>${z.feel}</td></tr>`;
    })
    .join('');
}

function renderReferences() {
  const list = document.getElementById('references-list');
  const intro = document.getElementById('references-intro');
  if (intro && window.REFERENCES_INTRO) intro.textContent = REFERENCES_INTRO;
  if (!list || !window.REFERENCE_PAPERS) return;
  list.innerHTML = REFERENCE_PAPERS.map(
    (p) =>
      `<li><span class="ref-cite">${p.cite}</span>：${p.use}。<a href="https://doi.org/${p.doi}" target="_blank" rel="noopener noreferrer">doi.org/${p.doi}</a></li>`
  ).join('');
}

function renderChannelLinks() {
  document.getElementById('subscribe-link').href = SUBSCRIBE_URL;
  if (!VIDEO_URL) return;
  const video = document.getElementById('video-link');
  video.href = VIDEO_URL;
  video.classList.remove('hidden');
}

function setExportEnabled(enabled) {
  if (els.btnExcel) els.btnExcel.disabled = !enabled;
}

const liftOn = document.querySelector('#lift-on');
const keyDay = document.querySelector('#key-day');
const longDay = document.querySelector('#long-day');

function liftOptions() {
  if (!liftOn.checked) return null;
  return {
    key: +keyDay.value, long: +longDay.value,
    beginner: document.querySelector('#experience').value === 'new',
    once: document.querySelector('#once').checked
  };
}

function renderStrength(model) {
  document.querySelector('#lift-body').hidden = !model.guide;
  if (!model.guide) return;
  const groups = [];
  for (const w of model.weeks) {
    const days = DAYS_ORDER.filter(d => w.extra?.[d]?.startsWith('重訓'))
      .map(d => '週' + d + ' ' + w.extra[d][3]).join('、');
    const text = [days, w.warning].filter(Boolean).join(' · ') || '比賽週不練腿';
    if (groups.at(-1)?.text === text) groups.at(-1).end = w.week;
    else groups.push({start:w.week, end:w.week, text, warn:w.warning});
  }
  const row = ([label, value]) => `<div><b>${label}</b><span>${value}</span></div>`;
  const [settings, menuA, menuB, ...rows] = model.guide;
  const stages = rows.filter(([label]) => label.includes('–') || label === '第 16 週');
  const note = label => rows.find(([name]) => name === label)[1];
  document.querySelector('#lift-result').innerHTML = `
    <div class="print-only">${settings[1]}</div>
    <p>重點課隔天練 A，長跑前兩天練較輕的 B。只練一次就留 A。換日時會對調跑課，比賽週維持原表。</p>
    <div class="lift-grid">${groups.map(({start,end,text,warn}) =>
      `<div class="${warn ? 'lift-warn' : ''}"><b>第 ${start}${end === start ? '' : '–'+end} 週</b><span>${text}</span></div>`).join('')}</div>
    <p>${note('間隔')}</p><p>新手前兩次，${note('新手前兩次')}</p>
    <div class="lift-menu">${[menuA, menuB].map(row).join('')}</div>
    <div class="lift-grid">${stages.map(row).join('')}</div>
    <p>${note('用力程度')} 只做當週排到的動作。</p>`;
}

function buildCurrentExportModel() {
  const parsed = parseInputs();
  if (!parsed.ok) return null;
  const v = validateRaceInput(state.distance, parsed.minutes, parsed.seconds);
  if (!v.ok) return null;
  return buildExportModel({
    distance: state.distance,
    tier: state.tier,
    method: state.method,
    minutes: parsed.minutes,
    seconds: parsed.seconds,
    plansData: window.PLANS_DATA,
    strength: liftOptions(),
  });
}

function renderSummaryStrip(rangeText, planStats) {
  if (!els.summaryStrip) return;
  els.summaryStrip.innerHTML = `
    <div class="summary-grid">
      <a class="summary-card" href="#" data-why="marathon_estimate">
        <span class="summary-label">全馬推估</span>
        <span class="summary-value mono">${rangeText}</span>
      </a>
      <div class="summary-card">
        <span class="summary-label">16 週總公里<span class="summary-sub">（不含比賽）</span></span>
        <span class="summary-value mono">${planStats.totalKmExRace}</span>
      </div>
      <div class="summary-card">
        <span class="summary-label">最長一次長跑</span>
        <span class="summary-value mono">${planStats.maxLongRunKm}<span class="summary-unit"> 公里</span></span>
      </div>
      <div class="summary-card">
        <span class="summary-label">最高一週跑量</span>
        <span class="summary-value mono">${planStats.peakWeekKm}<span class="summary-unit"> 公里</span></span>
      </div>
    </div>
  `;
  els.summaryStrip.querySelector('[data-why]')?.addEventListener('click', (e) => {
    e.preventDefault();
    openWhy('marathon_estimate');
  });
}

function updatePrintSummary(parsed) {
  const timeStr = `${parsed.minutes}:${String(parsed.seconds).padStart(2, '0')}`;
  els.printSummary.innerHTML = `
    <p><strong>本課表條件</strong></p>
    <ul>
      <li>距離：${DISTANCE_LABELS[state.distance]} ${timeStr}</li>
      <li>週跑量：${TIER_LABELS[state.tier]}</li>
      <li>練法：${METHOD_LABELS[state.method]}</li>
    </ul>
  `;
}

function renderOriginal() {
  const cell = (slot) =>
    `<td class="day-cell kind-${slot.kind}">${slot.lines
      .map((l, i) => `<div class="cell-line${i === 0 ? ' cell-title' : ''}">${escapeHtml(l)}</div>`)
      .join('')}</td>`;
  const row = (label, slot) =>
    `<tr><th class="col-week" scope="row">${label}</th>${ORIGINAL_WEEK.map((d) => cell(d[slot])).join('')}</tr>`;
  document.getElementById('original-table').innerHTML = `
    <table class="master-table original-table">
      <thead><tr><th class="col-week" scope="col">時段</th>${ORIGINAL_WEEK.map((d) => `<th scope="col">週${d.day}</th>`).join('')}</tr></thead>
      <tbody>${row('早上', 'am')}${row('晚上', 'pm')}</tbody>
    </table>`;
  document.getElementById('original-notes').innerHTML = ORIGINAL_NOTES.map((n) => `<li>${escapeHtml(n)}</li>`).join('');
  document.getElementById('original-source').innerHTML =
    `出處：${escapeHtml(ORIGINAL_SOURCE.cite)}。${formatWhySourceHtml(ORIGINAL_SOURCE.doi)}`;
}

function render() {
  renderPlan();
  const link = document.querySelector('#language');
  const target = new URL(location.href);
  target.searchParams.set('lang', english ? 'zh' : 'en');
  if (liftOn.checked) target.searchParams.set('strength', '1');
  else target.searchParams.delete('strength');
  link.href = target.href;
  if (english) English.translate(document);
}

function renderPlan() {
  const isOriginal = state.method === 'original';
  document.getElementById('original-view').classList.toggle('hidden', !isOriginal);
  document.getElementById('method-hint').classList.toggle('hidden', !isOriginal);
  els.printSummary.classList.toggle('hidden', isOriginal);
  if (isOriginal) {
    els.inputAlert.classList.add('hidden');
    els.results.classList.add('hidden');
    return;
  }

  const parsed = parseInputs();
  if (!parsed.ok) {
    els.inputAlert.textContent = parsed.message;
    els.inputAlert.classList.remove('hidden');
    els.results.classList.add('hidden');
    setExportEnabled(false);
    return;
  }

  const v = validateRaceInput(state.distance, parsed.minutes, parsed.seconds);
  if (!v.ok) {
    els.inputAlert.textContent = v.message;
    els.inputAlert.classList.remove('hidden');
    els.results.classList.add('hidden');
    setExportEnabled(false);
    return;
  }

  setExportEnabled(true);
  els.inputAlert.classList.add('hidden');
  els.results.classList.remove('hidden');
  updatePrintSummary(parsed);

  const computed = computeAll(state.distance, v.totalSec, state.tier);
  const range = computed.range;
  const rangeText = formatMarathonRange(range.low, range.high);
  const plans = window.PLANS_DATA;
  if (!plans || !plans.plans) {
    els.weeksContainer.innerHTML = '<p class="alert">課表資料未載入。</p>';
    return;
  }

  const weeks = plans.plans[planKey()];
  if (!weeks || weeks.length !== 16) {
    els.weeksContainer.innerHTML = '<p class="alert">課表資料異常，請聯繫維護者。</p>';
    return;
  }
  const model = buildExportModel({
    distance: state.distance,
    tier: state.tier,
    method: state.method,
    minutes: parsed.minutes,
    seconds: parsed.seconds,
    plansData: plans,
    strength: liftOptions(),
  });
  renderSummaryStrip(rangeText, model.planStats);
  renderZones(computed.zones);
  els.tierWarning.classList.toggle('hidden', state.tier !== 'low');
  if (els.marathonEstimate) els.marathonEstimate.textContent = rangeText;
  renderStrength(model);
  renderBars(model.weeks);
  renderMasterTable(model.weeks, computed.zones, state.method);
}

function init() {
  if (english) {
    document.documentElement.lang = 'en';
    const link = document.querySelector('#language');
    link.lang = 'zh-Hant';
    link.textContent = '繁體中文';
  }
  if (!window.PLANS_DATA) {
    document.body.insertAdjacentHTML('afterbegin', '<p class="alert">無法載入課表資料（plans.js）。</p>');
    if (english) English.translate(document);
    return;
  }

  for (const select of [keyDay, longDay]) {
    DAYS_ORDER.forEach((d,i) => select.add(new Option('週'+d, i)));
  }
  keyDay.value = '1';
  longDay.value = '6';
  liftOn.checked = new URLSearchParams(location.search).get('strength') === '1';
  function syncDays() {
    for (const [select, other] of [[keyDay,longDay],[longDay,keyDay]]) {
      for (const option of select.options) option.disabled = option.value === other.value;
    }
  }
  syncDays();
  document.querySelector('#strength').addEventListener('change', () => {
    syncDays();
    render();
  });
  renderReferences();
  renderOriginal();
  renderChannelLinks();
  bindDistance();
  bindSegmented(els.tier, 'tier');
  bindSegmented(els.method, 'method');

  [els.min, els.sec].forEach((el) => {
    el.addEventListener('input', () => {
      timeEditedByUser = true;
      render();
    });
    el.addEventListener('change', () => {
      timeEditedByUser = true;
      render();
    });
  });

  document.getElementById('btn-print').addEventListener('click', () => {
    window.print();
  });

  document.getElementById('btn-print-original').addEventListener('click', () => window.print());
  document.getElementById('btn-excel-original').addEventListener('click', () => {
    const sheets = buildOriginalSheets();
    if (english) downloadXlsxBytes(buildXlsxBytes(English.workbook(sheets), true), 'Norwegian-double-threshold.xlsx');
    else downloadXlsxBytes(buildXlsxBytes(sheets), ORIGINAL_FILENAME);
  });

  els.btnExcel.addEventListener('click', () => {
    const model = buildCurrentExportModel();
    if (!model) return;
    if (english) {
      const sheets = English.workbook(buildWorkbookSheets(model));
      const {distance, tier, method, timeStr} = model.summary;
      const name = ['Marathon', distance, timeStr.replace(':','m'), tier, method, model.guide ? 'strength' : 'running'];
      downloadXlsxBytes(buildXlsxBytes(sheets, true), name.join('-') + '.xlsx');
    } else downloadExcel(model);
  });

  document.getElementById('why-close').addEventListener('click', closeWhy);
  els.modal.addEventListener('click', (e) => {
    if (e.target === els.modal) closeWhy();
  });

  render();
}

init();