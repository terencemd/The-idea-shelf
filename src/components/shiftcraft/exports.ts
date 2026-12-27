import ExcelJS from 'exceljs';
import type { ShiftCraftState } from './types';
import {
  DAY_NAMES_SHORT,
  SHIFT_COLOR_STYLES,
  assignmentKey,
  countDaysInclusive,
  formatPeriodLabel,
  getApprovedLeaveForDate,
  parseDateKey,
} from './storage';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeSlug(name: string): string {
  return (name || 'shiftcraft-roster')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'shiftcraft-roster';
}

function csvCell(v: string | number): string {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exportRosterCsv(state: ShiftCraftState, visibleDates: string[]): void {
  const tplMap = new Map(state.shiftTemplates.map((t) => [t.id, t]));
  const active = state.employees.filter((e) => e.active);
  const header = [
    'Employee',
    'Role',
    'Department',
    ...visibleDates.map((dk) => `${DAY_NAMES_SHORT[parseDateKey(dk).getDay()]} ${dk}`),
    'Total Hours',
    'Target Hours',
    'Est. Pay (PHP)',
  ];
  const weeks = Math.max(1, visibleDates.length / 7);
  const rows = active.map((emp) => {
    let total = 0;
    const cells = visibleDates.map((dk) => {
      const lv = getApprovedLeaveForDate(state.leaves, emp.id, dk);
      if (lv) return `LEAVE:${lv.type}`;
      const tpl = tplMap.get(state.assignments[assignmentKey(emp.id, dk)] || '');
      if (tpl) {
        total += tpl.paidHours;
        return tpl.code;
      }
      return '';
    });
    const target = Math.round(emp.weeklyTargetHours * weeks * 10) / 10;
    const estPay = Math.round(total * (emp.hourlyRatePhp || 0) * 100) / 100;
    return [emp.name, emp.role, emp.department, ...cells, total.toFixed(1), target.toFixed(1), estPay.toFixed(2)];
  });

  const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${safeSlug(state.workspaceName)}-${visibleDates[0] || 'roster'}.csv`);
}

export async function exportRosterExcel(state: ShiftCraftState, visibleDates: string[]): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'ShiftCraft — The Idea Shelf';
  wb.created = new Date();

  const tplMap = new Map(state.shiftTemplates.map((t) => [t.id, t]));
  const active = state.employees.filter((e) => e.active);
  const weeks = Math.max(1, visibleDates.length / 7);

  // Sheet 1: Duty Roster
  const ws = wb.addWorksheet('Duty Roster', {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  const totalCols = 3 + visibleDates.length + 3;
  ws.mergeCells(1, 1, 1, totalCols);
  const titleCell = ws.getCell(1, 1);
  titleCell.value = `${state.workspaceName} — ${formatPeriodLabel(visibleDates, state.viewMode)}`;
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF17243B' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCF1DD' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(1).height = 28;

  const headerValues = [
    'Employee',
    'Role',
    'Department',
    ...visibleDates.map((dk) => {
      const d = parseDateKey(dk);
      return `${DAY_NAMES_SHORT[d.getDay()]}\n${d.getMonth() + 1}/${d.getDate()}`;
    }),
    'Total Hrs',
    'Target Hrs',
    'Est. Pay (PHP)',
  ];
  const headerRow = ws.getRow(3);
  headerRow.values = headerValues;
  headerRow.height = 30;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF17243B' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFE4DAC7' } },
      bottom: { style: 'thin', color: { argb: 'FFE4DAC7' } },
      left: { style: 'thin', color: { argb: 'FF2E3E5C' } },
      right: { style: 'thin', color: { argb: 'FF2E3E5C' } },
    };
  });

  active.forEach((emp, rowIdx) => {
    const r = ws.getRow(4 + rowIdx);
    r.height = 22;
    let total = 0;
    const rowVals: (string | number)[] = [emp.name, emp.role, emp.department];
    visibleDates.forEach((dk) => {
      const lv = getApprovedLeaveForDate(state.leaves, emp.id, dk);
      if (lv) {
        rowVals.push(lv.type.slice(0, 3).toUpperCase());
        return;
      }
      const tpl = tplMap.get(state.assignments[assignmentKey(emp.id, dk)] || '');
      if (tpl) {
        total += tpl.paidHours;
        rowVals.push(tpl.code);
      } else {
        rowVals.push('');
      }
    });
    const target = Math.round(emp.weeklyTargetHours * weeks * 10) / 10;
    const estPay = Math.round(total * (emp.hourlyRatePhp || 0) * 100) / 100;
    rowVals.push(total, target, estPay);
    r.values = rowVals;

    r.eachCell((cell, colNum) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE4DAC7' } },
        bottom: { style: 'thin', color: { argb: 'FFE4DAC7' } },
        left: { style: 'thin', color: { argb: 'FFE4DAC7' } },
        right: { style: 'thin', color: { argb: 'FFE4DAC7' } },
      };
      if (colNum <= 3) {
        cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 0.5 };
        cell.font = { size: 10, bold: colNum === 1, color: { argb: 'FF17243B' } };
      } else if (colNum <= 3 + visibleDates.length) {
        const dk = visibleDates[colNum - 4];
        const lv = getApprovedLeaveForDate(state.leaves, emp.id, dk);
        const tpl = tplMap.get(state.assignments[assignmentKey(emp.id, dk)] || '');
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        if (lv) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8E7E4' } };
          cell.font = { size: 9, bold: true, color: { argb: 'FF8A3B31' } };
        } else if (tpl) {
          const cs = SHIFT_COLOR_STYLES[tpl.color];
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cs.excelArgb } };
          cell.font = { size: 9, bold: true, color: { argb: cs.excelTextArgb } };
        }
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        cell.numFmt = colNum === totalCols ? '#,##0.00' : '0.0';
        cell.font = { size: 10, bold: colNum === totalCols - 2, color: { argb: 'FF17243B' } };
      }
    });
  });

  // Shift Legend below roster
  const legendStart = 6 + active.length;
  ws.getCell(legendStart, 1).value = 'Shift Legend';
  ws.getCell(legendStart, 1).font = { bold: true, size: 11, color: { argb: 'FF17243B' } };
  state.shiftTemplates.forEach((tpl, i) => {
    const r = ws.getRow(legendStart + 1 + i);
    const cs = SHIFT_COLOR_STYLES[tpl.color];
    r.getCell(1).value = tpl.code;
    r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cs.excelArgb } };
    r.getCell(1).font = { bold: true, color: { argb: cs.excelTextArgb } };
    r.getCell(1).alignment = { horizontal: 'center' };
    r.getCell(2).value = tpl.name;
    r.getCell(3).value = tpl.isOff ? 'Off' : `${tpl.startTime}–${tpl.endTime} (${tpl.paidHours}h paid)`;
  });

  ws.getColumn(1).width = 26;
  ws.getColumn(2).width = 20;
  ws.getColumn(3).width = 14;
  for (let c = 4; c <= 3 + visibleDates.length; c++) {
    ws.getColumn(c).width = visibleDates.length > 14 ? 5.5 : 8.5;
  }
  ws.getColumn(totalCols - 2).width = 10;
  ws.getColumn(totalCols - 1).width = 11;
  ws.getColumn(totalCols).width = 15;

  // Sheet 2: Leave Tracker
  const lvWs = wb.addWorksheet('Leaves');
  lvWs.addRow(['Employee', 'Type', 'Start Date', 'End Date', 'Days', 'Status', 'Reason']).eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF147D78' } };
  });
  const empMap = new Map(state.employees.map((e) => [e.id, e.name]));
  state.leaves.forEach((l) => {
    lvWs.addRow([
      empMap.get(l.employeeId) || 'Unknown',
      l.type,
      l.startDate,
      l.endDate,
      countDaysInclusive(l.startDate, l.endDate),
      l.status,
      l.reason,
    ]);
  });
  lvWs.columns = [
    { width: 28 },
    { width: 12 },
    { width: 13 },
    { width: 13 },
    { width: 8 },
    { width: 12 },
    { width: 32 },
  ];

  const buffer = await wb.xlsx.writeBuffer();
  triggerDownload(
    new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `${safeSlug(state.workspaceName)}-${visibleDates[0] || 'roster'}.xlsx`,
  );
}

export function exportWorkspaceJson(state: ShiftCraftState): void {
  const json = JSON.stringify(state, null, 2);
  triggerDownload(new Blob([json], { type: 'application/json;charset=utf-8' }), `${safeSlug(state.workspaceName)}-backup.json`);
}

import type { User } from '../../lib/firebase';

export async function downloadLicensedShiftCraftHtmlFromServer(
  user: User | null,
  state: ShiftCraftState,
  visibleDates: string[],
): Promise<{ ok: boolean; error?: string }> {
  if (!user) {
    return { ok: false, error: 'Sign in with your verified Google account to download your licensed copy.' };
  }
  try {
    const idToken = await user.getIdToken();
    const res = await fetch('/api/shiftcraft/download', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        workspaceName: state.workspaceName,
        periodLabel: formatPeriodLabel(visibleDates, state.viewMode),
        visibleDates,
        shiftTemplates: state.shiftTemplates,
        employees: state.employees.filter((e) => e.active),
        assignments: state.assignments,
        leaves: state.leaves.filter((l) => l.status === 'approved'),
      }),
    });
    if (!res.ok) {
      let message = 'Download restricted to verified ShiftCraft buyers.';
      try {
        const d = (await res.json()) as { error?: string };
        if (d?.error) message = d.error;
      } catch {
        // Fallback error message
      }
      return { ok: false, error: message };
    }
    const blob = await res.blob();
    const disposition = res.headers.get('Content-Disposition') || '';
    const m = disposition.match(/filename="([^"]+)"/);
    const filename = m?.[1] || `${safeSlug(state.workspaceName)}-licensed.html`;
    triggerDownload(blob, filename);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while verifying license. Please try again.' };
  }
}
