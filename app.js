/* global PLANS_DATA, formatMarathonRange, formatPaceRange, validateRaceInput, parseTimeFields, computeAll, getWhyKey, getWhyContent, formatWhySourceHtml */

const DAYS_ORDER = ['一', '二', '三', '四', '五', '六', '日'];

const TIER_LABELS = { low: '40 公里以下', mid: '40–65 公里', high: '65 公里以上' };
const METHOD_LABELS = { standard: '一般常規', threshold: '挪威式（單次閾值）' };
const DISTANCE_LABELS = { '5k': '5K', '10k': '10K' };

const WARMUP_NOTE = '總公里數含熱身與收操，熱身收操用輕鬆跑配速。';

const DEFAULT_TIME = {
  '5k': { minutes: 25, seconds: 0 },
  '10k': { minutes: 52, seconds: 0 },
};

const state = {
  distance: '5k',
  tier: 'mid',
  method: 'standard',
};

let expandAllWeeks = false;
let weekOpenSnapshot = null;
let printLayoutActive = false;
let timeEditedByUser = false;

const els = {
  distance: document.getElementById('distance'),
  min: document.getElementById('minutes'),
  sec: document.getElementById('seconds'),
  tier: document.getElementById('tier'),
  method: document.getElementById('method'),
  inputAlert: document.getElementById('input-alert'),
  results: document.getElementById('results'),
  marathonEstimate: document.getElementById('marathon-estimate'),
  zones: document.getElementById('zones'),
  weekBars: document.getElementById('week-bars'),
  weeksContainer: document.getElementById('weeks-container'),
  tierWarning: document.getElementById('tier-warning'),
  printSummary: document.getElementById('print-summary'),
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

function roundKm(km) {
  return Math.round(km * 10) / 10;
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

function zonePaceText(zones, zoneKey) {
  const z = zones[zoneKey];
  return formatPaceRange(z.low, z.high);
}

function dayPaceHtml(day, zones) {
  const parts = [];
  if (day.type === 'quality' && day.zone && zones[day.zone]) {
    parts.push(`<div>主課配速 ${zonePaceText(zones, day.zone)}／公里</div>`);
    parts.push(`<div class="pace-note">${WARMUP_NOTE}</div>`);
  } else if (day.zone === 'easy' && day.mp_km) {
    const easy = zonePaceText(zones, 'easy');
    const mp = zonePaceText(zones, 'marathon');
    const easyKm = roundKm(day.km - day.mp_km);
    parts.push(
      `<div>共 ${day.km} 公里：${easyKm} 公里輕鬆跑 ${easy}；${day.mp_km} 公里馬拉松配速 ${mp}</div>`
    );
  } else if (day.zone && zones[day.zone]) {
    parts.push(`<div>配速 ${zonePaceText(zones, day.zone)}／公里</div>`);
  }
  return parts.join('');
}

function whyButton(key) {
  if (!key) return '';
  return `<button type="button" class="btn-link why-btn" data-why="${key}">為什麼這樣排？</button>`;
}

function weekBlocks() {
  return els.weeksContainer ? [...els.weeksContainer.querySelectorAll('details.week-block')] : [];
}

function beginPrintLayout() {
  if (printLayoutActive) return;
  printLayoutActive = true;
  const blocks = weekBlocks();
  weekOpenSnapshot = blocks.map((d) => d.open);
  blocks.forEach((d) => {
    d.open = true;
  });
  document.body.classList.add('printing');
}

function endPrintLayout() {
  if (!printLayoutActive) return;
  const blocks = weekBlocks();
  if (weekOpenSnapshot) {
    blocks.forEach((d, i) => {
      if (weekOpenSnapshot[i] !== undefined) d.open = weekOpenSnapshot[i];
    });
  }
  weekOpenSnapshot = null;
  printLayoutActive = false;
  document.body.classList.remove('printing');
}

function raceWeekSummaryText(week) {
  return `比賽週：賽前 ${week.total_km} 公里＋全馬 42.195 公里`;
}

function buildDayMap(week) {
  const map = {};
  for (const d of week.days) map[d.day] = d;
  return map;
}

function renderWeekSchedule(weeks, zones, method) {
  const maxLong = maxLongKm(weeks);
  els.weeksContainer.innerHTML = '';
  for (const week of weeks) {
    const details = document.createElement('details');
    details.className = 'week-block';
    details.dataset.week = String(week.week);
    if (week.week === 1 || expandAllWeeks) details.open = true;

    const badges = [];
    if (week.phase !== '比賽週') badges.push(`<span class="badge">${week.phase}</span>`);
    else badges.push('<span class="badge race-week-badge">比賽週</span>');
    if (week.recovery) {
      badges.push(
        `<span class="badge recovery">恢復週 <button type="button" class="btn-link why-btn why-badge" data-why="plan_structure" aria-label="恢復週說明">？</button></span>`
      );
    }

    const summary = document.createElement('summary');
    summary.className = 'week-head';
    const kmLine =
      week.week === 16
        ? `<span class="mono race-week-summary">${raceWeekSummaryText(week)}</span>`
        : `<span class="mono">${week.total_km} 公里</span>`;
    summary.innerHTML = `
      <strong>第 ${week.week} 週</strong>
      ${kmLine}
      ${badges.join('')}
    `;
    details.appendChild(summary);

    const body = document.createElement('div');
    body.className = 'week-body';

    const dayMap = buildDayMap(week);
    const cards = document.createElement('div');
    cards.className = 'day-cards';
    const table = document.createElement('table');
    table.className = 'day-table';
    table.innerHTML =
      '<thead><tr><th>日</th><th>課表</th><th>配速</th><th></th></tr></thead><tbody></tbody>';
    const tbody = table.querySelector('tbody');

    for (const dayName of DAYS_ORDER) {
      const day = dayMap[dayName];
      const whyKey = day ? getWhyKey(day, week, method, maxLong) : null;
      const why = whyButton(whyKey);

      if (!day) {
        const card = document.createElement('div');
        card.className = 'day-card rest';
        card.innerHTML = `<h4>週${dayName}</h4><p>休息</p>`;
        cards.appendChild(card);
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>週${dayName}</td><td colspan="2">休息</td><td></td>`;
        tbody.appendChild(tr);
        continue;
      }

      const mainLine = day.main ? `<div>${day.main}</div>` : '';
      const paceHtml = dayPaceHtml(day, zones);
      const card = document.createElement('div');
      card.className = 'day-card';
      card.innerHTML = `
        <h4>週${dayName} · ${day.name} · ${day.km} 公里</h4>
        <div class="day-meta">${mainLine}${paceHtml}</div>
        ${why}
      `;
      cards.appendChild(card);

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>週${dayName}</td>
        <td class="col-workout"><strong>${day.name}</strong> · ${day.km} 公里${mainLine ? `<br>${day.main}` : ''}</td>
        <td class="col-pace">${paceHtml || '—'}</td>
        <td class="col-why">${why}</td>
      `;
      tbody.appendChild(tr);
    }

    body.appendChild(cards);
    body.appendChild(table);
    details.appendChild(body);
    els.weeksContainer.appendChild(details);
  }

  els.weeksContainer.querySelectorAll('.why-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openWhy(btn.dataset.why);
    });
  });
}

