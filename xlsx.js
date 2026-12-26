/**
 * 最小 OOXML xlsx 產生器（無壓縮 ZIP，瀏覽器／Node 可用）
 */
function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeSheetName(name) {
  return `'${String(name).replace(/'/g, "''")}'`;
}

function colName(col) {
  let c = col + 1;
  let s = '';
  while (c > 0) {
    const r = (c - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    c = Math.floor((c - 1) / 26);
  }
  return s;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function strToUtf8(str) {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
  return Buffer.from(str, 'utf8');
}

function zipStore(files) {
  const parts = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const nameBytes = strToUtf8(f.name);
    const data = f.data instanceof Uint8Array ? f.data : strToUtf8(f.data);
    const crc = crc32(data);
    const local = new Uint8Array(30 + nameBytes.length + data.length);
    const view = new DataView(local.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(8, 0, true);
    view.setUint16(10, 0, true);
    view.setUint16(12, 0x0021, true);
    view.setUint32(14, crc, true);
    view.setUint32(18, data.length, true);
    view.setUint32(22, data.length, true);
    view.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    local.set(data, 30 + nameBytes.length);
    parts.push(local);
    const cent = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cent.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x0021, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    cent.set(nameBytes, 46);
    central.push(cent);
    offset += local.length;
  }
  let centSize = 0;
  for (const c of central) centSize += c.length;
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centSize, true);
  ev.setUint32(16, offset, true);
  const totalLen = offset + centSize + 22;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  for (const c of central) {
    out.set(c, pos);
    pos += c.length;
  }
  out.set(end, pos);
  return out;
}

/** style: header, rest, quality, long, race, text, number, footnote */
const STYLE_MAP = {
  default: 0,
  header: 1,
  rest: 2,
  quality: 3,
  long: 4,
  race: 5,
  text: 6,
  number: 7,
  footnote: 8,
};

function buildStylesXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Microsoft JhengHei"/></font>
    <font><b/><sz val="11"/><name val="Microsoft JhengHei"/></font>
  </fonts>
  <fills count="7">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE8E8E8"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFCFCFCF"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color auto="1"/></left>
      <right style="thin"><color auto="1"/></right>
      <top style="thin"><color auto="1"/></top>
      <bottom style="thin"><color auto="1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellStyleXfs>
  <cellXfs count="9">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>
    <xf numFmtId="49" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>
    <xf numFmtId="49" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>
    <xf numFmtId="49" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>
    <xf numFmtId="49" fontId="0" fillId="6" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>
    <xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>
    <xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
}

function cellXml(r, c, cell) {
  if (cell == null || cell.skip) return '';
  const ref = `${colName(c)}${r}`;
  const style = cell.style ? STYLE_MAP[cell.style] ?? 0 : cell.type === 'n' ? 7 : 6;
  const sAttr = ` s="${style}"`;
  if (cell.type === 'n' && typeof cell.v === 'number') {
    return `<c r="${ref}"${sAttr}><v>${cell.v}</v></c>`;
  }
  const text = escapeXml(cell.v ?? '');
  return `<c r="${ref}" t="inlineStr"${sAttr}><is><t xml:space="preserve">${text}</t></is></c>`;
}

function buildSheetViewsXml(freeze) {
  if (!freeze) return '';
  const ySplit = freeze.ySplit ?? 0;
  const xSplit = freeze.xSplit;
  const topLeft = freeze.topLeftCell || 'A2';
  const hasCol = xSplit != null && xSplit > 0;
  const hasRow = ySplit > 0;
  let pane = '';
  if (hasCol && hasRow) {
    pane = `<pane xSplit="${xSplit}" ySplit="${ySplit}" topLeftCell="${topLeft}" activePane="bottomRight" state="frozen"/>`;
    return `<sheetViews><sheetView workbookViewId="0">${pane}<selection pane="bottomRight" activeCell="${topLeft}" sqref="${topLeft}"/></sheetView></sheetViews>`;
  }
  if (hasRow) {
    pane = `<pane ySplit="${ySplit}" topLeftCell="${topLeft}" activePane="bottomLeft" state="frozen"/>`;
    return `<sheetViews><sheetView workbookViewId="0">${pane}<selection pane="bottomLeft" activeCell="${topLeft}" sqref="${topLeft}"/></sheetView></sheetViews>`;
  }
  return '';
}

function sheetDimensionRef(rows, colCount) {
  const lastRow = rows.length;
  const lastCol = colName(Math.max(colCount - 1, 0));
  return `A1:${lastCol}${lastRow}`;
}

