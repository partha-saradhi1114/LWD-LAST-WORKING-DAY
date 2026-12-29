function toAsciiPdfText(value) {
  return String(value ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '*')
    .replace(/\u20B9/g, 'INR ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapePdfLiteral(text) {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapText(text, maxChars) {
  const clean = toAsciiPdfText(text);
  if (!clean) return [''];
  const words = clean.split(' ');
  const wrapped = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      wrapped.push(current);
      current = word;
    }
  }
  if (current) wrapped.push(current);
  return wrapped;
}

/**
 * Builds a valid single- or multi-page A4 PDF Blob (`%PDF-1.4`) from structured
 * resume entries so downloaded `_Resume.pdf` files open reliably in browsers
 * and desktop PDF viewers without external dependencies.
 */
export function buildResumePdfBlob(entries = []) {
  const normalizedEntries = [];

  for (const entry of entries) {
    if (!entry) continue;
    if (typeof entry === 'string') {
      if (!entry.trim()) {
        normalizedEntries.push({ text: '', bold: false, size: 10, gapAfter: 6 });
      } else {
        for (const line of wrapText(entry, 86)) {
          normalizedEntries.push({ text: line, bold: false, size: 10, gapAfter: 4 });
        }
      }
      continue;
    }

    const size = entry.size || 10;
    const bold = Boolean(entry.bold);
    const maxChars = size >= 15 ? 58 : bold ? 76 : 86;
    const rawText = String(entry.text ?? '');
    if (!rawText.trim()) {
      normalizedEntries.push({ text: '', bold: false, size, gapAfter: entry.gapAfter ?? 6 });
      continue;
    }

    const lines = wrapText(rawText, maxChars);
    lines.forEach((line, idx) => {
      normalizedEntries.push({
        text: line,
        bold,
        size,
        gapAfter: idx === lines.length - 1 ? (entry.gapAfter ?? 5) : 4,
      });
    });
  }

  if (normalizedEntries.length === 0) {
    normalizedEntries.push({ text: 'Candidate Resume', bold: true, size: 14, gapAfter: 8 });
  }

  // Paginate across A4 pages (595 x 842 pt)
  const pageHeight = 842;
  const pageWidth = 595;
  const marginX = 48;
  const topY = 790;
  const bottomY = 52;

  const pages = [];
  let currentPageLines = [];
  let y = topY;

  for (const item of normalizedEntries) {
    const lineHeight = item.size + item.gapAfter;
    if (y - lineHeight < bottomY && currentPageLines.length > 0) {
      pages.push(currentPageLines);
      currentPageLines = [];
      y = topY;
    }
    if (item.text) {
      currentPageLines.push({ ...item, x: marginX, y });
    }
    y -= lineHeight;
  }
  if (currentPageLines.length > 0) {
    pages.push(currentPageLines);
  }

  // PDF Object layout:
  // 1: Catalog
  // 2: Pages
  // 3: Font F1 (Helvetica)
  // 4: Font F2 (Helvetica-Bold)
  // 5..(4 + pages.length*2): alternating Page object and Content stream
  const objects = [];
  const pageObjectIds = [];

  for (let i = 0; i < pages.length; i += 1) {
    pageObjectIds.push(5 + i * 2);
  }

  objects[1] = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  objects[2] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjectIds.length} >>\nendobj\n`;
  objects[3] = '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n';
  objects[4] = '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n';

  pages.forEach((pageItems, idx) => {
    const pageObjId = 5 + idx * 2;
    const contentObjId = pageObjId + 1;

    const commands = ['BT'];
    for (const item of pageItems) {
      const fontKey = item.bold ? 'F2' : 'F1';
      commands.push(`/${fontKey} ${item.size} Tf`);
      commands.push(`1 0 0 1 ${item.x} ${item.y} Tm`);
      commands.push(`(${escapePdfLiteral(item.text)}) Tj`);
    }
    commands.push('ET');
    const stream = `${commands.join('\n')}\n`;

    objects[pageObjId] =
      `${pageObjId} 0 obj\n` +
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] ` +
      `/Resources << /ProcSet [/PDF /Text] /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\n` +
      `endobj\n`;

    objects[contentObjId] =
      `${contentObjId} 0 obj\n` +
      `<< /Length ${stream.length} >>\n` +
      `stream\n${stream}endstream\n` +
      `endobj\n`;
  });

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = pdf.length;
    pdf += objects[id];
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length}\n`;
  pdf += '0000000000 65535 f \n';
  for (let id = 1; id < objects.length; id += 1) {
    pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i += 1) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }

  return new Blob([bytes], { type: 'application/pdf' });
}
