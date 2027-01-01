import { useState, useRef, useEffect } from 'react';
import { PDFDocument, rgb } from 'pdf-lib';
import { Download, Upload } from 'lucide-react';
import type { ToolDefinition } from '../../lib/types';

function downloadDataUrl(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const ID_PRESETS = {
  '1x1': { label: '1 × 1 inch', wIn: 1, hIn: 1 },
  '2x2': { label: '2 × 2 inch', wIn: 2, hIn: 2 },
  '35x45': { label: '35 × 45 mm (Passport)', wIn: 35 / 25.4, hIn: 45 / 25.4 },
  custom: { label: 'Custom (inches)', wIn: 1.5, hIn: 1.5 },
};

const SHEET_SIZES = {
  '4r': { label: '4R (4 × 6 in)', wIn: 6, hIn: 4 },
  a4: { label: 'A4 (210 × 297 mm)', wIn: 8.27, hIn: 11.69 },
  letter: { label: 'Letter (8.5 × 11 in)', wIn: 8.5, hIn: 11 },
};

export function ImageToolWorkspace({
  tool,
  onSuccess,
}: {
  tool: ToolDefinition;
  onSuccess: () => Promise<boolean>;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [images, setImages] = useState<HTMLImageElement[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultPdfBytes, setResultPdfBytes] = useState<Uint8Array | null>(null);
  const [resultMeta, setResultMeta] = useState<string | null>(null);

  // ID Picture options (hydrate from one-click ?preset=... links when present)
  const initialSearchParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const qsPreset = initialSearchParams?.get('preset');
  const resolvedInitPreset: keyof typeof ID_PRESETS =
    qsPreset === '1x1' || qsPreset === '2x2' || qsPreset === '35x45' || qsPreset === 'custom'
      ? qsPreset
      : tool.id === 'passport-photo-formatter'
        ? '35x45'
        : '2x2';
  const qsBg = initialSearchParams?.get('bg');
  const qsSheet = initialSearchParams?.get('sheet');
  const qsCopies = Number(initialSearchParams?.get('copies') || '');

  const [idPreset, setIdPreset] = useState<keyof typeof ID_PRESETS>(resolvedInitPreset);
  const [customW, setCustomW] = useState(1.5);
  const [customH, setCustomH] = useState(2);
  const [bgColor, setBgColor] = useState(qsBg && /^#[0-9a-fA-F]{6}$/.test(qsBg) ? qsBg : '#FFFFFF');
  const [nameTag, setNameTag] = useState(initialSearchParams?.get('nametag') || '');
  const [copies, setCopies] = useState(Number.isFinite(qsCopies) && qsCopies >= 1 && qsCopies <= 48 ? qsCopies : 4);
  const [sheetSize, setSheetSize] = useState<keyof typeof SHEET_SIZES>(
    qsSheet === 'a4' || qsSheet === '4r' || qsSheet === 'letter' ? qsSheet : '4r',
  );

  // Compressor / Resizer / Format
  const [quality, setQuality] = useState(0.8);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [targetWidth, setTargetWidth] = useState(1200);
  const [targetHeight, setTargetHeight] = useState(800);
  const [lockAspect, setLockAspect] = useState(true);

  // BG Remover / Signature Extractor
  const [threshold, setThreshold] = useState(tool.id === 'signature-extractor' ? 170 : 42);
  const [keyColor, setKeyColor] = useState('#FFFFFF');

  // Photo Enhancer
  const [brightness, setBrightness] = useState(105);
  const [contrast, setContrast] = useState(110);
  const [saturation, setSaturation] = useState(100);

  // Watermark
  const [watermarkText, setWatermarkText] = useState('The Idea Shelf');
  const [wmOpacity, setWmOpacity] = useState(0.35);

  // Poster Tiling
  const [tileCols, setTileCols] = useState(2);
  const [tileRows, setTileRows] = useState(2);
  const [tilePaper, setTilePaper] = useState<'a4' | 'letter'>('a4');

  // Face Blur
  const blurCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [blurBoxes, setBlurBoxes] = useState<Array<{ x: number; y: number; w: number; h: number }>>([]);

  useEffect(() => {
    if (tool.id === 'face-blur-tool' && images[0] && blurCanvasRef.current) {
      const canvas = blurCanvasRef.current;
      const img = images[0];
      const maxW = 560;
      const scale = Math.min(1, maxW / img.naturalWidth);
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      for (const box of blurBoxes) {
        const step = 12;
        for (let y = box.y; y < box.y + box.h; y += step) {
          for (let x = box.x; x < box.x + box.w; x += step) {
            const p = ctx.getImageData(Math.min(x, canvas.width - 1), Math.min(y, canvas.height - 1), 1, 1).data;
            ctx.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`;
            ctx.fillRect(x, y, step, step);
          }
        }
      }
    }
  }, [images, blurBoxes, tool.id]);

  const handleUpload = async (list: FileList | null) => {
    if (!list) return;
    setError(null);
    setResultUrl(null);
    setResultPdfBytes(null);
    setBlurBoxes([]);
    const arr = Array.from(list);
    setFiles(arr);
    try {
      const loaded = await Promise.all(arr.map(loadImage));
      setImages(loaded);
      if (loaded[0]) {
        setTargetWidth(loaded[0].naturalWidth);
        setTargetHeight(loaded[0].naturalHeight);
      }
    } catch {
      setError('Could not load selected image file.');
    }
  };

  const handleBlurClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = blurCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    setBlurBoxes((prev) => [...prev, { x: Math.max(0, x - 35), y: Math.max(0, y - 35), w: 70, h: 70 }]);
  };

  const runProcess = async () => {
    if (images.length === 0) {
      setError('Please upload an image first.');
      return;
    }
    setError(null);
    setResultUrl(null);
    setResultPdfBytes(null);

    try {
      const img = images[0];

      if (tool.id === 'id-picture-maker' || tool.id === 'passport-photo-formatter') {
        const dpi = 300;
        const preset = ID_PRESETS[idPreset];
        const wIn = idPreset === 'custom' ? Math.max(0.5, customW) : preset.wIn;
        const hIn = idPreset === 'custom' ? Math.max(0.5, customH) : preset.hIn;
        const cellW = Math.round(wIn * dpi);
        const cellH = Math.round(hIn * dpi);
        const sheet = SHEET_SIZES[sheetSize];
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(sheet.wIn * dpi);
        canvas.height = Math.round(sheet.hIn * dpi);
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const pad = Math.round(0.12 * dpi);
        const cols = Math.max(1, Math.floor((canvas.width - pad) / (cellW + pad)));
        let placed = 0;

        for (let i = 0; i < copies; i++) {
          const r = Math.floor(i / cols);
          const c = i % cols;
          const x = pad + c * (cellW + pad);
          const y = pad + r * (cellH + pad);
          if (y + cellH > canvas.height - pad / 2) break;

          // Fill ID background color
          ctx.fillStyle = bgColor;
          ctx.fillRect(x, y, cellW, cellH);

          // Center-crop photo
          const targetRatio = cellW / cellH;
          const imgRatio = img.naturalWidth / img.naturalHeight;
          let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
          if (imgRatio > targetRatio) {
            sw = img.naturalHeight * targetRatio;
            sx = (img.naturalWidth - sw) / 2;
          } else {
            sh = img.naturalWidth / targetRatio;
            sy = (img.naturalHeight - sh) / 2;
          }
          const tagH = nameTag.trim() ? Math.round(cellH * 0.14) : 0;
          ctx.drawImage(img, sx, sy, sw, sh, x, y, cellW, cellH - tagH);

          if (nameTag.trim()) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(x, y + cellH - tagH, cellW, tagH);
            ctx.fillStyle = '#17243B';
            ctx.font = `600 ${Math.round(tagH * 0.42)}px Manrope, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(nameTag.toUpperCase(), x + cellW / 2, y + cellH - tagH / 2);
          }

          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, cellW, cellH);
          placed += 1;
        }

        const pngUrl = canvas.toDataURL('image/png');
        const pdfDoc = await PDFDocument.create();
        const ptW = sheet.wIn * 72;
        const ptH = sheet.hIn * 72;
        const page = pdfDoc.addPage([ptW, ptH]);
        const embedded = await pdfDoc.embedPng(pngUrl);
        page.drawImage(embedded, { x: 0, y: 0, width: ptW, height: ptH });
        const pdfBytes = await pdfDoc.save();

        const allowed = await onSuccess();
        if (!allowed) return;
        setResultUrl(pngUrl);
        setResultPdfBytes(pdfBytes);
        setResultMeta(`300 DPI print sheet ready (${sheet.label}) with ${placed} copies of ${wIn.toFixed(2)}×${hIn.toFixed(2)} in.`);
        return;
      }

      if (tool.id === 'poster-tiling-tool') {
        const pdfDoc = await PDFDocument.create();
        const pageDims: [number, number] = tilePaper === 'a4' ? [595.28, 841.89] : [612, 792];
        const margin = 28;
        const tileW = img.naturalWidth / tileCols;
        const tileH = img.naturalHeight / tileRows;

        for (let r = 0; r < tileRows; r++) {
          for (let c = 0; c < tileCols; c++) {
            const tileCanvas = document.createElement('canvas');
            tileCanvas.width = Math.ceil(tileW);
            tileCanvas.height = Math.ceil(tileH);
            const tCtx = tileCanvas.getContext('2d')!;
            tCtx.fillStyle = '#FFFFFF';
            tCtx.fillRect(0, 0, tileCanvas.width, tileCanvas.height);
            tCtx.drawImage(img, c * tileW, r * tileH, tileW, tileH, 0, 0, tileCanvas.width, tileCanvas.height);
            const pngUrl = tileCanvas.toDataURL('image/png');
            const embedded = await pdfDoc.embedPng(pngUrl);
            const page = pdfDoc.addPage(pageDims);
            const maxW = pageDims[0] - margin * 2;
            const maxH = pageDims[1] - margin * 2;
            const s = Math.min(maxW / embedded.width, maxH / embedded.height);
            const w = embedded.width * s;
            const h = embedded.height * s;
            const x = (pageDims[0] - w) / 2;
            const y = (pageDims[1] - h) / 2;
            page.drawImage(embedded, { x, y, width: w, height: h });
            // Cutting guides
            page.drawRectangle({ x, y, width: w, height: h, borderColor: rgb(0.55, 0.58, 0.63), borderWidth: 0.5, borderDashArray: [4, 4] });
            page.drawText(`Tile Row ${r + 1}, Col ${c + 1} (${tilePaper.toUpperCase()})`, { x: margin, y: 12, size: 8, color: rgb(0.4, 0.45, 0.52) });
          }
        }
        const pdfBytes = await pdfDoc.save();
        const allowed = await onSuccess();
        if (!allowed) return;
        setResultPdfBytes(pdfBytes);
        setResultMeta(`Created ${tileCols * tileRows}-page tiled poster PDF with cutting guides.`);
        return;
      }

      if (tool.id === 'face-blur-tool' && blurCanvasRef.current) {
        const url = blurCanvasRef.current.toDataURL('image/png');
        const allowed = await onSuccess();
        if (!allowed) return;
        setResultUrl(url);
        setResultMeta(`Applied ${blurBoxes.length} redaction blur region(s) locally.`);
        return;
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;

      if (tool.id === 'photo-collage-maker') {
        const count = Math.min(4, images.length);
        const size = 1200;
        canvas.width = size;
        canvas.height = count <= 2 ? size / 2 : size;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const gap = 12;
        if (count === 1) {
          ctx.drawImage(images[0], gap, gap, size - gap * 2, canvas.height - gap * 2);
        } else if (count === 2) {
          const cw = (size - gap * 3) / 2;
          const ch = canvas.height - gap * 2;
          ctx.drawImage(images[0], gap, gap, cw, ch);
          ctx.drawImage(images[1], gap * 2 + cw, gap, cw, ch);
        } else {
          const cw = (size - gap * 3) / 2;
          const ch = (size - gap * 3) / 2;
          for (let i = 0; i < count; i++) {
            const x = gap + (i % 2) * (cw + gap);
            const y = gap + Math.floor(i / 2) * (ch + gap);
            ctx.drawImage(images[i], x, y, cw, ch);
          }
        }
        const url = canvas.toDataURL('image/png');
        const allowed = await onSuccess();
        if (!allowed) return;
        setResultUrl(url);
        setResultMeta(`Collage created from ${count} image(s) (${canvas.width}×${canvas.height} px).`);
        return;
      }

      if (tool.id === 'product-photo-editor') {
        canvas.width = 1080;
        canvas.height = 1080;
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, 1080, 1080);
        const pad = 90;
        const s = Math.min((1080 - pad * 2) / img.naturalWidth, (1080 - pad * 2) / img.naturalHeight);
        const w = img.naturalWidth * s;
        const h = img.naturalHeight * s;
        ctx.drawImage(img, (1080 - w) / 2, (1080 - h) / 2, w, h);
        const url = canvas.toDataURL('image/png');
        const allowed = await onSuccess();
        if (!allowed) return;
        setResultUrl(url);
        setResultMeta('Centered 1080×1080 marketplace canvas ready.');
        return;
      }

      if (tool.id === 'image-resizer') {
        canvas.width = Math.max(16, Math.round(targetWidth));
        canvas.height = Math.max(16, Math.round(targetHeight));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      } else {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        if (tool.id === 'photo-enhancer') {
          ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
        }
        ctx.drawImage(img, 0, 0);
        ctx.filter = 'none';
      }

      if (tool.id === 'signature-extractor') {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (lum >= threshold) {
            d[i + 3] = 0;
          } else {
            d[i] = 23;
            d[i + 1] = 36;
            d[i + 2] = 59;
            d[i + 3] = 255;
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }

      if (tool.id === 'background-remover') {
        const hex = keyColor.replace('#', '');
        const kr = parseInt(hex.slice(0, 2), 16) || 255;
        const kg = parseInt(hex.slice(2, 4), 16) || 255;
        const kb = parseInt(hex.slice(4, 6), 16) || 255;
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const dist = Math.hypot(d[i] - kr, d[i + 1] - kg, d[i + 2] - kb);
          if (dist < threshold) d[i + 3] = 0;
        }
        ctx.putImageData(imgData, 0, 0);
      }

      if (tool.id === 'image-watermark-tool') {
        ctx.save();
        ctx.globalAlpha = wmOpacity;
        ctx.fillStyle = '#FFFFFF';
        const fontSize = Math.max(24, Math.round(canvas.width * 0.055));
        ctx.font = `700 ${fontSize}px Manrope, sans-serif`;
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((-24 * Math.PI) / 180);
        ctx.textAlign = 'center';
        ctx.fillText(watermarkText || 'WATERMARK', 0, 0);
        ctx.restore();
      }

      const useFormat =
        tool.id === 'signature-extractor' || tool.id === 'background-remover' ? 'image/png' : format;
      const url = canvas.toDataURL(useFormat, quality);
      const allowed = await onSuccess();
      if (!allowed) return;
      setResultUrl(url);
      const approxKb = Math.round((url.length * 0.75) / 1024);
      const origKb = Math.round((files[0]?.size || 0) / 1024);
      setResultMeta(
        `${canvas.width}×${canvas.height} px · ${useFormat.split('/')[1].toUpperCase()} · ~${approxKb} KB${origKb ? ` (from ${origKb} KB)` : ''}`,
      );
    } catch {
      setError('Failed to process image locally. Try another JPG, PNG, or WebP file.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-md border border-dashed border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#18181B] p-7 text-center">
        <input
          id="img-tool-input"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple={tool.id === 'photo-collage-maker'}
          onChange={(e) => handleUpload(e.target.files)}
          className="hidden"
        />
        <label htmlFor="img-tool-input" className="inline-flex cursor-pointer flex-col items-center gap-2 text-sm">
          <Upload className="h-6 w-6 text-accent-ink" />
          <span className="font-semibold text-[#111827] dark:text-white">
            {files.length > 0 ? `${files.length} image(s) loaded — click to replace` : 'Upload photo (JPG, PNG, or WebP)'}
          </span>
          <span className="text-xs text-[#6B7280] dark:text-gray-400">
            Local browser processing — no images are stored on our servers.
          </span>
        </label>
      </div>

      {(tool.id === 'id-picture-maker' || tool.id === 'passport-photo-formatter') && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="text-sm font-medium text-[#111827] dark:text-white">Photo Size</label>
            <select
              value={idPreset}
              onChange={(e) => setIdPreset(e.target.value as keyof typeof ID_PRESETS)}
              className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
            >
              {Object.entries(ID_PRESETS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-[#111827] dark:text-white">Print Sheet Layout</label>
            <select
              value={sheetSize}
              onChange={(e) => setSheetSize(e.target.value as keyof typeof SHEET_SIZES)}
              className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
            >
              {Object.entries(SHEET_SIZES).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-[#111827] dark:text-white">Copies</label>
            <input
              type="number"
              min={1}
              max={24}
              value={copies}
              onChange={(e) => setCopies(Math.max(1, Math.min(24, Number(e.target.value))))}
              className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          {idPreset === 'custom' && (
            <>
              <div>
                <label className="text-sm font-medium">Custom Width (in)</label>
                <input type="number" step="0.1" value={customW} onChange={(e) => setCustomW(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm tabular-nums" />
              </div>
              <div>
                <label className="text-sm font-medium">Custom Height (in)</label>
                <input type="number" step="0.1" value={customH} onChange={(e) => setCustomH(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm tabular-nums" />
              </div>
            </>
          )}
          <div>
            <label className="text-sm font-medium text-[#111827] dark:text-white">Background Color</label>
            <div className="mt-1 flex items-center gap-2">
              {['#FFFFFF', '#2563EB', '#1D4ED8', '#E5E7EB'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setBgColor(c)}
                  className={`h-8 w-8 rounded-md border ${bgColor === c ? 'ring-2 ring-accent-ink' : 'border-gray-300'}`}
                  style={{ backgroundColor: c }}
                  aria-label={`Color ${c}`}
                />
              ))}
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-8 w-10 cursor-pointer rounded" />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="text-sm font-medium text-[#111827] dark:text-white">Optional Name Tag</label>
            <input
              type="text"
              placeholder="e.g. DELA CRUZ, JUAN"
              value={nameTag}
              onChange={(e) => setNameTag(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
            />
          </div>
        </div>
      )}

      {(tool.id === 'image-compressor' || tool.id === 'image-format-converter') && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-[#111827] dark:text-white">Output Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as 'image/jpeg' | 'image/png' | 'image/webp')}
              className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm"
            >
              <option value="image/jpeg">JPG</option>
              <option value="image/webp">WebP (Smallest)</option>
              <option value="image/png">PNG (Lossless)</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-[#111827] dark:text-white">Quality ({Math.round(quality * 100)}%)</label>
            <input type="range" min={0.1} max={1} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="mt-3 w-full accent-accent-ink" />
          </div>
        </div>
      )}

      {tool.id === 'image-resizer' && (
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="text-sm font-medium">Width (px)</label>
            <input
              type="number"
              value={targetWidth}
              onChange={(e) => {
                const w = Number(e.target.value);
                setTargetWidth(w);
                if (lockAspect && images[0]) setTargetHeight(Math.round((w * images[0].naturalHeight) / images[0].naturalWidth));
              }}
              className="mt-1 w-32 rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Height (px)</label>
            <input
              type="number"
              value={targetHeight}
              onChange={(e) => setTargetHeight(Number(e.target.value))}
              className="mt-1 w-32 rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input type="checkbox" checked={lockAspect} onChange={(e) => setLockAspect(e.target.checked)} className="accent-accent-ink" />
            Lock aspect ratio
          </label>
        </div>
      )}

      {(tool.id === 'signature-extractor' || tool.id === 'background-remover') && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-[#111827] dark:text-white">
              {tool.id === 'signature-extractor' ? `Paper Brightness Threshold (${threshold})` : `Color Tolerance (${threshold})`}
            </label>
            <input
              type="range"
              min={tool.id === 'signature-extractor' ? 80 : 10}
              max={tool.id === 'signature-extractor' ? 240 : 160}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="mt-3 w-full accent-accent-ink"
            />
          </div>
          {tool.id === 'background-remover' && (
            <div>
              <label className="text-sm font-medium text-[#111827] dark:text-white">Background Color to Remove</label>
              <div className="mt-1 flex items-center gap-2">
                <input type="color" value={keyColor} onChange={(e) => setKeyColor(e.target.value)} className="h-9 w-12 rounded" />
                <span className="text-xs font-mono text-[#6B7280]">{keyColor}</span>
              </div>
              <p className="mt-1 text-xs text-[#6B7280]">Works best on solid/studio backgrounds.</p>
            </div>
          )}
        </div>
      )}

      {tool.id === 'photo-enhancer' && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="text-sm font-medium">Brightness ({brightness}%)</label>
            <input type="range" min={50} max={180} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="mt-2 w-full accent-accent-ink" />
          </div>
          <div>
            <label className="text-sm font-medium">Contrast ({contrast}%)</label>
            <input type="range" min={50} max={180} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="mt-2 w-full accent-accent-ink" />
          </div>
          <div>
            <label className="text-sm font-medium">Saturation ({saturation}%)</label>
            <input type="range" min={0} max={200} value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} className="mt-2 w-full accent-accent-ink" />
          </div>
        </div>
      )}

      {tool.id === 'image-watermark-tool' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Watermark Text</label>
            <input type="text" value={watermarkText} onChange={(e) => setWatermarkText(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium">Opacity ({Math.round(wmOpacity * 100)}%)</label>
            <input type="range" min={0.1} max={0.9} step={0.05} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="mt-3 w-full accent-accent-ink" />
          </div>
        </div>
      )}

      {tool.id === 'poster-tiling-tool' && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="text-sm font-medium">Columns</label>
            <input type="number" min={1} max={6} value={tileCols} onChange={(e) => setTileCols(Math.max(1, Math.min(6, Number(e.target.value))))} className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="text-sm font-medium">Rows</label>
            <input type="number" min={1} max={6} value={tileRows} onChange={(e) => setTileRows(Math.max(1, Math.min(6, Number(e.target.value))))} className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="text-sm font-medium">Paper Size</label>
            <select value={tilePaper} onChange={(e) => setTilePaper(e.target.value as 'a4' | 'letter')} className="mt-1 w-full rounded-lg border border-[#D4D4D8] dark:border-gray-700 bg-white dark:bg-[#09090B] px-3 py-2 text-sm">
              <option value="a4">A4</option>
              <option value="letter">Letter</option>
            </select>
          </div>
        </div>
      )}

      {tool.id === 'face-blur-tool' && images[0] && (
        <div className="space-y-2">
          <p className="text-xs text-[#6B7280]">Click anywhere on the image below to pixelate/blur sensitive areas.</p>
          <canvas ref={blurCanvasRef} onClick={handleBlurClick} className="max-w-full cursor-crosshair rounded-lg border border-[#E5E7EB]" />
          {blurBoxes.length > 0 && (
            <button type="button" onClick={() => setBlurBoxes([])} className="text-xs font-medium text-accent-ink hover:underline">
              Clear blur regions
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-200">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={runProcess}
          className="rounded-lg bg-accent-fill px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-fill-hover whitespace-nowrap"
        >
          Generate Output
        </button>
        <button
          type="button"
          onClick={() => {
            setFiles([]);
            setImages([]);
            setResultUrl(null);
            setResultPdfBytes(null);
            setResultMeta(null);
            setBlurBoxes([]);
          }}
          className="rounded-lg border border-[#E5E7EB] dark:border-gray-700 px-4 py-2.5 text-sm font-medium text-[#6B7280] dark:text-gray-300"
        >
          Reset
        </button>
      </div>

      {(resultUrl || resultPdfBytes) && (
        <div className="space-y-4 rounded-md border border-line-hover bg-[#F4F4F5] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#111827] dark:text-white">Result ready</p>
              <p className="text-xs text-[#6B7280] dark:text-gray-300">{resultMeta}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {resultUrl && (
                <button
                  type="button"
                  onClick={() => downloadDataUrl(resultUrl, `${tool.slug}.${tool.id === 'image-compressor' || tool.id === 'image-format-converter' ? format.split('/')[1] : 'png'}`)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#111827] dark:bg-accent-fill px-4 py-2 text-sm font-semibold text-white"
                >
                  <Download className="h-4 w-4" />
                  Download Image
                </button>
              )}
              {resultPdfBytes && (
                <button
                  type="button"
                  onClick={() => {
                    const ab = resultPdfBytes.buffer.slice(resultPdfBytes.byteOffset, resultPdfBytes.byteOffset + resultPdfBytes.byteLength) as ArrayBuffer;
                    const blob = new Blob([ab], { type: 'application/pdf' });
                    downloadDataUrl(URL.createObjectURL(blob), `${tool.slug}-print.pdf`);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#111827] dark:border-gray-500 px-4 py-2 text-sm font-semibold text-[#111827] dark:text-white"
                >
                  <Download className="h-4 w-4" />
                  Download Print PDF
                </button>
              )}
            </div>
          </div>
          {resultUrl && (
            <div className="overflow-hidden rounded-lg border border-[#E5E7EB] dark:border-gray-700 bg-white p-3">
              <img src={resultUrl} alt={`${tool.name} preview`} className="mx-auto max-h-96 object-contain" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
