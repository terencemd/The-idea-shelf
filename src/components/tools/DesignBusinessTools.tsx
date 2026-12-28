import { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import ExcelJS from 'exceljs';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Copy, Download, Plus, RefreshCw, Search, Trash2, Volume2 } from 'lucide-react';
import type { ToolDefinition } from '../../lib/types';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DesignBusinessWorkspace({
  tool,
  onSuccess,
}: {
  tool: ToolDefinition;
  onSuccess: () => Promise<boolean>;
}) {
  // General text state
  const [text, setText] = useState('https://theideashelf.ph');
  const [copied, setCopied] = useState(false);

  // QR Code
  const [qrColor, setQrColor] = useState('#17243B');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  // Barcode
  const barcodeRef = useRef<SVGSVGElement | null>(null);
  const [barcodeFormat, setBarcodeFormat] = useState('CODE128');

  // Password Generator (strictly local Web Crypto)
  const [pwLen, setPwLen] = useState(16);
  const [pwUpper, setPwUpper] = useState(true);
  const [pwNums, setPwNums] = useState(true);
  const [pwSyms, setPwSyms] = useState(true);
  const [password, setPassword] = useState('');

  // Random Name Picker
  const [namesList, setNamesList] = useState('Maria\nJuan\nSofia\nLiam\nAndrea');
  const [pickedName, setPickedName] = useState<string | null>(null);

  // Color Palette
  const [palette, setPalette] = useState<string[]>(['#17243B', '#147D78', '#FAF9F6', '#E9A84A', '#667085']);

  // APA Citation
  const [apaAuthor, setApaAuthor] = useState('Dela Cruz, J.');
  const [apaYear, setApaYear] = useState('2025');
  const [apaTitle, setApaTitle] = useState('Digital Productivity Workflows in Small Teams');
  const [apaSource, setApaSource] = useState('Journal of Applied Technology');

  // Crossref Reference Checker
  const [xrefQuery, setXrefQuery] = useState('');
  const [xrefBusy, setXrefBusy] = useState(false);
  const [xrefResults, setXrefResults] = useState<Array<{ DOI?: string; title?: string[]; author?: Array<{ given?: string; family?: string }>; 'container-title'?: string[]; issued?: { 'date-parts'?: number[][] } }>>([]);
  const [xrefError, setXrefError] = useState<string | null>(null);

  // Invoice / Quotation / Payslip PDF
  const [docFrom, setDocFrom] = useState('Your Business Name');
  const [docTo, setDocTo] = useState('Client / Employee Name');
  const [docRef, setDocRef] = useState('DOC-2026-001');
  const [lineItems, setLineItems] = useState([
    { desc: 'Professional Service / Basic Salary', qty: 1, price: 15000 },
  ]);

  // Certificate / Business Card / Invitation
  const [cardTitle, setCardTitle] = useState(tool.id === 'certificate-template-maker' ? 'Certificate of Completion' : tool.id === 'invitation-maker' ? 'You Are Invited' : 'Alex Santos');
  const [cardSub, setCardSub] = useState(tool.id === 'certificate-template-maker' ? 'This certifies that' : 'Founder & Designer');
  const [cardBody, setCardBody] = useState(tool.id === 'certificate-template-maker' ? 'Juan Dela Cruz' : 'hello@example.com · +63 900 000 0000');

  useEffect(() => {
    if (tool.id === 'qr-code-generator' && text.trim()) {
      QRCode.toDataURL(text.trim(), { width: 320, margin: 2, color: { dark: qrColor, light: '#FFFFFF' } })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl(null));
    }
  }, [tool.id, text, qrColor]);

  useEffect(() => {
    if (tool.id === 'barcode-generator' && barcodeRef.current && text.trim()) {
      try {
        JsBarcode(barcodeRef.current, text.trim(), { format: barcodeFormat, lineColor: '#17243B', width: 2, height: 64, displayValue: true });
      } catch {
        // Invalid characters for EAN13/UPC handled silently until valid
      }
    }
  }, [tool.id, text, barcodeFormat]);

  const genPassword = () => {
    let chars = 'abcdefghijklmnopqrstuvwxyz';
    if (pwUpper) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (pwNums) chars += '0123456789';
    if (pwSyms) chars += '!@#$%^&*()-_=+[]{}';
    const arr = new Uint32Array(pwLen);
    crypto.getRandomValues(arr);
    let out = '';
    for (let i = 0; i < pwLen; i++) out += chars[arr[i] % chars.length];
    setPassword(out);
  };

  useEffect(() => {
    if (tool.id === 'password-generator' && !password) genPassword();
  }, [tool.id]);

  const copyText = (val: string) => {
    navigator.clipboard.writeText(val).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // WORD COUNTER
  if (tool.id === 'word-counter') {
    const activeText = text === 'https://theideashelf.ph' ? '' : text;
    const words = activeText.trim() ? activeText.trim().split(/\s+/).length : 0;
    const chars = activeText.length;
    const sentences = activeText.trim() ? activeText.split(/[.!?]+/).filter((s) => s.trim()).length : 0;
    const paragraphs = activeText.trim() ? activeText.split(/\n+/).filter((s) => s.trim()).length : 0;
    const readMin = Math.max(1, Math.ceil(words / 220));
    return (
      <div className="space-y-4">
        <textarea rows={7} value={activeText} onChange={(e) => setText(e.target.value)} placeholder="Paste or type your text here…" className="w-full rounded-xl border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-4 text-sm leading-relaxed" />
        <div className="grid grid-cols-2 gap-4 border-t border-[#E5E7EB] dark:border-slate-800 pt-4 sm:grid-cols-5">
          {[['Words', words], ['Characters', chars], ['Sentences', sentences], ['Paragraphs', paragraphs], ['Read Time', words ? `~${readMin} min` : '0 min']].map(([k, v]) => (
            <div key={String(k)}>
              <p className="text-xs text-[#667085]">{k}</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#17243B] dark:text-white tabular-nums">{v}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // TEXT TO SPEECH (Browser SpeechSynthesis)
  if (tool.id === 'text-to-speech') {
    const activeText = text === 'https://theideashelf.ph' ? '' : text;
    const speak = () => {
      if (!('speechSynthesis' in window) || !activeText.trim()) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(activeText);
      window.speechSynthesis.speak(u);
    };
    return (
      <div className="space-y-4">
        <textarea rows={5} value={activeText} onChange={(e) => setText(e.target.value)} placeholder="Enter text to listen aloud…" className="w-full rounded-xl border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-4 text-sm" />
        <div className="flex gap-2">
          <button type="button" onClick={speak} className="inline-flex items-center gap-2 rounded-lg bg-[#147D78] px-4 py-2 text-sm font-semibold text-white"><Volume2 className="h-4 w-4" /> Speak</button>
          <button type="button" onClick={() => window.speechSynthesis?.cancel()} className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-4 py-2 text-sm">Stop</button>
        </div>
      </div>
    );
  }

  // TEXT CASE CONVERTER
  if (tool.id === 'text-case-converter') {
    const src = text === 'https://theideashelf.ph' ? '' : text;
    const toTitle = (s: string) => s.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
    const toCamel = (s: string) => s.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, (_, c: string) => c.toUpperCase());
    return (
      <div className="space-y-4">
        <textarea rows={5} value={src} onChange={(e) => setText(e.target.value)} placeholder="Type or paste text to transform…" className="w-full rounded-xl border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-4 text-sm" />
        <div className="flex flex-wrap gap-2">
          {[
            ['UPPERCASE', () => setText(src.toUpperCase())],
            ['lowercase', () => setText(src.toLowerCase())],
            ['Title Case', () => setText(toTitle(src))],
            ['camelCase', () => setText(toCamel(src))],
            ['kebab-case', () => setText(src.toLowerCase().trim().replace(/\s+/g, '-'))],
          ].map(([label, fn]) => (
            <button key={String(label)} type="button" onClick={fn as () => void} className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-3.5 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800">{label as string}</button>
          ))}
          <button type="button" onClick={() => copyText(src)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#147D78] px-3.5 py-2 text-sm font-semibold text-white"><Copy className="h-4 w-4" />{copied ? 'Copied' : 'Copy'}</button>
        </div>
      </div>
    );
  }

  // PASSWORD GENERATOR
  if (tool.id === 'password-generator') {
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-4">
          <code className="min-w-0 flex-1 break-all font-mono text-lg text-[#17243B] dark:text-white">{password}</code>
          <button type="button" onClick={genPassword} className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 p-2 hover:bg-slate-50 dark:hover:bg-slate-800" aria-label="Regenerate"><RefreshCw className="h-4 w-4" /></button>
          <button type="button" onClick={() => copyText(password)} className="rounded-lg bg-[#147D78] px-3.5 py-2 text-sm font-semibold text-white whitespace-nowrap">{copied ? 'Copied' : 'Copy'}</button>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <label className="flex items-center gap-2">Length: <strong className="tabular-nums">{pwLen}</strong> <input type="range" min={8} max={48} value={pwLen} onChange={(e) => setPwLen(Number(e.target.value))} className="accent-[#147D78]" /></label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={pwUpper} onChange={(e) => setPwUpper(e.target.checked)} className="accent-[#147D78]" /> Uppercase</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={pwNums} onChange={(e) => setPwNums(e.target.checked)} className="accent-[#147D78]" /> Numbers</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={pwSyms} onChange={(e) => setPwSyms(e.target.checked)} className="accent-[#147D78]" /> Symbols</label>
        </div>
        <p className="text-xs text-[#667085]">Generated locally using browser Web Crypto randomness. Passwords are never transmitted or stored.</p>
      </div>
    );
  }

  // RANDOM NAME PICKER
  if (tool.id === 'random-name-picker') {
    const draw = () => {
      const items = namesList.split('\n').map((s) => s.trim()).filter(Boolean);
      if (!items.length) return;
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      setPickedName(items[buf[0] % items.length]);
    };
    return (
      <div className="space-y-4">
        <textarea rows={6} value={namesList} onChange={(e) => setNamesList(e.target.value)} className="w-full rounded-xl border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-4 text-sm" placeholder="Enter one name per line…" />
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" onClick={draw} className="rounded-lg bg-[#147D78] px-5 py-2.5 text-sm font-semibold text-white">Pick Random Name</button>
          {pickedName && <p className="font-serif text-2xl font-semibold text-[#17243B] dark:text-white">Selected: {pickedName}</p>}
        </div>
      </div>
    );
  }

  // QR CODE GENERATOR
  if (tool.id === 'qr-code-generator') {
    return (
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div><label className="text-sm font-medium">URL, Text, or Contact Info</label><textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-3 text-sm" /></div>
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium">QR Color</label>
            <input type="color" value={qrColor} onChange={(e) => setQrColor(e.target.value)} className="h-9 w-12 rounded" />
          </div>
          {qrDataUrl && (
            <button type="button" onClick={() => { const a = document.createElement('a'); a.href = qrDataUrl; a.download = 'idea-shelf-qr.png'; a.click(); }} className="inline-flex items-center gap-2 rounded-lg bg-[#147D78] px-4 py-2.5 text-sm font-semibold text-white"><Download className="h-4 w-4" /> Download PNG</button>
          )}
        </div>
        <div className="flex items-center justify-center rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white p-6">
          {qrDataUrl ? <img src={qrDataUrl} alt="Generated QR code" className="h-56 w-56" /> : <span className="text-sm text-[#667085]">Enter text to generate QR</span>}
        </div>
      </div>
    );
  }

  // BARCODE GENERATOR
  if (tool.id === 'barcode-generator') {
    const dlSvg = () => {
      if (!barcodeRef.current) return;
      const svgStr = new XMLSerializer().serializeToString(barcodeRef.current);
      triggerDownload(new Blob([svgStr], { type: 'image/svg+xml' }), 'barcode.svg');
    };
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="text-sm font-medium">Value / SKU</label><input value={text === 'https://theideashelf.ph' ? 'TIS-2026-001' : text} onChange={(e) => setText(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 font-mono text-sm" /></div>
          <div><label className="text-sm font-medium">Format</label><select value={barcodeFormat} onChange={(e) => setBarcodeFormat(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm"><option value="CODE128">CODE128</option><option value="CODE39">CODE39</option><option value="EAN13">EAN13 (12-13 digits)</option></select></div>
        </div>
        <div className="flex items-center justify-center rounded-xl border border-[#E5E7EB] bg-white p-6"><svg ref={barcodeRef} /></div>
        <button type="button" onClick={dlSvg} className="inline-flex items-center gap-2 rounded-lg bg-[#147D78] px-4 py-2 text-sm font-semibold text-white"><Download className="h-4 w-4" /> Download SVG</button>
      </div>
    );
  }

  // COLOR PALETTE
  if (tool.id === 'color-palette-generator') {
    const randomize = () => {
      const hue = Math.floor(Math.random() * 360);
      const hslToHex = (h: number, s: number, l: number) => {
        const a = (s * Math.min(l, 1 - l)) / 100;
        const f = (n: number) => {
          const k = (n + h / 30) % 12;
          const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
          return Math.round(255 * color).toString(16).padStart(2, '0');
        };
        return `#${f(0)}${f(8)}${f(4)}`;
      };
      setPalette([hslToHex(hue, 45, 0.18), hslToHex((hue + 18) % 360, 58, 0.34), '#FAF9F6', hslToHex((hue + 185) % 360, 68, 0.56), hslToHex(hue, 18, 0.46)]);
    };
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-5 gap-3">
          {palette.map((hex, i) => (
            <button key={i} type="button" onClick={() => copyText(hex)} className="group flex flex-col items-start text-left">
              <div className="h-28 w-full rounded-lg border border-black/10" style={{ backgroundColor: hex }} />
              <span className="mt-2 font-mono text-xs font-medium text-[#17243B] dark:text-white">{hex}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={randomize} className="rounded-lg bg-[#147D78] px-4 py-2 text-sm font-semibold text-white">Generate Harmony</button>
          <button type="button" onClick={() => copyText(palette.join(', '))} className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-4 py-2 text-sm">{copied ? 'Copied!' : 'Copy All HEX'}</button>
        </div>
      </div>
    );
  }

  // FONT PAIRING
  if (tool.id === 'font-pairing-tool') {
    const pairs = [
      { name: 'Editorial Authority', display: 'Fraunces', body: 'Manrope' },
      { name: 'Modern Product', display: 'Manrope', body: 'Manrope' },
      { name: 'Classic Monograph', display: 'Georgia', body: 'IBM Plex Mono' },
    ];
    return (
      <div className="space-y-5">
        {pairs.map((p) => (
          <div key={p.name} className="border-b border-[#E5E7EB] dark:border-slate-800 pb-5">
            <p className="text-xs text-[#667085]">{p.name} · {p.display} + {p.body}</p>
            <h4 className="mt-2 text-2xl font-semibold text-[#17243B] dark:text-white" style={{ fontFamily: p.display }}>Useful tools, thoughtfully organized.</h4>
            <p className="mt-1.5 text-sm text-[#475467] dark:text-slate-300" style={{ fontFamily: p.body }}>Readable body prose designed for comfortable long-form guides, invoices, and documentation.</p>
          </div>
        ))}
      </div>
    );
  }

  // APA CITATION GENERATOR
  if (tool.id === 'apa-citation-generator') {
    const citation = `${apaAuthor} (${apaYear}). ${apaTitle}. ${apaSource}.`;
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="text-sm font-medium">Author(s)</label><input value={apaAuthor} onChange={(e) => setApaAuthor(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm" /></div>
          <div><label className="text-sm font-medium">Year</label><input value={apaYear} onChange={(e) => setApaYear(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm" /></div>
          <div className="sm:col-span-2"><label className="text-sm font-medium">Title</label><input value={apaTitle} onChange={(e) => setApaTitle(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm" /></div>
          <div className="sm:col-span-2"><label className="text-sm font-medium">Journal / Publisher / Site</label><input value={apaSource} onChange={(e) => setApaSource(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm" /></div>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#0E1522] p-4 text-sm">{citation}</div>
        <button type="button" onClick={() => copyText(citation)} className="rounded-lg bg-[#147D78] px-4 py-2 text-sm font-semibold text-white">{copied ? 'Copied' : 'Copy APA 7 Citation'}</button>
      </div>
    );
  }

  // CROSSREF REFERENCE CHECKER (REAL LIVE API)
  if (tool.id === 'reference-checker') {
    const checkCrossref = async () => {
      if (!xrefQuery.trim()) return;
      setXrefBusy(true);
      setXrefError(null);
      setXrefResults([]);
      try {
        const res = await fetch(`/api/tools/reference-check?q=${encodeURIComponent(xrefQuery.trim())}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'No results found.');
        setXrefResults(data.results || []);
      } catch (err) {
        setXrefError(err instanceof Error ? err.message : 'Unable to reach Crossref.');
      } finally {
        setXrefBusy(false);
      }
    };
    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          <input value={xrefQuery} onChange={(e) => setXrefQuery(e.target.value)} placeholder="Enter DOI (e.g. 10.1038/nature12373) or article title…" className="flex-1 rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2.5 text-sm" />
          <button type="button" onClick={checkCrossref} disabled={xrefBusy} className="inline-flex items-center gap-2 rounded-lg bg-[#147D78] px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap"><Search className="h-4 w-4" />{xrefBusy ? 'Checking…' : 'Verify via Crossref'}</button>
        </div>
        {xrefError && <p className="text-sm text-red-600">{xrefError}</p>}
        <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
          {xrefResults.map((r, i) => (
            <div key={i} className="py-3 text-sm">
              <p className="font-semibold text-[#17243B] dark:text-white">{r.title?.[0] || 'Untitled work'}</p>
              <p className="mt-0.5 text-xs text-[#667085]">
                {(r.author || []).map((a) => `${a.family || ''} ${a.given || ''}`.trim()).slice(0, 4).join(', ')}
                {r.issued?.['date-parts']?.[0]?.[0] ? ` · ${r.issued['date-parts'][0][0]}` : ''}
                {r['container-title']?.[0] ? ` · ${r['container-title'][0]}` : ''}
              </p>
              {r.DOI && <p className="mt-1 font-mono text-xs text-[#147D78]">DOI: {r.DOI}</p>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // INVENTORY SPREADSHEET GENERATOR (REAL .XLSX via ExcelJS)
  if (tool.id === 'inventory-spreadsheet-generator') {
    const generateXlsx = async () => {
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Inventory');
      ws.columns = [
        { header: 'SKU', key: 'sku', width: 16 },
        { header: 'Item Name', key: 'name', width: 32 },
        { header: 'Category', key: 'cat', width: 18 },
        { header: 'Stock Qty', key: 'qty', width: 12 },
        { header: 'Reorder Level', key: 'reorder', width: 14 },
        { header: 'Unit Cost (PHP)', key: 'cost', width: 16 },
        { header: 'Total Value', key: 'value', width: 16 },
      ];
      ws.getRow(1).font = { bold: true };
      ws.addRow({ sku: 'SKU-001', name: 'Sample Item (Replace)', cat: 'General', qty: 10, reorder: 5, cost: 250, value: { formula: 'D2*F2' } });
      ws.addRow({ sku: 'SKU-002', name: 'Sample Item 2 (Replace)', cat: 'General', qty: 4, reorder: 5, cost: 400, value: { formula: 'D3*F3' } });
      const buf = await wb.xlsx.writeBuffer();
      const allowed = await onSuccess();
      if (!allowed) return;
      triggerDownload(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'inventory-tracker.xlsx');
    };
    return (
      <div className="space-y-4">
        <p className="text-sm text-[#475467] dark:text-slate-300">Download a clean, formula-ready Excel (.xlsx) inventory tracker preconfigured with SKU, stock level, reorder alerts, and total value formulas.</p>
        <button type="button" onClick={generateXlsx} className="inline-flex items-center gap-2 rounded-lg bg-[#147D78] px-5 py-2.5 text-sm font-semibold text-white"><Download className="h-4 w-4" /> Download .XLSX Template</button>
      </div>
    );
  }

  // INVOICE / QUOTATION / PAYSLIP PDF
  if (['invoice-generator', 'quotation-generator', 'payslip-generator'].includes(tool.id)) {
    const subtotal = lineItems.reduce((s, r) => s + r.qty * r.price, 0);
    const exportPdf = async () => {
      const doc = await PDFDocument.create();
      const page = doc.addPage([595.28, 841.89]);
      const bold = await doc.embedFont(StandardFonts.HelveticaBold);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const heading = tool.id === 'payslip-generator' ? 'PAYSLIP' : tool.id === 'quotation-generator' ? 'QUOTATION' : 'INVOICE';
      page.drawText(heading, { x: 48, y: 785, size: 22, font: bold, color: rgb(0.09, 0.14, 0.23) });
      page.drawText(`Reference: ${docRef}`, { x: 48, y: 760, size: 10, font });
      page.drawText(`From: ${docFrom}`, { x: 48, y: 736, size: 10.5, font: bold });
      page.drawText(`To: ${docTo}`, { x: 48, y: 718, size: 10.5, font });
      let y = 675;
      page.drawText('Description                               Qty      Unit Price        Amount', { x: 48, y, size: 9.5, font: bold });
      y -= 18;
      for (const item of lineItems) {
        page.drawText(`${item.desc.slice(0, 38).padEnd(40)} ${String(item.qty).padEnd(8)} ${item.price.toFixed(2).padEnd(16)} ${(item.qty * item.price).toFixed(2)}`, { x: 48, y, size: 9.5, font });
        y -= 18;
      }
      y -= 12;
      page.drawText(`TOTAL: PHP ${subtotal.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`, { x: 48, y, size: 12, font: bold, color: rgb(0.08, 0.49, 0.47) });
      const bytes = await doc.save();
      const allowed = await onSuccess();
      if (!allowed) return;
      const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      triggerDownload(new Blob([ab], { type: 'application/pdf' }), `${tool.slug}-${docRef}.pdf`);
    };
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="text-xs font-medium text-[#667085]">From / Employer</label><input value={docFrom} onChange={(e) => setDocFrom(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm" /></div>
          <div><label className="text-xs font-medium text-[#667085]">To / Recipient</label><input value={docTo} onChange={(e) => setDocTo(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm" /></div>
          <div><label className="text-xs font-medium text-[#667085]">Reference No.</label><input value={docRef} onChange={(e) => setDocRef(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 font-mono text-sm" /></div>
        </div>
        <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800 rounded-xl border border-[#E5E7EB] dark:border-slate-800">
          {lineItems.map((it, i) => (
            <div key={i} className="grid grid-cols-12 items-center gap-2 p-3">
              <input value={it.desc} onChange={(e) => setLineItems((p) => p.map((x, idx) => (idx === i ? { ...x, desc: e.target.value } : x)))} className="col-span-6 rounded border border-[#E5E7EB] dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm" />
              <input type="number" value={it.qty} onChange={(e) => setLineItems((p) => p.map((x, idx) => (idx === i ? { ...x, qty: Number(e.target.value) } : x)))} className="col-span-2 rounded border border-[#E5E7EB] dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm tabular-nums" />
              <input type="number" value={it.price} onChange={(e) => setLineItems((p) => p.map((x, idx) => (idx === i ? { ...x, price: Number(e.target.value) } : x)))} className="col-span-3 rounded border border-[#E5E7EB] dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-sm tabular-nums" />
              <button type="button" onClick={() => setLineItems((p) => p.filter((_, idx) => idx !== i))} className="col-span-1 flex justify-center text-[#667085] hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button type="button" onClick={() => setLineItems((p) => [...p, { desc: 'Line item', qty: 1, price: 0 }])} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-3 py-2 text-sm"><Plus className="h-4 w-4" /> Add Item</button>
          <div className="flex items-center gap-4">
            <span className="font-mono text-lg font-semibold tabular-nums">PHP {subtotal.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
            <button type="button" onClick={exportPdf} className="inline-flex items-center gap-2 rounded-lg bg-[#147D78] px-4 py-2 text-sm font-semibold text-white"><Download className="h-4 w-4" /> Export PDF</button>
          </div>
        </div>
      </div>
    );
  }

  // CERTIFICATE / BUSINESS CARD / INVITATION
  const exportVisual = async () => {
    if (tool.id === 'certificate-template-maker') {
      const doc = await PDFDocument.create();
      const page = doc.addPage([841.89, 595.28]);
      const bold = await doc.embedFont(StandardFonts.TimesRomanBold);
      const serif = await doc.embedFont(StandardFonts.TimesRoman);
      page.drawRectangle({ x: 32, y: 32, width: 777, height: 531, borderColor: rgb(0.09, 0.14, 0.23), borderWidth: 3 });
      page.drawText(cardTitle, { x: 180, y: 420, size: 34, font: bold, color: rgb(0.09, 0.14, 0.23) });
      page.drawText(cardSub, { x: 330, y: 360, size: 15, font: serif, color: rgb(0.4, 0.45, 0.52) });
      page.drawText(cardBody, { x: 240, y: 295, size: 30, font: bold, color: rgb(0.08, 0.49, 0.47) });
      const bytes = await doc.save();
      const allowed = await onSuccess();
      if (!allowed) return;
      const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      triggerDownload(new Blob([ab], { type: 'application/pdf' }), 'certificate.pdf');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 1050;
    canvas.height = 600;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#17243B';
    ctx.fillRect(0, 0, 1050, 600);
    ctx.fillStyle = '#E9A84A';
    ctx.fillRect(72, 160, 72, 5);
    ctx.fillStyle = '#FAF9F6';
    ctx.font = '600 54px Georgia, serif';
    ctx.fillText(cardTitle, 72, 260);
    ctx.fillStyle = '#9CB3D8';
    ctx.font = '500 28px Manrope, sans-serif';
    ctx.fillText(cardSub, 72, 320);
    ctx.fillStyle = '#E5E7EB';
    ctx.font = '400 24px Manrope, sans-serif';
    ctx.fillText(cardBody, 72, 460);
    const allowed = await onSuccess();
    if (!allowed) return;
    canvas.toBlob((blob) => { if (blob) triggerDownload(blob, `${tool.slug}.png`); });
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="text-sm font-medium">Heading / Name</label><input value={cardTitle} onChange={(e) => setCardTitle(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm" /></div>
        <div><label className="text-sm font-medium">Subtitle / Role</label><input value={cardSub} onChange={(e) => setCardSub(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm" /></div>
        <div className="sm:col-span-2"><label className="text-sm font-medium">Recipient / Details</label><input value={cardBody} onChange={(e) => setCardBody(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm" /></div>
      </div>
      <div className="rounded-xl bg-[#17243B] p-8 text-[#FAF9F6]">
        <p className="font-serif text-3xl">{cardTitle}</p>
        <p className="mt-2 text-sm text-[#9CB3D8]">{cardSub}</p>
        <p className="mt-6 text-sm text-[#E5E7EB]">{cardBody}</p>
      </div>
      <button type="button" onClick={exportVisual} className="inline-flex items-center gap-2 rounded-lg bg-[#147D78] px-5 py-2.5 text-sm font-semibold text-white"><Download className="h-4 w-4" /> Download {tool.id === 'certificate-template-maker' ? 'PDF' : 'PNG'}</button>
    </div>
  );
}
