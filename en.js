/** English presentation layer for index.html and Excel. Shared running and lifting data stay unchanged.
 * Open index.html?strength=1&lang=en. Run node acceptance-en.js docs to verify. */
const English = (() => {
  const phrases = {
    '依 5K 或 10K 成績與週跑量，產生全馬 16 週訓練課表、推估完賽時間與訓練配速。資料只在你的裝置上計算。': 'Build a 16-week marathon plan and estimate your finish time and training paces from a 5K or 10K result and weekly distance. All calculations stay on your device.',
    '全馬 16 週課表產生器': '16-week marathon planner',
    '數據解剖室': 'Data Dissect',
    '依 5K／10K 成績與週跑量產生課表。資料只在你的裝置上計算，不上傳。': 'Use a 5K or 10K result and your weekly distance. Your data stays on this device.',
    '路跑成績':'Race result', '距離':'Distance', '成績（分、秒）':'Finish time', '分':'min', '秒':'sec',
    '週跑量':'Weekly distance', '最近一個月':'Over the last month: ', '實際':'actual ',
    '40 公里以下':'Up to 40 km', '40–65 公里':'40–65 km', '65 公里以上':'65 km or more',
    '練法':'Training method', '一般常規':'Standard', '單次閾值（社群改編）':'Single threshold (community adaptation)',
    '挪威雙閾值（原版）':'Norwegian double threshold (original)',
    '原版是固定的一週，不會隨成績和週跑量改變。':'The original week is fixed. Your result and mileage do not change it.',
    '加入腿部重訓':'Add lower-body strength training',
    '頻道設計，沒有全馬試驗':'Designed by our channel. Untested in a marathon trial',
    '。適用沒受傷的成人跑者。':'. For uninjured adult runners. ',
    '沒受傷的成人跑者。':'For uninjured adult runners. ',
    '懷孕、有傷、正在痛或有慢性病，先問醫師或物理治療師。':'If you are pregnant, injured, in pain or have a chronic condition, consult a doctor or physical therapist first.',
    '重點課隔天練 A，長跑前兩天練較輕的 B。只練一次就留 A。換日時會對調跑課，比賽週維持原表。':'Do A the day after your key workout and the lighter B two days before your long run. If you only lift once, keep A. Changing days swaps runs, except in race week.',
    '重點課':'Key workout', '長跑':'Long run', '重訓經驗':'Lifting experience', '新手':'Beginner', '有經驗':'Experienced',
    '每週只能一次':'I can only lift once a week', '每週最多一次':'At most once a week',
    '重訓 A':'Strength A', '重訓 B（較輕）':'Strength B · lighter', '重訓 B':'Strength B',
    '深蹲或腿推、羅馬尼亞硬舉、站姿提踵':'Squat or leg press, Romanian deadlift, standing calf raise',
    '分腿蹲或弓步、腿推或較輕的羅馬尼亞硬舉、站姿提踵':'Split squat or lunge, leg press or lighter Romanian deadlift, standing calf raise',
    'A 做 2 組 × 8–10 下，留 4 下':'A: 2 sets × 8–10 reps. Leave 4 reps in reserve',
    '。有經驗者可加 B，影片未指定這階段 B 的組次。':'. Experienced lifters can add B. The video gives no sets or reps for B in this phase.',
    '3 組 × 8 下，留 3 下':'3 sets × 8 reps. Leave 3 reps in reserve.',
    'A 做 3 組 × 5–6 下，B 做 2–3 組 × 8 下，留 2–3 下':'A: 3 sets × 5–6 reps. B: 2–3 sets × 8 reps. Leave 2–3 reps in reserve.',
    '只做 A，3 組 × 5–6 下，留 2–3 下':'A only: 3 sets × 5–6 reps. Leave 2–3 reps in reserve.',
    '只做 A，組數減半，重量不增加，每組 5–6 下，留 2–3 下':'A only: halve the sets and do not increase the weight. Do 5–6 reps per set, leaving 2–3 in reserve.',
    '比賽週不練腿，跑課維持原表':'No leg training during race week. Keep the original runs.',
    '比賽週不練腿':'Race week · no leg training',
    '「留」指做完還能再做幾下。重量慢慢加，重點課腿沉就先拿掉 B 或把組數減半。':'Reps in reserve are the extra reps you could still do after a set. Increase weight gradually. If your legs feel heavy during key workouts, drop B or halve the sets.',
    '只做當週排到的動作。':'Only do the sessions scheduled for that week.',
    '重訓後至少隔 24 小時再跑高強度課。兩次重訓請自行核對時刻，留滿 48 小時。':'Allow at least 24 hours after lifting before hard running. Check your session times to allow a full 48 hours between lifts.',
    '新手前兩次，':'For your first two sessions as a beginner: ', '新手前兩次':'First two beginner sessions',
    '依大重量建議，練完隔天休息或走路，滿 48 小時再跑。':'Following the guidance for heavy lifting, rest or walk the next day and wait a full 48 hours before running again.',
    '若取消輕鬆跑，總里程會跟著扣除。':' Any omitted easy runs are deducted from your mileage.',
    '間隔不足，這週不排重訓':'Too little recovery time. No lifting this week.',
    '重點課隔天排不開，改排一次':'The day after your key workout is unavailable. One session rescheduled.',
    '間隔不足，只排一次':'Too little recovery time for two sessions. Only one scheduled.',
    '休息或走路':'Rest or walk', '滿 48h 再跑':'Wait 48h to run', '間隔':'Spacing', '用力程度':'Effort', '適用對象':'Who this is for', '依據':'Evidence', '排課條件':'Schedule settings',
    '列印／存 PDF':'Print / Save PDF', '下載 Excel':'Download Excel', '課表摘要':'Plan summary',
    '依據文獻設計，不代表整份課表經研究證實。推估時間不是保證。':'Research informs the design. The full plan has not been validated. Your estimated time is not guaranteed.',
    '看參考論文':' See references',
    '開始前，請確認最近一個月跑過接近第 1 週長跑的距離（13／16／20 公里）。達不到就先累積跑量。':'Before starting, check that you have run close to your first long run distance (13, 16 or 20 km) in the past month. Otherwise, build up your mileage first.',
    '出現疼痛或身體不適請先停練；有慢性病、久未運動或懷孕，請先諮詢醫療人員。':'Stop if you feel pain or feel unwell. If you have a chronic condition, have been inactive for a long time or are pregnant, consult a healthcare professional first.',
    '這個跑量跑全馬，後段通常會比較辛苦。時間允許的話，先把跑量練起來再報名。':'At this weekly distance, the later stages of a marathon are usually tougher. If time permits, build up your mileage before signing up.',
    '16 週課表總表':'16-week schedule', '公里數含熱身收操；配速單位：分:秒／公里。點任一堂課，看為什麼這樣排。':'Distances include warm-up and cool-down. Pace is in min:sec/km. Select a workout to see the reasoning.',
    '左右滑動看整週':'Swipe sideways to see the full week', '訓練配速（估計）':'Estimated training paces', '配速：分:秒／公里':'Pace in min:sec/km',
    '名稱':'Zone', '配速':'Pace', '體感':'How it feels', '16 週跑量長條圖':'Weekly distance over 16 weeks', '每週跑量長條圖':'Weekly distance chart',
    '一般週':'Regular', '恢復週':'Recovery', '減量':'Taper', '比賽週':'Race week', '打底':'Base', '強化':'Build', '全馬專項':'Specific',
    '挪威雙閾值：原版的一週':'Norwegian double threshold: the original week',
    '世界級 1500／5000 公尺選手的範例，不是全馬課表。':'This example is for world-class 1500/5000 m runners. It is not a marathon plan.',
    '這份課表怎麼來的？':'How was this plan built?', '我把背後的論文做成影片，一格一格講給你聽。':'The video walks you through the research behind the plan.',
    '看影片':'Watch video', '訂閱數據解剖室':'Subscribe to Data Dissect', '參考論文':'References', '關閉':'Close',
    '全馬推估':'Marathon estimate', '16 週總公里':'16-week total (km)', '（不含比賽）':' (excluding race)', '最長一次長跑':'Longest run', '最高一週跑量':'Peak week',
    '本課表條件':'Plan settings', '週次':'Week', '總公里':'Total', '（公里）':' (km)', '＋全馬':'+ race', '點一下看為什麼這樣排':'See why this workout is scheduled',
    '課表資料未載入。':'Plan data failed to load.', '課表資料異常，請聯繫維護者。':'Invalid plan data. Contact the maintainer.', '無法載入課表資料（plans.js）。':'Could not load plans.js.',
    '請填寫分與秒；留空時無法計算。':'Enter both minutes and seconds.', '分與秒請輸入非負整數。':'Enter nonnegative whole numbers for minutes and seconds.',
    '秒數請在 0–59 之間。':'Seconds must be between 0 and 59.',
    '5K 成績請落在 14:00–50:00，請再檢查輸入。':'Check your 5K time. Enter a result between 14:00 and 50:00.',
    '10K 成績請落在 29:00–105:00，請再檢查輸入。':'Check your 10K time. Enter a result between 29:00 and 105:00.',
    '輕鬆跑、長跑':'Easy / long run', '能完整聊天':'Full conversation', '馬拉松配速':'Marathon pace', '專注但穩定':'Focused and steady',
    '閾值':'Threshold', '只能說短句':'Short phrases only', '閾值以下':'Sub-threshold', '還能說短句，跑完覺得還能再做一組':'Short phrases possible, with another rep left at the end',
    '間歇':'Intervals', '很喘，但每組速度一致':'Breathing hard, even pace across reps',
    '節奏跑':'Tempo', '輕鬆跑':'Easy run', '閾值間歇':'Threshold reps', '馬拉松配速跑':'Marathon pace', '賽前喚醒':'Tune-up', '全馬比賽':'Marathon', '長閾值間歇':'Long threshold reps', '短閾值間歇':'Short threshold reps',
    '比賽':'Race', '休息':'Rest', '連續':'Continuous', '組間慢跑':'Jog', '前 ':'First ', '後 ':'Last ', '主課配速':'Work pace', '公里':'km', '公尺':'m', '分鐘':'min', '／公里':'/km',
    '時段':'Time', '早上':'AM', '晚上':'PM', '乳酸':'Lactate', '上坡':'Hills', '組間恢復':'Recovery', '慢跑回起點':'Jog back',
    '＋衝刺、技術練習':'+ sprints and drills', '＋重量訓練':'+ strength training', '前：輕鬆跑':'Before: easy', '後：輕鬆跑':'After: easy',
    '原版一週':'Original week', '說明與出處':'Notes and source', '說明':'Notes', '出處':'Source', '工具網址':'Planner URL',
    '項目':'Item', '內容':'Details', '星期':'Day', '課名':'Workout', '主課內容':'Main set', '訓練配速':'Training pace', '訓練課說明':'Workout notes',
    '總公里數含熱身與收操，熱身收操用輕鬆跑配速。':'Distance includes warm-up and cool-down at easy pace.',
    '16週課表':'16-week plan', '條件':'Settings', '每日明細':'Daily details', '配速與說明':'Paces and notes', '提醒':'Reminder', '全馬推估範圍':'Estimated marathon time',
    '16 週總公里（不含比賽）':'16-week total (km, excluding race)',
    '證據等級':'Evidence level', '來源':'Source', '比例＝設計選擇':'Proportion chosen by the channel', '設計選擇':'Design choice',
    'C＋設計選擇':'C + design choice', 'A（外推到業餘）':'A (extrapolated to recreational runners)',
    '長跑加長':'Long run progression', '最長長跑':'Longest run', '賽前減量':'Pre-race taper', '16 週、恢復週、每週幾堂':'Plan length, recovery weeks and session frequency',
    '週一':'Mon','週二':'Tue','週三':'Wed','週四':'Thu','週五':'Fri','週六':'Sat','週日':'Sun',
    '賽前 ':'Pre-race: ', '比賽週（另加全馬 42.195 公里）':'Race week (plus the 42.195 km marathon)',
    '。':'. ', '，':', ', '、':', ', '：':': ', '｜':' | ', '・':' · ', '；':'. ',
    '論文支持的是個別原則，不代表整份課表經研究證實。':'These papers support individual principles. The complete plan has not been validated.',
    'Casado 等 2023，International Journal of Environmental Research and Public Health，表 2（改編自 Bakken），CC BY 4.0 授權，本頁譯成中文並重新排版':'Casado et al. 2023, International Journal of Environmental Research and Public Health, Table 2 (adapted from Bakken). CC BY 4.0. Translated and reformatted.',
    '這是世界級 1500／5000 公尺選手的一週範例，不是全馬課表，也不是建議你照著練。':'This sample week for world-class 1500/5000 m runners is neither a marathon plan nor a recommendation to follow it.',
    '照論文原表呈現，沒有依你的成績或週跑量調整。':'Shown as published, without adjustments for your race result or weekly distance.',
    '表上寫明的距離加起來是 ':'The distances listed add up to ',
    ' 公里，另加週二早上的 30 分鐘閾值（論文只寫時間）和組間恢復。論文寫這套練法每週最多到 150–180 公里。':' km, plus Tuesday morning’s 30 minutes at threshold (duration only in the paper) and recoveries. The paper reports up to 150–180 km per week.',
    '原版用測血乳酸來控制強度，論文沒有給配速，所以這裡不換算。':'The original uses blood lactate measurements to control intensity. The paper gives no paces, so none are calculated here.',
    '論文沒有提供 16 週全馬版本或賽前減量，並寫明用在全馬「仍不確定」。':'The paper gives no 16-week marathon version or taper and states that applicability to the marathon remains uncertain.',
    "只用短距離成績常會太樂觀。這裡把週跑量一起算進去，但個人差異仍很大。": "Shorter race results alone often give overly optimistic estimates. This estimate includes weekly distance, but individual results still vary widely.",
    "以輕鬆跑為主是各種課表的共同點。精確比例沒有定論。": "Easy running makes up most of many training plans. The ideal proportion remains unclear.",
    "每次不超過近四週最長一次的 110%。有研究發現單次超過 10–30% 時，過度使用傷害風險較高；這是關聯，10% 以內也不代表一定安全。": "Each run is capped at 110% of the longest run in the past four weeks. One study linked increases of 10–30% to a higher risk of overuse injury. This is an association. Staying within 10% does not guarantee safety.",
    "公開課表平均最長約 31–35 公里。跑量較少的等級只排到 26 公里，因為硬排 30 公里會占掉太多週跑量。": "Public plans average about 31–35 km for their longest run. The lower-mileage plan stops at 26 km because a 30 km run would take up too much of the weekly distance.",
    "統合分析支持總量減少約 41–60%、保留強度。研究對象是訓練有素的選手。": "A meta-analysis supports reducing volume by about 41–60% while maintaining intensity. The participants were well-trained athletes.",
    "節奏、間歇、馬拉松配速輪流。各種強度分配誰比較好，目前沒有定論。": "Tempo runs, intervals and marathon-pace runs alternate. It remains unclear which intensity distribution is best.",
    "這不是挪威原版。原版是菁英 1500／5000 公尺選手的雙閾值，早晚各一次，每週最多到 150–180 公里。這裡是跑步社群的改法，一天只練一次；組數和公里數是我們設計的，沒有業餘全馬跑者的直接試驗。": "The original Norwegian double threshold method involved morning and evening sessions for elite 1500/5000 m runners, with up to 150–180 km per week. This running-community adaptation uses one session per day. Our channel chose the reps and distances. No trial has tested this plan directly in recreational marathoners.",
    "沒有找到直接比較的試驗。": "We found no trials comparing these choices directly.",
    "Sports Medicine 2025，Muniz-Pumares 等，119,452 名 Strava 跑者": "Sports Medicine 2025, Muniz-Pumares et al., 119,452 Strava runners",
    "Sports Medicine – Open 2024，Knopp 等，92 份公開全馬課表": "Sports Medicine – Open 2024, Knopp et al., 92 public marathon plans",
    "BMC Sports Science, Medicine and Rehabilitation 2016，Vickers & Vertosick，2,303 名業餘跑者": "BMC Sports Science, Medicine and Rehabilitation 2016, Vickers & Vertosick, 2,303 recreational runners",
    "Sports Medicine 2024，Silva Oliveira 等，17 篇研究 437 人": "Sports Medicine 2024, Silva Oliveira et al., 17 studies and 437 participants",
    "British Journal of Sports Medicine 2025，Schuster Brandt Frandsen 等，5,205 名跑者": "British Journal of Sports Medicine 2025, Schuster Brandt Frandsen et al., 5,205 runners",
    "PLOS ONE 2023，Wang 等，14 篇研究": "PLOS ONE 2023, Wang et al., 14 studies",
    "International Journal of Environmental Research and Public Health 2023，Casado 等，世界級 1500／5000 公尺選手": "International Journal of Environmental Research and Public Health 2023, Casado et al., world-class 1500/5000 m athletes",
    "Frontiers in Physiology 2024，Kjøsen Talsnes 等，14 名耐力選手": "Frontiers in Physiology 2024, Kjøsen Talsnes et al., 14 endurance athletes",
    "一般跑者的週跑量": "Weekly distance for recreational runners",
    "跑量與長跑距離": "Training volume and long runs",
    "全馬推估公式（CC BY 4.0 授權，本工具省略賽道難度調整）": "Marathon prediction formula (CC BY 4.0, course difficulty adjustment omitted)",
    "強度分配": "Intensity distribution",
    "單次長跑增幅": "Single-run distance increases",
    "挪威雙閾值（原版一週譯自表 2，CC BY 4.0 授權）": "Norwegian double threshold (original week translated from Table 2, CC BY 4.0)",
    "閾值課拆成兩次的當天反應": "Same-day response to splitting threshold work into two sessions",
  };
  // Match full sentences before vocabulary shared by dynamic rows and workbook cells.
  const keys = Object.keys(phrases).sort((a,b) => b.length - a.length);
  const pattern = new RegExp(keys.map(key => key.replace(/[.*+?^$\{\}()|[\]\\]/g, '\\$&')).join('|'), 'gu');
  function text(value) {
    if (typeof value !== 'string') return value;
    return value
      .replace(/第 16 週長條僅顯示賽前跑量（不含比賽），高度 ([\d.]+) 公里；賽前 [\d.]+ 公里＋全馬 42.195。/g, 'The week 16 bar shows only the $1 km before the race. It excludes the 42.195 km marathon.')
      .replace(/賽前 ([\d.]+) 公里＋全馬 42.195/g, '$1 km before the race + 42.195 km marathon')
      .replace(/第 (\d+)(–\d+)? 週(?!長)/g, (_, n, end) => end ? 'Weeks '+n+end : 'Week '+n)
      .replace(/休 (\d+) 分/g, 'Jog $1 min')
      .replace(/最後 (\d+) 公里用馬拉松配速/g, 'Last $1 km at marathon pace')
      .replace(/共 ([\d.]+) 公里：([\d.]+) 公里輕鬆跑 (.*?)；([\d.]+) 公里馬拉松配速 /g, '$1 km total: $2 km easy at $3, $4 km at marathon pace ')
      .replace(pattern, key => phrases[key]);
  }

  function translate(root) {
    const mileage = root.querySelector('#mileage-label');
    if (mileage && mileage.textContent.includes('週跑量')) {
      mileage.innerHTML = 'Your <strong>actual</strong> weekly distance over the past month';
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement.matches('script,style')) continue;
      const translated = text(node.data);
      if (translated !== node.data) node.data = translated;
    }
    for (const el of root.querySelectorAll('[aria-label],[title],meta[name=description]')) {
      for (const attr of ['aria-label','title','content']) {
        if (el.hasAttribute(attr)) el.setAttribute(attr,text(el.getAttribute(attr)));
      }
    }
  }

  function workbook(sheets) {
    for (const sheet of sheets) {
      sheet.name = text(sheet.name);
      sheet.cols = sheet.cols.map(width => Math.max(15, width * 1.4));
      for (const row of sheet.rows) {
        for (const [i, cell] of row.cells.entries()) {
          cell.v = text(cell.v);
          if (typeof cell.v !== 'string') continue;
          const lines = cell.v.split('\n').reduce((n,line) => n + Math.max(1, Math.ceil(line.length / (sheet.cols[i]*0.78))), 0);
          row.height = Math.max(row.height, lines * 16 + 8);
        }
      }
    }
    return sheets;
  }
  return {text, translate, workbook};
})();
if (typeof module !== 'undefined') module.exports = English;
