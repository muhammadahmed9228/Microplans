import { createRequire } from 'node:module';
import path from 'node:path';
import { GlobalFonts, PDFDocument } from '@napi-rs/canvas';

const require = createRequire(import.meta.url);
const fontDirectory = path.dirname(require.resolve('@expo-google-fonts/noto-naskh-arabic/package.json'));
for (const [weight, folder] of [['400', '400Regular'], ['700', '700Bold']]) {
  const fontPath = path.join(fontDirectory, folder, `NotoNaskhArabic_${folder}.ttf`);
  if (!GlobalFonts.registerFromPath(fontPath, `Campaign Urdu ${weight}`)) throw new Error('Unable to load the campaign PDF font.');
}

function wrapText(ctx, text, width) {
  const lines = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width <= width) {
        line = candidate;
      } else {
        if (line) lines.push(line);
        line = '';
        for (const character of Array.from(word)) {
          if (line && ctx.measureText(line + character).width > width) {
            lines.push(line);
            line = '';
          }
          line += character;
        }
      }
    }
    lines.push(line);
  }
  return lines;
}

function cellText(cell) {
  const value = cell.value;
  if (value == null) return '';
  if (typeof value === 'object' && value.richText) return value.richText.map(part => part.text).join('');
  if (typeof value === 'object' && value.result != null) return String(value.result);
  return String(value);
}

// Render the existing Excel grid as a single, fixed landscape page. ExcelJS
// remains the source of geometry, merged cells, labels and mapped values.
export function renderSheetPdf(workbook) {
  const ws = workbook.worksheets[0];
  const lastColumn = ws.name === 'OMP' ? 20 : 22;
  const lastRow = ws.name === 'AMP' ? 18 : 20;
  const widths = Array.from({ length: lastColumn }, (_, i) => (ws.getColumn(i + 1).width || 8.6) * 7);
  const heights = Array.from({ length: lastRow }, (_, i) => ws.getRow(i + 1).height || 15);
  const totalWidth = widths.reduce((a, b) => a + b, 0);
  const totalHeight = heights.reduce((a, b) => a + b, 0);
  const xs = [0];
  const ys = [0];
  widths.forEach(width => xs.push(xs.at(-1) + width));
  heights.forEach(height => ys.push(ys.at(-1) + height));
  const pdf = new PDFDocument();
  const ctx = pdf.beginPage(841.89, 595.28);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 841.89, 595.28);
  const scale = Math.min(805 / totalWidth, 559 / totalHeight);
  ctx.translate((841.89 - totalWidth * scale) / 2, (595.28 - totalHeight * scale) / 2);
  ctx.scale(scale, scale);

  const rectangles = [];
  for (let row = 1; row <= lastRow; row++) {
    for (let col = 1; col <= lastColumn; col++) {
      const cell = ws.getCell(row, col);
      if (cell.isMerged && cell.master.address !== cell.address) continue;
      const range = ws.model.merges.find(item => item.split(':')[0] === cell.address);
      const end = range ? ws.getCell(range.split(':')[1]) : cell;
      const x = totalWidth - xs[end.col];
      const y = ys[row - 1];
      const width = xs[end.col] - xs[col - 1];
      const height = ys[end.row] - y;
      rectangles.push({ cell, x, y, width, height });
      const color = cell.fill?.fgColor?.argb;
      if (color) {
        ctx.fillStyle = `#${color.slice(-6)}`;
        ctx.fillRect(x, y, width, height);
      }
    }
  }

  // Draw borders per grid cell, including the edges of merged cells.
  for (let row = 1; row <= lastRow; row++) {
    for (let col = 1; col <= lastColumn; col++) {
      const cell = ws.getCell(row, col);
      const x = totalWidth - xs[col];
      const y = ys[row - 1];
      const w = widths[col - 1];
      const h = heights[row - 1];
      // Worksheet columns run right to left on the page, so the worksheet's
      // left and right borders appear on the opposite physical sides.
      for (const [side, coords] of Object.entries({ top: [x, y, x + w, y], bottom: [x, y + h, x + w, y + h], left: [x + w, y, x + w, y + h], right: [x, y, x, y + h] })) {
        if (!cell.border?.[side]?.style) continue;
        const neighbor = { top: [row - 1, col], bottom: [row + 1, col], left: [row, col - 1], right: [row, col + 1] }[side];
        if (cell.isMerged && neighbor[0] >= 1 && neighbor[0] <= lastRow && neighbor[1] >= 1 && neighbor[1] <= lastColumn) {
          const adjacent = ws.getCell(...neighbor);
          if (adjacent.isMerged && adjacent.master.address === cell.master.address) continue;
        }
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = cell.border[side].style === 'medium' ? 1.5 : 0.55;
        ctx.beginPath();
        ctx.moveTo(coords[0], coords[1]);
        ctx.lineTo(coords[2], coords[3]);
        ctx.stroke();
      }
    }
  }

  for (const { cell, x, y, width, height } of rectangles) {
    const text = cellText(cell);
    if (!text) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 1, y + 1, width - 2, height - 2);
    ctx.clip();
    const rotated = cell.alignment?.textRotation === 90;
    const boxWidth = rotated ? height - 4 : width - 4;
    const boxHeight = rotated ? width - 4 : height - 4;
    let size = cell.font?.size || 11;
    let lines;
    do {
      ctx.font = `${size}px "Campaign Urdu ${cell.font?.bold ? '700' : '400'}"`;
      lines = wrapText(ctx, text, boxWidth);
      if (lines.length * size * 1.35 <= boxHeight) break;
      size *= 0.9;
    } while (size > 0.1);
    ctx.direction = cell.alignment?.readingOrder === 'ltr' ? 'ltr' : 'rtl';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000000';
    const alignment = cell.alignment?.horizontal || 'right';
    ctx.textAlign = alignment === 'center' ? 'center' : alignment === 'left' ? 'left' : 'right';
    if (rotated) {
      ctx.translate(x + width, y);
      ctx.rotate(Math.PI / 2);
    } else {
      ctx.translate(x, y);
    }
    const drawWidth = rotated ? height : width;
    const drawHeight = rotated ? width : height;
    const textX = alignment === 'center' ? drawWidth / 2 : alignment === 'left' ? 2 : drawWidth - 2;
    const lineHeight = size * 1.35;
    const startY = (drawHeight - lines.length * lineHeight) / 2 + lineHeight / 2;
    lines.forEach((line, index) => ctx.fillText(line, textX, startY + index * lineHeight));
    ctx.restore();
  }
  pdf.endPage();
  return pdf.close();
}
