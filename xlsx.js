'use strict';
/* Generador mínimo de archivos .xlsx (OOXML) sin dependencias externas.
   Soporta: celdas texto/número/fecha, estilos fijos, combinación de celdas,
   alto de filas, ancho de columnas, autofiltro, panel congelado e imágenes (PNG/JPEG). */
(() => {
  const enc = new TextEncoder();
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };

  function zip(files) { // files: [{name, data:Uint8Array}] -> Uint8Array (STORE)
    const parts = [], central = []; let off = 0;
    const d = new Date(); const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const f of files) {
      const name = enc.encode(f.name), data = f.data, crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, time, true); h.setUint16(12, date, true); h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, time, true); c.setUint16(14, date, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    }
    const cdSize = central.reduce((a, p) => a + p.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, cdSize, true); e.setUint32(16, off, true);
    const all = [...parts, ...central, new Uint8Array(e.buffer)];
    const out = new Uint8Array(all.reduce((a, p) => a + p.length, 0)); let p = 0;
    for (const a of all) { out.set(a, p); p += a.length; }
    return out;
  }

  const x = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const colName = n => { let s = ''; n++; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  const ref = (c, r) => colName(c) + (r + 1);

  // Estilos (índices usados por la app)
  const S = { def: 0, head: 1, body: 2, date: 3, title: 4, sub: 5, label: 6, open: 7, proc: 8, closed: 9, center: 10, pct: 11, big: 12, bodyB: 13, note: 14, tBody: 15, tBodyC: 16, tDate: 17, tHead: 18, tTitle: 19, tSub: 20, tLabel: 21, tBox: 22 };
  const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>
<fonts count="10">
<font><sz val="11"/><color rgb="FF1A1A1A"/><name val="Calibri"/><family val="2"/></font>
<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>
<font><b/><sz val="18"/><color rgb="FF0F4A33"/><name val="Calibri"/><family val="2"/></font>
<font><b/><sz val="13"/><color rgb="FF1F7A4F"/><name val="Calibri"/><family val="2"/></font>
<font><b/><sz val="11"/><color rgb="FF1A1A1A"/><name val="Calibri"/><family val="2"/></font>
<font><b/><sz val="20"/><color rgb="FF0F4A33"/><name val="Calibri"/><family val="2"/></font>
<font><i/><sz val="9"/><color rgb="FF6B7B70"/><name val="Calibri"/><family val="2"/></font>
<font><sz val="11"/><color rgb="FF000000"/><name val="Aptos"/><family val="2"/></font>
<font><b/><sz val="11"/><color rgb="FF000000"/><name val="Aptos"/><family val="2"/></font>
<font><b/><sz val="18"/><color rgb="FF000000"/><name val="Calibri"/><family val="2"/></font>
</fonts>
<fills count="8">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF0F4A33"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFE4EFE0"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFF9D6D2"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFFFEDB8"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFD3EFDC"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFF6C32B"/><bgColor indexed="64"/></patternFill></fill>
</fills>
<borders count="3">
<border><left/><right/><top/><bottom/><diagonal/></border>
<border><left style="thin"><color rgb="FF9DB3A3"/></left><right style="thin"><color rgb="FF9DB3A3"/></right><top style="thin"><color rgb="FF9DB3A3"/></top><bottom style="thin"><color rgb="FF9DB3A3"/></bottom><diagonal/></border>
<border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border>
</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="23">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="4" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="4" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="4" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="9" fontId="4" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="5" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="6" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="7" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="7" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="164" fontId="7" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="8" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="9" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="8" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="8" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="2" xfId="0" applyBorder="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

  // Fecha 'YYYY-MM-DD' -> serial de Excel
  function serial(ymd) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd || ''); if (!m) return null;
    return (Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 86400000;
  }

  /* sheet = {name, cols:[ancho], rows:[[celda,...]], heights:{fila:pt}, merges:['A1:B2'], images:[{c,r,dx,dy,w,h,data:Uint8Array,ext}],
     freeze:fila, filter:'A1:P20', landscape:true}
     celda = null | valor | {v, s, t:'d'} */
  function sheetXml(sh, drawingRid) {
    const rows = sh.rows || [];
    const maxC = Math.max(1, sh.cols ? sh.cols.length : 1, ...rows.map(r => r ? r.length : 0));
    let o = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`;
    if (!sh.raw) o += `<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>`;
    o += `<dimension ref="A1:${ref(maxC - 1, Math.max(0, rows.length - 1))}"/>`;
    o += sh.raw ? `<sheetViews>${sh.raw.view}` : `<sheetViews><sheetView workbookViewId="0"${sh.zoom ? ` zoomScale="${sh.zoom}"` : ''}>`;
    if (sh.freeze) o += `<pane ySplit="${sh.freeze}" topLeftCell="A${sh.freeze + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft"/>`;
    o += `</sheetView></sheetViews>${sh.raw ? sh.raw.fmt : '<sheetFormatPr defaultRowHeight="15"/>'}`;
    if (sh.cols) o += '<cols>' + sh.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>';
    o += '<sheetData>';
    rows.forEach((row, r) => {
      const ht = sh.heights && sh.heights[r];
      o += `<row r="${r + 1}"${ht ? ` ht="${ht}" customHeight="1"` : ''}>`;
      (row || []).forEach((cell, c) => {
        if (cell === undefined) return;
        const isObj = cell !== null && typeof cell === 'object';
        let v = isObj ? cell.v : cell; const s = isObj && cell.s ? ` s="${cell.s}"` : '';
        const R = ref(c, r);
        if (isObj && cell.t === 'd') { const n = serial(v); if (n === null) { v = v || ''; } else { o += `<c r="${R}"${s}><v>${n}</v></c>`; return; } }
        if (v === null || v === undefined || v === '') { o += `<c r="${R}"${s}/>`; return; }
        if (typeof v === 'number' && isFinite(v)) { o += `<c r="${R}"${s}><v>${v}</v></c>`; return; }
        o += `<c r="${R}"${s} t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`;
      });
      o += '</row>';
    });
    o += '</sheetData>';
    if (sh.filter) o += `<autoFilter ref="${sh.filter}"/>`;
    if (sh.merges && sh.merges.length) o += `<mergeCells count="${sh.merges.length}">` + sh.merges.map(m => `<mergeCell ref="${m}"/>`).join('') + '</mergeCells>';
    if (sh.raw) o += sh.raw.page; else {
    o += `<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>`;
    o += `<pageSetup paperSize="9" orientation="${sh.landscape === false ? 'portrait' : 'landscape'}" fitToWidth="1" fitToHeight="0"/>`; }
    if (sh.footer) o += `<headerFooter><oddFooter>${x(sh.footer)}</oddFooter></headerFooter>`;
    if (drawingRid) o += `<drawing r:id="${drawingRid}"/>`;
    return o + '</worksheet>';
  }

  const EMU = 9525;
  // Convierte posición en píxeles a celda + desplazamiento usando anchos/altos reales de la hoja.
  function metrics(sh) {
    const colPx = i => { const w = sh.cols && sh.cols[i]; return Math.round((w || 8.43) * 7 + 5); };
    const rowPx = i => { const h = sh.heights && sh.heights[i]; return Math.round((h || 15) / 0.75); };
    const walk = (start, off, len, size) => { let i = start, o = off + len; while (o > size(i)) { o -= size(i); i++; } return [i, o]; };
    return { colPx, rowPx, walk };
  }
  function drawingXml(imgs, startRid, sh) {
    const m = metrics(sh);
    let o = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`;
    imgs.forEach((im, i) => {
      const dx = Math.round(im.dx || 0), dy = Math.round(im.dy || 0), w = Math.round(im.w), h = Math.round(im.h);
      const [c2, ox] = m.walk(im.c, dx, w, m.colPx), [r2, oy] = m.walk(im.r, dy, h, m.rowPx);
      const cx = w * EMU, cy = h * EMU;
      o += `<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>${im.c}</xdr:col><xdr:colOff>${dx * EMU}</xdr:colOff><xdr:row>${im.r}</xdr:row><xdr:rowOff>${dy * EMU}</xdr:rowOff></xdr:from><xdr:to><xdr:col>${c2}</xdr:col><xdr:colOff>${ox * EMU}</xdr:colOff><xdr:row>${r2}</xdr:row><xdr:rowOff>${oy * EMU}</xdr:rowOff></xdr:to>`;
      o += `<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${i + 2}" name="Imagen ${i + 1}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>`;
      o += `<xdr:blipFill><a:blip r:embed="rId${startRid + i}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>`;
      o += `<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:twoCellAnchor>`;
    });
    return o + '</xdr:wsDr>';
  }
  const colPxOf = (sh, i) => metrics(sh).colPx(i);

  function build(sheets, meta, opts) {
    opts = opts || {};
    const files = []; const add = (name, s) => files.push({ name, data: typeof s === 'string' ? enc.encode(s) : s });
    let ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>`;
    ct += `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>`;
    let wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`;
    let wbSheets = '';
    let imgN = 0, drwN = 0;
    sheets.forEach((sh, i) => {
      const n = i + 1;
      ct += `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`;
      wbRels += `<Relationship Id="rId${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${n}.xml"/>`;
      const safe = String(sh.name).replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 31) || ('Hoja' + n);
      wbSheets += `<sheet name="${x(safe)}" sheetId="${n}" r:id="rId${n}"/>`;
      const imgs = (sh.images || []).filter(im => im && im.data && im.data.length);
      if (imgs.length) {
        drwN++;
        add(`xl/worksheets/sheet${n}.xml`, sheetXml(sh, 'rId1'));
        add(`xl/worksheets/_rels/sheet${n}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${drwN}.xml"/></Relationships>`);
        ct += `<Override PartName="/xl/drawings/drawing${drwN}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`;
        add(`xl/drawings/drawing${drwN}.xml`, drawingXml(imgs, 1, sh));
        let rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`;
        imgs.forEach((im, k) => {
          imgN++; const ext = im.ext === 'png' ? 'png' : 'jpeg';
          add(`xl/media/image${imgN}.${ext}`, im.data);
          rels += `<Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${imgN}.${ext}"/>`;
        });
        add(`xl/drawings/_rels/drawing${drwN}.xml.rels`, rels + '</Relationships>');
      } else add(`xl/worksheets/sheet${n}.xml`, sheetXml(sh, null));
    });
    wbRels += `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`;
    if (opts.theme) { wbRels += `<Relationship Id="rId${sheets.length + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>`; add('xl/theme/theme1.xml', opts.theme); ct += `<Override PartName="/xl/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>`; }
    wbRels += '</Relationships>';
    add('[Content_Types].xml', ct + '</Types>');
    add('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`);
    add('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${wbSheets}</sheets></workbook>`);
    add('xl/_rels/workbook.xml.rels', wbRels);
    add('xl/styles.xml', opts.styles || STYLES);
    const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    add('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${x(meta && meta.title)}</dc:title><dc:creator>${x(meta && meta.author)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`);
    add('docProps/app.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Inspeccion de finca</Application></Properties>`);
    return zip(files);
  }

  window.XLSX_MINI = { build, S, serial, colName, ref, colPxOf };
})();
