import { useState } from 'react';
import ExcelJS from 'exceljs';
import { Copy, Download, Upload } from 'lucide-react';
import type { ToolDefinition } from '../../lib/types';

export function AiAndOcrWorkspace({
  tool,
  onSuccess,
}: {
  tool: ToolDefinition;
  onSuccess: () => Promise<boolean>;
}) {
  const isOcr = ['image-to-text', 'image-to-excel', 'receipt-scanner', 'bank-statement-to-excel'].includes(tool.id);

  const [inputText, setInputText] = useState('');
  const [tone, setTone] = useState('Professional');
  const [language, setLanguage] = useState('English');
  const [length, setLength] = useState('Balanced');
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // OCR Verification Table
  const [ocrFile, setOcrFile] = useState<File | null>(null);
  const [tableHeaders, setTableHeaders] = useState<string[]>([]);
  const [tableRows, setTableRows] = useState<string[][]>([]);
  const [uncertainNotes, setUncertainNotes] = useState<string[]>([]);

  const runAi = async () => {
    setError(null);
    setOutput('');
    setTableHeaders([]);
    setTableRows([]);
    setUncertainNotes([]);

    if (isOcr) {
      if (!ocrFile) {
        setError('Please upload an image first.');
        return;
      }
      setBusy(true);
      try {
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const s = String(reader.result);
            resolve(s.split(',')[1] || '');
          };
          reader.onerror = reject;
          reader.readAsDataURL(ocrFile);
        });
        const mode =
          tool.id === 'image-to-excel'
            ? 'excel'
            : tool.id === 'receipt-scanner'
              ? 'receipt'
              : tool.id === 'bank-statement-to-excel'
                ? 'bank_statement'
                : 'text';
        const res = await fetch('/api/ai/ocr', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode, mimeType: ocrFile.type, base64Data }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || data.error || 'Extraction failed.');

        const allowed = await onSuccess();
        if (!allowed) return;

        setOutput(data.output || '');
        try {
          const cleaned = String(data.output || '').replace(/^```json\s*|\s*```$/g, '');
          const parsed = JSON.parse(cleaned);
          if (Array.isArray(parsed.headers) && Array.isArray(parsed.rows)) {
            setTableHeaders(parsed.headers);
            setTableRows(parsed.rows);
            setUncertainNotes(parsed.uncertainCells || []);
          } else if (Array.isArray(parsed.items)) {
            setTableHeaders(['Description', 'Amount']);
            setTableRows(parsed.items.map((x: { description?: string; amount?: string }) => [x.description || '', x.amount || '']));
            setUncertainNotes(parsed.uncertainFields || []);
          }
        } catch {
          // Plain text fallback for OCR text tool
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to process image right now. No credits were charged.');
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!inputText.trim()) {
      setError('Please enter text or instructions before processing.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/ai/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId: tool.id,
          toolName: tool.name,
          inputText: inputText.trim(),
          options: { tone, language, length },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || 'AI service unavailable.');

      const allowed = await onSuccess();
      if (!allowed) return;

      setOutput(data.output || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process request right now. No credits were charged.');
    } finally {
      setBusy(false);
    }
  };

  const downloadVerifiedXlsx = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Extracted');
    if (tableHeaders.length) ws.addRow(tableHeaders);
    tableRows.forEach((r) => ws.addRow(r));
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tool.slug}-verified.xlsx`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-5">
      {isOcr ? (
        <div className="rounded-xl border border-dashed border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#131C2D] p-7 text-center">
          <input
            id="ocr-file-input"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => setOcrFile(e.target.files?.[0] || null)}
            className="hidden"
          />
          <label htmlFor="ocr-file-input" className="inline-flex cursor-pointer flex-col items-center gap-2 text-sm">
            <Upload className="h-6 w-6 text-[#147D78]" />
            <span className="font-semibold text-[#17243B] dark:text-white">
              {ocrFile ? ocrFile.name : 'Upload document image (PNG, JPG, WebP)'}
            </span>
            <span className="text-xs text-[#667085]">Unreadable values are flagged [UNREADABLE] for your verification before export.</span>
          </label>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-medium text-[#667085]">Tone</label>
              <select value={tone} onChange={(e) => setTone(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm">
                {['Professional', 'Formal', 'Friendly', 'Academic', 'Concise', 'Conversational'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#667085]">Language</label>
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm">
                {['English', 'Filipino', 'Taglish'].map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#667085]">Detail Level</label>
              <select value={length} onChange={(e) => setLength(e.target.value)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] px-3 py-2 text-sm">
                {['Concise', 'Balanced', 'Detailed'].map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </div>
          </div>

          <textarea
            rows={6}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Paste your text or details for ${tool.name}…`}
            className="w-full rounded-xl border border-[#D0D5DD] dark:border-slate-700 bg-white dark:bg-[#0E1522] p-4 text-sm leading-relaxed"
          />
        </>
      )}

      {error && (
        <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={runAi}
          disabled={busy}
          className="rounded-lg bg-[#147D78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F5C59] disabled:opacity-50 whitespace-nowrap"
        >
          {busy ? 'Processing…' : `Run ${tool.name}`}
        </button>
        <button
          type="button"
          onClick={() => { setInputText(''); setOutput(''); setError(null); setOcrFile(null); setTableRows([]); setTableHeaders([]); }}
          className="rounded-lg border border-[#E5E7EB] dark:border-slate-700 px-4 py-2.5 text-sm text-[#475467] dark:text-slate-300"
        >
          Clear
        </button>
      </div>

      {tableRows.length > 0 && (
        <div className="space-y-3 rounded-xl border border-[#147D78]/30 bg-white dark:bg-[#131C2D] p-5">
          <p className="text-sm font-semibold text-[#17243B] dark:text-white">Review and edit extracted data before downloading</p>
          {uncertainNotes.length > 0 && (
            <p className="text-xs text-amber-700 dark:text-amber-300">Flagged uncertain entries: {uncertainNotes.join(', ')}</p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-slate-800">
                  {tableHeaders.map((h, i) => <th key={i} className="p-2 font-semibold">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row, rIdx) => (
                  <tr key={rIdx} className="border-b border-[#E5E7EB] dark:border-slate-800">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="p-1.5">
                        <input
                          value={cell}
                          onChange={(e) => setTableRows((prev) => prev.map((r, ri) => (ri === rIdx ? r.map((c, ci) => (ci === cIdx ? e.target.value : c)) : r)))}
                          className={`w-full rounded border px-2 py-1 ${cell.includes('[UNREADABLE]') ? 'border-amber-400 bg-amber-50' : 'border-[#E5E7EB] dark:border-slate-700 bg-transparent'}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" onClick={downloadVerifiedXlsx} className="inline-flex items-center gap-2 rounded-lg bg-[#17243B] px-4 py-2 text-xs font-semibold text-white"><Download className="h-4 w-4" /> Export Verified .XLSX</button>
        </div>
      )}

      {output && tableRows.length === 0 && (
        <div className="space-y-3 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#131C2D] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#667085]">Output</span>
            <div className="flex gap-2">
              <button type="button" onClick={() => { navigator.clipboard.writeText(output).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="inline-flex items-center gap-1.5 text-xs font-medium text-[#147D78] hover:underline">
                <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied' : 'Copy'}
              </button>
              <button type="button" onClick={() => { const b = new Blob([output], { type: 'text/plain' }); const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = `${tool.slug}.txt`; a.click(); URL.revokeObjectURL(u); }} className="inline-flex items-center gap-1.5 text-xs font-medium text-[#17243B] dark:text-slate-200 hover:underline">
                <Download className="h-3.5 w-3.5" /> TXT
              </button>
            </div>
          </div>
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#202936] dark:text-slate-100">{output}</div>
        </div>
      )}
    </div>
  );
}
