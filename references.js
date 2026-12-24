/** 課表參考論文（網頁頁尾與 Excel 第 3 張表共用） */
const REFERENCE_PAPERS = [
  {
    cite: 'Sports Medicine 2025，Muniz-Pumares 等，119,452 名 Strava 跑者',
    use: '一般跑者的週跑量',
    doi: '10.1007/s40279-024-02137-7',
  },
  {
    cite: 'Sports Medicine – Open 2024，Knopp 等，92 份公開全馬課表',
    use: '跑量與長跑距離',
    doi: '10.1186/s40798-024-00717-5',
  },
  {
    cite: 'BMC Sports Science, Medicine and Rehabilitation 2016，Vickers & Vertosick，2,303 名業餘跑者',
    use: '全馬推估公式（CC BY 4.0 授權，本工具省略賽道難度調整）',
    doi: '10.1186/s13102-016-0052-y',
  },
  {
    cite: 'Sports Medicine 2024，Silva Oliveira 等，17 篇研究 437 人',
    use: '強度分配',
    doi: '10.1007/s40279-024-02034-z',
  },
  {
    cite: 'British Journal of Sports Medicine 2025，Schuster Brandt Frandsen 等，5,205 名跑者',
    use: '單次長跑增幅',
    doi: '10.1136/bjsports-2024-109380',
  },
  {
    cite: 'PLOS ONE 2023，Wang 等，14 篇研究',
    use: '賽前減量',
    doi: '10.1371/journal.pone.0282838',
  },
  {
    cite: 'International Journal of Environmental Research and Public Health 2023，Casado 等，世界級 1500／5000 公尺選手',
    use: '挪威雙閾值（原版一週譯自表 2，CC BY 4.0 授權）',
    doi: '10.3390/ijerph20053782',
  },
  {
    cite: 'Frontiers in Physiology 2024，Kjøsen Talsnes 等，14 名耐力選手',
    use: '閾值課拆成兩次的當天反應',
    doi: '10.3389/fphys.2024.1428536',
  },
];

const REFERENCES_INTRO =
  '論文支持的是個別原則，不代表整份課表經研究證實。';

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { REFERENCE_PAPERS, REFERENCES_INTRO };
}
if (typeof globalThis !== 'undefined') {
  globalThis.REFERENCE_PAPERS = REFERENCE_PAPERS;
  globalThis.REFERENCES_INTRO = REFERENCES_INTRO;
}