function openWhy(key) {
  const item = getWhyContent(key);
  els.modalTitle.textContent = item.title;
  els.modalBody.textContent = item.text;
  els.modalMeta.innerHTML = `證據等級：${item.level}｜來源：${formatWhySourceHtml(item.source)}`;
  els.modal.classList.add('open');
}

function closeWhy() {
  els.modal.classList.remove('open');
}

function renderBars(weeks) {
  const maxKm = Math.max(...weeks.map((w) => (w.week === 16 ? w.total_km : w.total_km)));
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
    if (w.week === 16) {
      bar.title = raceWeekSummaryText(w);
      bar.innerHTML = `
        <span class="bar-label">${weekLabel}</span>
        <span class="bar-km mono">${w.total_km}</span>
      `;
    } else {
      bar.title = `第 ${w.week} 週：${w.total_km} 公里`;
      bar.innerHTML = `
        <span class="bar-label">${weekLabel}</span>
        <span class="bar-km mono">${w.total_km}</span>
      `;
    }
    els.weekBars.appendChild(bar);
  }
  const caption = document.getElementById('week-bars-caption');
  if (caption && raceWeek) {
    caption.textContent = `第 16 週長條僅顯示賽前跑量（不含比賽），高度 ${raceWeek.total_km} 公里；${raceWeekSummaryText(raceWeek)}。`;
  } else if (caption) caption.textContent = '';
}

