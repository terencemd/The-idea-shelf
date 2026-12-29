import { useState } from 'react';
import JSZip from 'jszip';
import * as pdfjsLib from 'pdfjs-dist';
const pdfWorkerUrl = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs';
import mammoth from 'mammoth';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { PDFDocument, rgb, StandardFonts, type PDFFont } from 'pdf-lib';
import ExcelJS from 'exceljs';
import { Copy, Download, FileText, Upload } from 'lucide-react';
import type { ToolDefinition } from '../../lib/types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Convert non-WinAnsi characters safely so pdf-lib StandardFonts never throw on smart quotes, bullets, or symbols
function sanitizeForWinAnsi(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/\u20B1/g, 'PHP ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA1-\xFF]/g, '');
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const clean = sanitizeForWinAnsi(text).replace(/\r/g, '');
  if (!clean.trim()) return [''];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      // Hard break very long single tokens
      if (font.widthOfTextAtSize(word, size) > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, size) <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        line = chunk;
      } else {
        line = word;
      }
    }
  }
  if (line) lines.push(line);
  return lines;
}

interface RenderedPage {
  pageNumber: number;
  dataUrl: string;
  blob: Blob;
  filename: string;
}

export function FreeConverterWorkspace({
  tool,
  onSuccess,
}: {
  tool: ToolDefinition;
  onSuccess: () => Promise<boolean>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // PDF to JPG options/output
  const [imgFormat, setImgFormat] = useState<'jpeg' | 'png'>('jpeg');
  const [scale, setScale] = useState<number>(1.5);
  const [renderedPages, setRenderedPages] = useState<RenderedPage[]>([]);

  // Text extraction output
  const [extractedText, setExtractedText] = useState('');
  const [copied, setCopied] = useState(false);

  // Binary file output (DOCX / PDF)
  const [resultBlob, setResultBlob] = useState<{ blob: Blob; filename: string; label: string } | null>(null);

  const acceptMap: Record<string, string> = {
    'pdf-to-jpg': 'application/pdf',
    'extract-text-from-pdf': 'application/pdf',
    'pdf-to-word': 'application/pdf',
    'word-to-pdf': '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'excel-to-pdf': '.xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv',
  };

  const hintMap: Record<string, string> = {
    'pdf-to-jpg': 'Upload a PDF file to render each page as a JPG or PNG image locally.',
    'extract-text-from-pdf': 'Upload a text-based PDF to extract selectable text page-by-page locally.',
    'pdf-to-word': 'Upload a text-based PDF to convert extracted text and headings into an editable .docx file.',
    'word-to-pdf': 'Upload a .docx Word file to generate a clean paginated PDF locally. Complex charts or multi-column layouts may simplify.',
    'excel-to-pdf': 'Upload an .xlsx spreadsheet (or .csv) to export a paginated tabular PDF locally.',
  };

  const baseName = (name: string) => name.replace(/\.[^.]+$/, '') || 'converted';

  const extractPdfPagesText = async (buf: ArrayBuffer): Promise<string[]> => {
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    const pages: string[] = [];
    for (let i = 1; i <= pdf.numPages; i += 1) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      // Preserve line breaks loosely using vertical transform deltas
      let lastY: number | null = null;
      const lines: string[] = [];
      let currentLine = '';
      for (const item of content.items) {
        if (!('str' in item)) continue;
        const y = Array.isArray(item.transform) ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = item.str;
        } else {
          currentLine += (currentLine && item.str ? ' ' : '') + item.str;
        }
        if (y !== null) lastY = y;
      }
      if (currentLine.trim()) lines.push(currentLine.trim());
      pages.push(lines.join('\n'));
    }
    return pages;
  };

  const runConversion = async () => {
    if (!file) {
      setError('Please select a file first.');
      return;
    }
    setBusy(true);
    setError(null);
    setInfo(null);
    setRenderedPages([]);
    setExtractedText('');
    setResultBlob(null);

    try {
      const buf = await file.arrayBuffer();

      if (tool.id === 'pdf-to-jpg') {
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
        const pagesOut: RenderedPage[] = [];
        const ext = imgFormat === 'png' ? 'png' : 'jpg';
        const mime = imgFormat === 'png' ? 'image/png' : 'image/jpeg';

        for (let i = 1; i <= pdf.numPages; i += 1) {
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(viewport.width));
          canvas.height = Math.max(1, Math.floor(viewport.height));
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas rendering unavailable.');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          await page.render({ canvasContext: ctx, canvas, viewport }).promise;
          const blob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
              (b) => (b ? resolve(b) : reject(new Error('Failed to encode page image.'))),
              mime,
              imgFormat === 'jpeg' ? 0.92 : undefined,
            );
          });
          pagesOut.push({
            pageNumber: i,
            dataUrl: canvas.toDataURL(mime, imgFormat === 'jpeg' ? 0.85 : undefined),
            blob,
            filename: `${baseName(file.name)}-page-${i}.${ext}`,
          });
        }
        const allowed = await onSuccess();
        if (!allowed) return;
        setRenderedPages(pagesOut);
        setInfo(`Rendered ${pagesOut.length} page${pagesOut.length === 1 ? '' : 's'} as ${ext.toUpperCase()} at ${scale}x scale.`);
      } else if (tool.id === 'extract-text-from-pdf') {
        const pages = await extractPdfPagesText(buf);
        const combined = pages
          .map((txt, idx) => `--- Page ${idx + 1} ---\n${txt || '[No selectable text detected on this page — scanned PDFs require OCR]'}`)
          .join('\n\n');
        const allowed = await onSuccess();
        if (!allowed) return;
        setExtractedText(combined);
        const words = combined.split(/\s+/).filter(Boolean).length;
        setInfo(`Extracted text from ${pages.length} page${pages.length === 1 ? '' : 's'} (~${words.toLocaleString()} tokens).`);
      } else if (tool.id === 'pdf-to-word') {
        const pages = await extractPdfPagesText(buf);
        const children: Paragraph[] = [];
        pages.forEach((pageText, idx) => {
          if (idx > 0) {
            children.push(new Paragraph({ text: '', pageBreakBefore: true }));
          }
          children.push(
            new Paragraph({
              text: `Page ${idx + 1}`,
              heading: HeadingLevel.HEADING_3,
              spacing: { after: 120 },
            }),
          );
          const lines = pageText.split('\n');
          if (!pageText.trim()) {
            children.push(
              new Paragraph({
                children: [new TextRun({ text: '[No selectable text found on this page — scanned images require OCR.]', italics: true })],
              }),
            );
          } else {
            lines.forEach((ln) => {
              children.push(
                new Paragraph({
                  children: [new TextRun({ text: ln })],
                  spacing: { after: 80 },
                }),
              );
            });
          }
        });

        const doc = new Document({ sections: [{ properties: {}, children }] });
        const blob = await Packer.toBlob(doc);
        const allowed = await onSuccess();
        if (!allowed) return;
        setResultBlob({ blob, filename: `${baseName(file.name)}.docx`, label: 'Download Word (.docx)' });
        setInfo(`Converted ${pages.length} PDF page${pages.length === 1 ? '' : 's'} into editable DOCX text (${Math.round(blob.size / 1024)} KB). Note: complex graphic layouts are simplified.`);
      } else if (tool.id === 'word-to-pdf') {
        const result = await mammoth.extractRawText({ arrayBuffer: buf });
        const paragraphs = result.value.split(/\n+/);
        const pdfDoc = await PDFDocument.create();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

        const pageW = 595.28;
        const pageH = 841.89;
        const margin = 48;
        const usableW = pageW - margin * 2;
        const fontSize = 10.5;
        const lineHeight = 15;

        let page = pdfDoc.addPage([pageW, pageH]);
        let y = pageH - margin;

        // Subtle document title header
        const titleLines = wrapText(baseName(file.name), boldFont, 13, usableW);
        for (const tl of titleLines) {
          page.drawText(tl, { x: margin, y, size: 13, font: boldFont, color: rgb(0.09, 0.14, 0.23) });
          y -= 18;
        }
        y -= 8;

        for (const rawPara of paragraphs) {
          const lines = wrapText(rawPara, font, fontSize, usableW);
          for (const line of lines) {
            if (y < margin + lineHeight) {
              page = pdfDoc.addPage([pageW, pageH]);
              y = pageH - margin;
            }
            if (line) {
              page.drawText(line, { x: margin, y, size: fontSize, font, color: rgb(0.15, 0.18, 0.23) });
            }
            y -= lineHeight;
          }
          y -= 5;
        }

        const outBytes = await pdfDoc.save();
        const buffer = outBytes.buffer.slice(outBytes.byteOffset, outBytes.byteOffset + outBytes.byteLength) as ArrayBuffer;
        const blob = new Blob([buffer], { type: 'application/pdf' });
        const allowed = await onSuccess();
        if (!allowed) return;
        setResultBlob({ blob, filename: `${baseName(file.name)}.pdf`, label: 'Download PDF' });
        setInfo(`Created ${pdfDoc.getPageCount()}-page PDF (${Math.round(blob.size / 1024)} KB). Note: browser conversion preserves readable text; exact Word formatting/charts require a LibreOffice server worker.`);
      } else if (tool.id === 'excel-to-pdf') {
        const workbook = new ExcelJS.Workbook();
        let sheetRows: string[][] = [];
        let sheetTitle = baseName(file.name);

        if (file.name.toLowerCase().endsWith('.csv')) {
          const text = await file.text();
          sheetRows = text
            .split(/\r?\n/)
            .filter((l) => l.trim().length > 0)
            .map((line) => line.split(',').map((c) => c.trim().replace(/^"|"$/g, '')));
        } else {
          await workbook.xlsx.load(buf);
          const ws = workbook.worksheets[0];
          if (!ws) throw new Error('No worksheet found in this Excel file.');
          sheetTitle = ws.name || sheetTitle;
          ws.eachRow((row) => {
            const vals = Array.isArray(row.values) ? row.values.slice(1) : [];
            sheetRows.push(vals.map((v) => (v === null || v === undefined ? '' : typeof v === 'object' && 'result' in v ? String((v as { result?: unknown }).result ?? '') : String(v))));
          });
        }

        if (sheetRows.length === 0) throw new Error('The spreadsheet appears to be empty.');
        const maxCols = Math.max(1, ...sheetRows.map((r) => r.length));
        const cappedCols = Math.min(maxCols, 12);

        const pdfDoc = await PDFDocument.create();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

        // Landscape A4 fits wider tables cleanly
        const pageW = 841.89;
        const pageH = 595.28;
        const margin = 32;
        const usableW = pageW - margin * 2;
        const colW = usableW / cappedCols;
        const rowH = 19;

        let page = pdfDoc.addPage([pageW, pageH]);
        let y = pageH - margin;

        const drawTitleAndHeader = (isFirst: boolean) => {
          if (isFirst) {
            page.drawText(sanitizeForWinAnsi(`${sheetTitle} (${sheetRows.length} rows)`), {
              x: margin,
              y,
              size: 12,
              font: boldFont,
              color: rgb(0.09, 0.14, 0.23),
            });
            y -= 22;
          }
          const header = sheetRows[0] || [];
          page.drawRectangle({ x: margin, y: y - rowH + 4, width: usableW, height: rowH, color: rgb(0.09, 0.14, 0.23) });
          for (let c = 0; c < cappedCols; c += 1) {
            const cell = sanitizeForWinAnsi(String(header[c] ?? '')).slice(0, 26);
            page.drawText(cell, { x: margin + c * colW + 4, y: y - 10, size: 7.5, font: boldFont, color: rgb(1, 1, 1) });
          }
          y -= rowH;
        };

        drawTitleAndHeader(true);

        for (let r = 1; r < sheetRows.length; r += 1) {
          if (y < margin + rowH) {
            page = pdfDoc.addPage([pageW, pageH]);
            y = pageH - margin;
            drawTitleAndHeader(false);
          }
          if (r % 2 === 0) {
            page.drawRectangle({ x: margin, y: y - rowH + 4, width: usableW, height: rowH, color: rgb(0.96, 0.96, 0.95) });
          }
          const row = sheetRows[r];
          for (let c = 0; c < cappedCols; c += 1) {
            const cell = sanitizeForWinAnsi(String(row[c] ?? '')).slice(0, 28);
            page.drawText(cell, { x: margin + c * colW + 4, y: y - 10, size: 7.5, font, color: rgb(0.16, 0.2, 0.26) });
          }
          y -= rowH;
        }

        const outBytes = await pdfDoc.save();
        const buffer = outBytes.buffer.slice(outBytes.byteOffset, outBytes.byteOffset + outBytes.byteLength) as ArrayBuffer;
        const blob = new Blob([buffer], { type: 'application/pdf' });
        const allowed = await onSuccess();
        if (!allowed) return;
        setResultBlob({ blob, filename: `${baseName(file.name)}.pdf`, label: 'Download PDF' });
        setInfo(
          `Exported ${sheetRows.length} row(s) × ${cappedCols} col(s) across ${pdfDoc.getPageCount()} landscape PDF page(s).${maxCols > 12 ? ' Note: truncated to first 12 columns for readability.' : ''}`,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversion failed. Ensure the uploaded file is valid and unencrypted.');
    } finally {
      setBusy(false);
    }
  };

  const downloadAllZip = async () => {
    if (renderedPages.length === 0) return;
    const zip = new JSZip();
    for (const p of renderedPages) {
      zip.file(p.filename, p.blob);
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, `${file ? baseName(file.name) : 'pdf'}-pages.zip`);
  };

  const copyExtracted = async () => {
    if (!extractedText) return;
    try {
      await navigator.clipboard.writeText(extractedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-md border border-dashed border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#18181B] p-8 text-center">
        <input
          id={`free-conv-input-${tool.id}`}
          type="file"
          accept={acceptMap[tool.id] || '*/*'}
          onChange={(e) => {
            setError(null);
            setInfo(null);
            setRenderedPages([]);
            setExtractedText('');
            setResultBlob(null);
            setFile(e.target.files?.[0] || null);
          }}
          className="hidden"
        />
        <label
          htmlFor={`free-conv-input-${tool.id}`}
          className="inline-flex cursor-pointer flex-col items-center gap-2 text-sm text-[#6B7280] dark:text-gray-300"
        >
          <Upload className="h-6 w-6 text-accent-ink" />
          <span className="font-semibold text-[#111827] dark:text-white">
            {file ? file.name : 'Click to select a file'}
          </span>
          <span className="max-w-md text-xs text-[#6B7280] dark:text-gray-400">
            {hintMap[tool.id]} Runs 100% locally in your browser — files never leave your device.
          </span>
        </label>
      </div>

      {file && (
        <div className="flex items-center gap-2 text-xs text-[#6B7280]">
          <FileText className="h-4 w-4 text-accent-ink" />
          <span className="font-medium text-[#111827] dark:text-white">{file.name}</span>
          <span className="tabular-nums">({Math.round(file.size / 1024)} KB)</span>
        </div>
      )}

      {tool.id === 'pdf-to-jpg' && (
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#6B7280] dark:text-gray-300">Format:</span>
            {(['jpeg', 'png'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setImgFormat(fmt)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase ${
                  imgFormat === fmt
                    ? 'bg-[#111827] text-white dark:bg-accent-fill'
                    : 'border border-[#E5E7EB] dark:border-gray-700'
                }`}
              >
                {fmt === 'jpeg' ? 'JPG' : 'PNG'}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#6B7280] dark:text-gray-300">Resolution:</span>
            {[1, 1.5, 2].map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setScale(sc)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums ${
                  scale === sc
                    ? 'bg-[#111827] text-white dark:bg-accent-fill'
                    : 'border border-[#E5E7EB] dark:border-gray-700'
                }`}
              >
                {sc}x
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-200">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={runConversion}
          disabled={busy}
          className="rounded-lg bg-accent-fill px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-fill-hover disabled:opacity-50"
        >
          {busy ? 'Converting locally…' : `Run ${tool.name}`}
        </button>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setError(null);
            setInfo(null);
            setRenderedPages([]);
            setExtractedText('');
            setResultBlob(null);
          }}
          className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 px-4 py-2.5 text-sm font-medium"
        >
          Reset
        </button>
      </div>

      {info && <p className="text-xs text-[#6B7280] dark:text-gray-300">{info}</p>}

      {resultBlob && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-line-hover bg-[#F4F4F5] p-5">
          <p className="text-sm font-semibold text-[#111827] dark:text-white">{resultBlob.filename}</p>
          <button
            type="button"
            onClick={() => downloadBlob(resultBlob.blob, resultBlob.filename)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#111827] dark:bg-accent-fill px-4 py-2 text-sm font-semibold text-white"
          >
            <Download className="h-4 w-4" />
            {resultBlob.label}
          </button>
        </div>
      )}

      {renderedPages.length > 0 && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={downloadAllZip}
              className="inline-flex items-center gap-2 rounded-lg bg-[#111827] dark:bg-accent-fill px-4 py-2 text-xs font-semibold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Download All ({renderedPages.length} pages ZIP)
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {renderedPages.map((p) => (
              <div key={p.pageNumber} className="overflow-hidden rounded-md border border-[#E5E7EB] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#09090B] p-3">
                <img src={p.dataUrl} alt={`Page ${p.pageNumber}`} className="w-full rounded border border-[#E5E7EB] bg-white object-contain" />
                <div className="mt-2.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#111827] dark:text-white tabular-nums">Page {p.pageNumber}</span>
                  <button
                    type="button"
                    onClick={() => downloadBlob(p.blob, p.filename)}
                    className="font-semibold text-accent-ink hover:underline"
                  >
                    Download
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {extractedText && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={copyExtracted}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-gray-700 px-3 py-1.5 text-xs font-semibold"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? 'Copied' : 'Copy Text'}
            </button>
            <button
              type="button"
              onClick={() => downloadBlob(new Blob([extractedText], { type: 'text/plain;charset=utf-8' }), `${file ? baseName(file.name) : 'extracted'}.txt`)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] dark:bg-accent-fill px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Download .TXT
            </button>
          </div>
          <textarea
            readOnly
            rows={14}
            value={extractedText}
            className="w-full rounded-md border border-[#D4D4D8] dark:border-gray-700 bg-[#FAF9F6] dark:bg-[#09090B] p-4 font-mono text-xs leading-relaxed text-[#111827] dark:text-gray-100"
          />
        </div>
      )}
    </div>
  );
}
