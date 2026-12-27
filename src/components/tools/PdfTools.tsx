import { useState, useRef } from 'react';
import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import { ArrowDown, ArrowUp, Download, FileText, Trash2, Upload } from 'lucide-react';
import type { ToolDefinition } from '../../lib/types';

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

function parsePageRanges(input: string, maxPages: number): number[] {
  const indices: number[] = [];
  const parts = input.split(',').map((s) => s.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes('-')) {
      const [startStr, endStr] = part.split('-');
      const start = Math.max(1, parseInt(startStr, 10));
      const end = Math.min(maxPages, parseInt(endStr, 10));
      if (!isNaN(start) && !isNaN(end)) {
        const step = start <= end ? 1 : -1;
        for (let i = start; step > 0 ? i <= end : i >= end; i += step) {
          indices.push(i - 1);
        }
      }
    } else {
      const num = parseInt(part, 10);
      if (!isNaN(num) && num >= 1 && num <= maxPages) indices.push(num - 1);
    }
  }
  return indices;
}

export function PdfToolWorkspace({
  tool,
  onSuccess,
}: {
  tool: ToolDefinition;
  onSuccess: () => Promise<boolean>;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultInfo, setResultInfo] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<{ blob: Blob; filename: string } | null>(null);

  // Tool options
  const [pageRange, setPageRange] = useState('1-1');
  const [rotation, setRotation] = useState(90);
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.2);
  const [scanGrayscale, setScanGrayscale] = useState(tool.id === 'scan-to-pdf');
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [signPage, setSignPage] = useState(1);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const isImageInput = tool.id === 'jpg-to-pdf' || tool.id === 'scan-to-pdf';
  const allowMultiple = tool.id === 'merge-pdf' || isImageInput;

  const handleFiles = (list: FileList | null) => {
    if (!list) return;
    setError(null);
    setResultInfo(null);
    setResultBlob(null);
    const arr = Array.from(list);
    setFiles((prev) => (allowMultiple ? [...prev, ...arr] : arr.slice(0, 1)));
  };

  const moveFile = (idx: number, dir: -1 | 1) => {
    setFiles((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const clearSignature = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    ctx.strokeStyle = '#17243B';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !sigCanvasRef.current) return;
    const rect = sigCanvasRef.current.getBoundingClientRect();
    const ctx = sigCanvasRef.current.getContext('2d');
    if (!ctx) return;
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const process = async () => {
    if (files.length === 0) {
      setError(`Please select ${isImageInput ? 'an image' : 'a PDF file'} first.`);
      return;
    }
    setBusy(true);
    setError(null);
    setResultInfo(null);
    setResultBlob(null);

    try {
      let outBytes: Uint8Array;
      let outName = `${tool.slug}-result.pdf`;
      let detail = '';

      if (tool.id === 'merge-pdf') {
        const merged = await PDFDocument.create();
        for (const file of files) {
          const buf = await file.arrayBuffer();
          const doc = await PDFDocument.load(buf);
          const pages = await merged.copyPages(doc, doc.getPageIndices());
          pages.forEach((p) => merged.addPage(p));
        }
        outBytes = await merged.save();
        detail = `Merged ${files.length} files into ${merged.getPageCount()} pages (${Math.round(outBytes.byteLength / 1024)} KB).`;
        outName = 'merged-document.pdf';
      } else if (isImageInput) {
        const pdfDoc = await PDFDocument.create();
        const pageDims: [number, number] = pageSize === 'a4' ? [595.28, 841.89] : [612, 792];
        for (const file of files) {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = reject;
            el.src = dataUrl;
          });
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          if (scanGrayscale) {
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const d = imgData.data;
            for (let i = 0; i < d.length; i += 4) {
              const g = Math.min(255, Math.max(0, (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] - 128) * 1.35 + 140));
              d[i] = g;
              d[i + 1] = g;
              d[i + 2] = g;
            }
            ctx.putImageData(imgData, 0, 0);
          }
          const jpgBlob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/jpeg', 0.9));
          const embedded = await pdfDoc.embedJpg(await jpgBlob.arrayBuffer());
          const page = pdfDoc.addPage(pageDims);
          const margin = 24;
          const maxW = pageDims[0] - margin * 2;
          const maxH = pageDims[1] - margin * 2;
          const scale = Math.min(maxW / embedded.width, maxH / embedded.height);
          const w = embedded.width * scale;
          const h = embedded.height * scale;
          page.drawImage(embedded, { x: (pageDims[0] - w) / 2, y: (pageDims[1] - h) / 2, width: w, height: h });
        }
        outBytes = await pdfDoc.save();
        detail = `Created ${pdfDoc.getPageCount()}-page PDF (${Math.round(outBytes.byteLength / 1024)} KB).`;
        outName = tool.id === 'scan-to-pdf' ? 'scanned-document.pdf' : 'images-to-pdf.pdf';
      } else {
        const file = files[0];
        const origBytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(origBytes);
        const totalPages = doc.getPageCount();

        if (tool.id === 'split-pdf' || tool.id === 'organize-pdf') {
          const picked = parsePageRanges(pageRange, totalPages);
          if (picked.length === 0) {
            throw new Error(`Enter valid page numbers between 1 and ${totalPages} (e.g., 1-2,4).`);
          }
          const newDoc = await PDFDocument.create();
          const copied = await newDoc.copyPages(doc, picked);
          copied.forEach((p) => newDoc.addPage(p));
          outBytes = await newDoc.save();
          detail = `Extracted ${copied.length} page(s) from ${totalPages} total (${Math.round(outBytes.byteLength / 1024)} KB).`;
        } else if (tool.id === 'rotate-pdf') {
          doc.getPages().forEach((page) => {
            const current = page.getRotation().angle;
            page.setRotation(degrees((current + rotation) % 360));
          });
          outBytes = await doc.save();
          detail = `Rotated ${totalPages} page(s) by ${rotation}°.`;
        } else if (tool.id === 'add-pdf-watermark') {
          const font = await doc.embedFont(StandardFonts.HelveticaBold);
          doc.getPages().forEach((page) => {
            const { width, height } = page.getSize();
            const size = Math.min(width, height) * 0.08;
            page.drawText(watermarkText || 'WATERMARK', {
              x: width * 0.18,
              y: height * 0.45,
              size,
              font,
              color: rgb(0.09, 0.14, 0.23),
              opacity: watermarkOpacity,
              rotate: degrees(35),
            });
          });
          outBytes = await doc.save();
          detail = `Stamped watermark across ${totalPages} page(s).`;
        } else if (tool.id === 'add-page-numbers') {
          const font = await doc.embedFont(StandardFonts.Helvetica);
          doc.getPages().forEach((page, i) => {
            const { width } = page.getSize();
            const label = `Page ${i + 1} of ${totalPages}`;
            page.drawText(label, {
              x: width / 2 - font.widthOfTextAtSize(label, 10) / 2,
              y: 22,
              size: 10,
              font,
              color: rgb(0.35, 0.4, 0.48),
            });
          });
          outBytes = await doc.save();
          detail = `Added footer page numbers to ${totalPages} page(s).`;
        } else if (tool.id === 'sign-pdf') {
          const canvas = sigCanvasRef.current;
          if (!canvas) throw new Error('Signature pad is unavailable.');
          const sigBlob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
          if (!sigBlob) throw new Error('Draw your signature first.');
          const sigImg = await doc.embedPng(await sigBlob.arrayBuffer());
          const targetIdx = Math.min(Math.max(0, signPage - 1), totalPages - 1);
          const page = doc.getPage(targetIdx);
          const { width } = page.getSize();
          page.drawImage(sigImg, { x: width - 190, y: 48, width: 145, height: 60 });
          outBytes = await doc.save();
          detail = `Placed visual electronic signature on page ${targetIdx + 1} of ${totalPages}. Note: this is a visual image signature, not a CA-verified cryptographic digital signature.`;
        } else {
          // compress-pdf: re-serialize object streams locally
          outBytes = await doc.save({ useObjectStreams: true });
          const origKb = Math.round(origBytes.byteLength / 1024);
          const newKb = Math.round(outBytes.byteLength / 1024);
          const savedPct = origBytes.byteLength > 0 ? Math.max(0, Math.round(((origBytes.byteLength - outBytes.byteLength) / origBytes.byteLength) * 100)) : 0;
          detail = `Optimized locally: ${origKb} KB → ${newKb} KB (${savedPct > 0 ? `${savedPct}% smaller` : 'already compact; embedded images preserved'}).`;
        }
      }

      const allowed = await onSuccess();
      if (!allowed) return;

      const buffer = outBytes.buffer.slice(outBytes.byteOffset, outBytes.byteOffset + outBytes.byteLength) as ArrayBuffer;
      const blob = new Blob([buffer], { type: 'application/pdf' });
      setResultBlob({ blob, filename: outName });
      setResultInfo(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process this file. Ensure it is a valid, unencrypted PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-dashed border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#131C2D] p-8 text-center">
        <input
          id="pdf-tool-input"
          type="file"
          accept={isImageInput ? 'image/png,image/jpeg,image/webp' : 'application/pdf'}
          multiple={allowMultiple}
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />
        <label
          htmlFor="pdf-tool-input"
          className="inline-flex cursor-pointer flex-col items-center gap-2 text-sm text-[#475467] dark:text-slate-300"
        >
          <Upload className="h-6 w-6 text-[#147D78]" />
          <span className="font-semibold text-[#17243B] dark:text-white">
            Click to upload {isImageInput ? 'image file(s)' : allowMultiple ? 'PDF files' : 'a PDF file'}
          </span>
          <span className="text-xs text-[#667085] dark:text-slate-400">
            Processed 100% locally in your browser — files never leave your device.
          </span>
        </label>
      </div>

      {files.length > 0 && (
        <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D]">
          {files.map((f, idx) => (
            <div key={`${f.name}-${idx}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="h-4 w-4 shrink-0 text-[#147D78]" />
                <span className="truncate font-medium text-[#17243B] dark:text-white">{f.name}</span>
                <span className="shrink-0 text-xs text-[#667085] tabular-nums">{Math.round(f.size / 1024)} KB</span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {allowMultiple && (
                  <>
                    <button
                      type="button"
                      onClick={() => moveFile(idx, -1)}
                      disabled={idx === 0}
                      className="rounded p-1.5 text-[#667085] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveFile(idx, 1)}
                      disabled={idx === files.length - 1}
                      className="rounded p-1.5 text-[#667085] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                  className="rounded p-1.5 text-[#667085] hover:text-red-600"
                  aria-label="Remove file"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Contextual Controls */}
      {(tool.id === 'split-pdf' || tool.id === 'organize-pdf') && (
        <div className="max-w-sm space-y-1.5">
          <label className="text-sm font-medium text-[#17243B] dark:text-white">
            Page order / range (e.g. 1-2, 4 or 3,1,2)
          </label>
          <input
            type="text"
            value={pageRange}
            onChange={(e) => setPageRange(e.target.value)}
            className="w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm tabular-nums"
          />
        </div>
      )}

      {tool.id === 'rotate-pdf' && (
        <div className="flex items-center gap-3">
          {[90, 180, 270].map((deg) => (
            <button
              key={deg}
              type="button"
              onClick={() => setRotation(deg)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                rotation === deg
                  ? 'bg-[#17243B] text-white dark:bg-[#147D78]'
                  : 'border border-[#E5E7EB] dark:border-slate-700 text-[#475467] dark:text-slate-300'
              }`}
            >
              Rotate {deg}°
            </button>
          ))}
        </div>
      )}

      {tool.id === 'add-pdf-watermark' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-[#17243B] dark:text-white">Watermark Text</label>
            <input
              type="text"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-[#17243B] dark:text-white">
              Opacity ({Math.round(watermarkOpacity * 100)}%)
            </label>
            <input
              type="range"
              min={0.05}
              max={0.6}
              step={0.05}
              value={watermarkOpacity}
              onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
              className="mt-3 w-full accent-[#147D78]"
            />
          </div>
        </div>
      )}

      {isImageInput && (
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-[#17243B] dark:text-white">Page Size:</span>
            {(['a4', 'letter'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setPageSize(sz)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium uppercase ${
                  pageSize === sz
                    ? 'bg-[#17243B] text-white dark:bg-[#147D78]'
                    : 'border border-[#E5E7EB] dark:border-slate-700 text-[#475467] dark:text-slate-300'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-[#475467] dark:text-slate-300">
            <input
              type="checkbox"
              checked={scanGrayscale}
              onChange={(e) => setScanGrayscale(e.target.checked)}
              className="accent-[#147D78]"
            />
            High-contrast document scan filter
          </label>
        </div>
      )}

      {tool.id === 'sign-pdf' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-[#17243B] dark:text-white">Draw your visual signature below</label>
            <button type="button" onClick={clearSignature} className="text-xs font-medium text-[#147D78] hover:underline">
              Clear signature
            </button>
          </div>
          <canvas
            ref={sigCanvasRef}
            width={420}
            height={140}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="w-full max-w-md touch-none rounded-lg border border-[#D0D5DD] bg-white cursor-crosshair"
          />
          <div className="flex items-center gap-3 text-sm">
            <label className="text-[#475467] dark:text-slate-300">Target page number:</label>
            <input
              type="number"
              min={1}
              value={signPage}
              onChange={(e) => setSignPage(Math.max(1, Number(e.target.value)))}
              className="w-20 rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-2.5 py-1 tabular-nums"
            />
          </div>
          <p className="text-xs text-[#667085] dark:text-slate-400">
            Visual electronic signatures embed your drawn image into the PDF page and are distinct from CA-verified cryptographic digital signatures.
          </p>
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
          onClick={process}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg bg-[#147D78] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F5C59] disabled:opacity-50 whitespace-nowrap"
        >
          {busy ? 'Processing…' : `Process ${tool.name}`}
        </button>
        <button
          type="button"
          onClick={() => {
            setFiles([]);
            setResultBlob(null);
            setResultInfo(null);
            setError(null);
          }}
          className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-[#475467] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          Reset
        </button>
      </div>

      {resultBlob && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#147D78]/30 bg-[#147D78]/5 p-5">
          <div>
            <p className="text-sm font-semibold text-[#17243B] dark:text-white">Ready to download</p>
            <p className="mt-0.5 text-xs text-[#475467] dark:text-slate-300">{resultInfo}</p>
          </div>
          <button
            type="button"
            onClick={() => downloadBlob(resultBlob.blob, resultBlob.filename)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#17243B] dark:bg-[#147D78] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>
      )}
    </div>
  );
}