function renderZones(zones) {
  const order = ['easy', 'marathon', 'threshold', 'sub_threshold', 'interval'];
  els.zones.innerHTML = order
    .map((key) => {
      const z = zones[key];
      return `<li><strong>${z.label}</strong> <span class="mono">${formatPaceRange(z.low, z.high)}</span>／公里<span class="hint"> — ${z.feel}</span></li>`;
    })
    .join('');
}

function updatePrintSummary(parsed, v) {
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

function render() {
  const parsed = parseInputs();
  if (!parsed.ok) {
    els.inputAlert.textContent = parsed.message;
    els.inputAlert.classList.remove('hidden');
    els.results.classList.add('hidden');
    return;
  }

  const v = validateRaceInput(state.distance, parsed.minutes, parsed.seconds);
  if (!v.ok) {
    els.inputAlert.textContent = v.message;
    els.inputAlert.classList.remove('hidden');
    els.results.classList.add('hidden');
    return;
  }

  els.inputAlert.classList.add('hidden');
  els.results.classList.remove('hidden');
  updatePrintSummary(parsed, v);

  const computed = computeAll(state.distance, v.totalSec, state.tier);
  const range = computed.range;
  const rangeText = formatMarathonRange(range.low, range.high);
  let note = '資料中，條件相近的跑者約有一半落在這段；約四分之一更慢。';
  if (range.sampleNote) note += '（樣本較少）';
  els.marathonEstimate.innerHTML = `
    <div class="stat-card">
      <h3>全馬推估範圍（週跑量 ${computed.km} 公里代表值）</h3>
      <p class="value mono">${rangeText}</p>
      <p class="hint">${note}</p>
      ${whyButton('marathon_estimate')}
    </div>
  `;
  els.marathonEstimate.querySelector('.why-btn')?.addEventListener('click', () => openWhy('marathon_estimate'));

  renderZones(computed.zones);
  els.tierWarning.classList.toggle('hidden', state.tier !== 'low');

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
  renderBars(weeks);
  renderWeekSchedule(weeks, computed.zones, state.method);
}

function init() {
  if (!window.PLANS_DATA) {
    document.body.insertAdjacentHTML(
      'afterbegin',
      '<p class="alert">無法載入課表資料（plans.js）。</p>'
    );
    return;
  }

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

  document.getElementById('btn-expand-all').addEventListener('click', () => {
    expandAllWeeks = true;
    els.weeksContainer.querySelectorAll('details.week-block').forEach((d) => {
      d.open = true;
    });
  });

  document.getElementById('btn-print').addEventListener('click', () => {
    window.print();
  });

  window.addEventListener('beforeprint', beginPrintLayout);
  window.addEventListener('afterprint', endPrintLayout);
  window.matchMedia('print').addEventListener('change', (e) => {
    if (e.matches) beginPrintLayout();
    else endPrintLayout();
  });
  const syncPrintMedia = () => {
    if (window.matchMedia('print').matches) {
      if (!printLayoutActive) beginPrintLayout();
    } else if (printLayoutActive) {
      endPrintLayout();
    }
    requestAnimationFrame(syncPrintMedia);
  };
  requestAnimationFrame(syncPrintMedia);

  document.getElementById('why-close').addEventListener('click', closeWhy);
  els.modal.addEventListener('click', (e) => {
    if (e.target === els.modal) closeWhy();
  });

  render();
}

init();