function buildSheetXml(sheet) {
  const rows = sheet.rows || [];
  const colCount = sheet.cols?.length || 1;
  const rowXml = rows
    .map((row, i) => {
      const ri = i + 1;
      const ht = row.height ? ` ht="${row.height}" customHeight="1"` : '';
      const cells = (row.cells || []).map((cell, ci) => cellXml(ri, ci, cell)).join('');
      return `<row r="${ri}"${ht}>${cells}</row>`;
    })
    .join('');

  const parts = [];

  if (sheet.fitToPage) {
    parts.push('<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>');
  }

  parts.push(`<dimension ref="${sheetDimensionRef(rows, colCount)}"/>`);

  const views = buildSheetViewsXml(sheet.freeze);
  if (views) parts.push(views);

  parts.push('<sheetFormatPr defaultRowHeight="15"/>');

  if (sheet.cols?.length) {
    parts.push(
      `<cols>${sheet.cols
        .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
        .join('')}</cols>`
    );
  }

  parts.push(`<sheetData>${rowXml}</sheetData>`);

  if (sheet.autoFilter) {
    parts.push(`<autoFilter ref="${sheet.autoFilter}"/>`);
  }

  if (sheet.mergeCells?.length) {
    parts.push(
      `<mergeCells count="${sheet.mergeCells.length}">${sheet.mergeCells
        .map((m) => `<mergeCell ref="${m}"/>`)
        .join('')}</mergeCells>`
    );
  }

  if (sheet.page) {
    parts.push(
      '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>'
    );
    const orient = sheet.page.landscape ? 'landscape' : 'portrait';
    parts.push(
      `<pageSetup paperSize="9" orientation="${orient}" fitToWidth="1" fitToHeight="0"/>`
    );
  }

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
${parts.join('\n')}
</worksheet>`;
}

function buildWorkbookXml(sheets, definedNames) {
  let namesXml = '';
  if (definedNames?.length) {
    namesXml = `<definedNames>${definedNames
      .map((d) => {
        const hidden = d.hidden ? ' hidden="1"' : '';
        const local = d.localSheetId != null ? ` localSheetId="${d.localSheetId}"` : '';
        return `<definedName name="${escapeXml(d.name)}"${local}${hidden}>${escapeXml(d.ref)}</definedName>`;
      })
      .join('')}</definedNames>`;
  }
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<bookViews><workbookView/></bookViews>
<sheets>${sheets.map((s, i) => `<sheet name="${escapeXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>
${namesXml}
</workbook>`;
}

function buildXlsxBytes(sheets, englishMetadata = false) {
  const sheetXmls = sheets.map((s) => buildSheetXml(s));
  const definedNames = [];
  sheets.forEach((s, i) => {
    const sn = escapeSheetName(s.name);
    if (s.printTitles) {
      definedNames.push({
        name: '_xlnm.Print_Titles',
        localSheetId: i,
        hidden: false,
        ref: `${sn}!${s.printTitles}`,
      });
    }
    if (s.filterDatabase) {
      definedNames.push({
        name: '_xlnm._FilterDatabase',
        localSheetId: i,
        hidden: true,
        ref: `${sn}!${s.filterDatabase}`,
      });
    }
  });

  const files = [
    {
      name: '[Content_Types].xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
${sheetXmls.map((_, i) => `  <Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('\n')}
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`,
    },
    {
      name: '_rels/.rels',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`,
    },
    {
      name: 'docProps/core.xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:creator>${englishMetadata ? 'Data Dissect' : '數據解剖室'}</dc:creator>
  <dc:title>${englishMetadata ? 'Marathon planner' : '全馬16週課表'}</dc:title>
  <cp:lastModifiedBy>${englishMetadata ? 'Data Dissect' : '數據解剖室'}</cp:lastModifiedBy>
</cp:coreProperties>`,
    },
    {
      name: 'docProps/app.xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">
  <Application>Marathon Plan Tool</Application>
</Properties>`,
    },
    { name: 'xl/workbook.xml', data: buildWorkbookXml(sheets, definedNames) },
    {
      name: 'xl/_rels/workbook.xml.rels',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${sheetXmls.map((_, i) => `  <Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('\n')}
  <Relationship Id="rId${sheetXmls.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
    },
    { name: 'xl/styles.xml', data: buildStylesXml() },
  ];

  sheetXmls.forEach((xml, i) => {
    files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: xml });
  });

  return zipStore(
    files.map((f) => ({
      name: f.name,
      data: typeof f.data === 'string' ? strToUtf8(f.data) : f.data,
    }))
  );
}

/** @returns {string[]} direct child element names under worksheet (for tests) */
function worksheetChildOrderFromXml(xml) {
  const m = xml.match(/<worksheet[^>]*>([\s\S]*)<\/worksheet>/);
  if (!m) return [];
  const tags = [];
  for (const line of m[1].split('\n')) {
    const t = line.trim();
    if (!t.startsWith('<') || t.startsWith('</')) continue;
    const tag = t.match(/^<([a-zA-Z0-9:]+)/);
    if (tag) tags.push(tag[1]);
  }
  return tags;
}

/** @returns {Record<string,string>|null} pane attrs from first frozen sheetView */
function worksheetPaneAttrsFromXml(xml) {
  const pane = xml.match(/<pane([^/]*)\/>/);
  if (!pane) return null;
  const attrs = {};
  const re = /(\w+)="([^"]*)"/g;
  let m;
  while ((m = re.exec(pane[1]))) attrs[m[1]] = m[2];
  return attrs;
}

const xlsxApi = {
  buildXlsxBytes,
  STYLE_MAP,
  escapeXml,
  worksheetChildOrderFromXml,
  worksheetPaneAttrsFromXml,
  buildSheetXml,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = xlsxApi;
}
if (typeof globalThis !== 'undefined') {
  globalThis.buildXlsxBytes = buildXlsxBytes;
  globalThis.worksheetChildOrderFromXml = worksheetChildOrderFromXml;
}