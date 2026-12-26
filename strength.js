/** 輸入原課表與偏好，回傳調整後的週表及提示。node --test strength.test.js */
function strengthPlan(source, { key, long, beginner, once }) {
  const names = [...'一二三四五六日'];
  const weeks = structuredClone(source);
  // 交換原週二、週日的課，不覆蓋其他跑課。比賽週維持原表。
  for (const w of weeks.slice(0, 15)) {
    const order = [...names];
    for (const [from, to] of [['二', key], ['日', long]]) {
      const i = order.indexOf(from);
      [order[i], order[to]] = [order[to], order[i]];
    }
    for (const d of w.days) d.day = names[order.indexOf(d.day)];
    w.days.sort((a,b) => names.indexOf(a.day) - names.indexOf(b.day));
  }
  const at = i => weeks[Math.floor(i / 7)];
  const run = i => at(i)?.days.find(d => d.day === names[i % 7]);
  const hard = i => ['quality','long','race'].includes(run(i)?.type);
  function mark(i, text) {
    const w = at(i);
    w.extra ??= {};
    const day = names[i % 7];
    w.extra[day] = [text, w.extra[day]].filter(Boolean).join('\n');
  }
  let last = -Infinity;
  let completed = 0;
  for (const w of weeks.slice(0, 15)) {
    const start = (w.week - 1) * 7;
    const a = start + (key + 1) % 7;
    const b = start + (long + 5) % 7;
    const early = beginner && completed < 2;
    const wantB = !early && !once && w.week <= 9 && (!beginner || w.week >= 4);
    // 只知道日期，避開重點課、長跑及其前一天。兩次重訓不連日。
    const fits = i => i - last >= 2 && !hard(i) && !hard(i + 1);
    let first = a;
    if (!fits(a)) {
      first = names.map((_, n) => start + (key + 1 + n) % 7).find(fits);
      w.warning = first == null ? '間隔不足，這週不排重訓' : '重點課隔天排不開，改排一次';
    }
    if (first == null) continue;
    const both = wantB && first === a && fits(b) && Math.abs(a - b) >= 2;
    if (wantB && !both && !w.warning) w.warning = '間隔不足，只排一次';
    mark(first, '重訓 A');
    if (both) mark(b, '重訓 B');
    last = both ? Math.max(a,b) : first;
    completed += both ? 2 : 1;
    if (early) {
      const next = at(first + 1);
      const easy = run(first + 1);
      if (easy) {
        next.days.splice(next.days.indexOf(easy), 1);
        next.total_km = Math.round((next.total_km - easy.km) * 10) / 10;
      }
      mark(first + 1, '休息或走路');
      if (run(first + 2)) mark(first + 2, '滿 48h 再跑');
    }
  }
  return weeks;
}

function strengthGuide(weeks, {key, long, beginner, once}) {
  const day = i => '週' + '一二三四五六日'[i];
  const guide = [
    ['排課條件', day(key) + '重點課、' + day(long) + '長跑｜' + (beginner ? '新手' : '有經驗') + (once ? '・每週最多一次' : '')],
    ['重訓 A', '深蹲或腿推、羅馬尼亞硬舉、站姿提踵'],
    ['重訓 B（較輕）', '分腿蹲或弓步、腿推或較輕的羅馬尼亞硬舉、站姿提踵'],
    ['第 1–3 週', 'A 做 2 組 × 8–10 下，留 4 下' + (!beginner && !once ? '。有經驗者可加 B，影片未指定這階段 B 的組次。' : '')],
    ['第 4–6 週', '3 組 × 8 下，留 3 下'],
    ['第 7–9 週', 'A 做 3 組 × 5–6 下，B 做 2–3 組 × 8 下，留 2–3 下'],
    ['第 10–13 週', '只做 A，3 組 × 5–6 下，留 2–3 下'],
    ['第 14–15 週', '只做 A，組數減半，重量不增加，每組 5–6 下，留 2–3 下'],
    ['第 16 週', '比賽週不練腿，跑課維持原表'],
    ['用力程度', '「留」指做完還能再做幾下。重量慢慢加，重點課腿沉就先拿掉 B 或把組數減半。'],
    ['間隔', '重訓後至少隔 24 小時再跑高強度課。兩次重訓請自行核對時刻，留滿 48 小時。'],
    ['新手前兩次', '依大重量建議，練完隔天休息或走路，滿 48 小時再跑。' + (beginner ? '若取消輕鬆跑，總里程會跟著扣除。' : '')],
    ['適用對象', '沒受傷的成人跑者。懷孕、有傷、正在痛或有慢性病，先問醫師或物理治療師。'],
    ['依據', '頻道設計，沒有全馬試驗']
  ];
  for (const w of weeks) {
    if (w.warning) guide.push(['第 ' + w.week + ' 週', w.warning]);
  }
  return guide;
}
if (typeof module !== 'undefined') module.exports = { strengthPlan, strengthGuide };
