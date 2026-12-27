import ExcelJS from 'exceljs';
import type { User } from '../../lib/firebase';
import type { RentfolioState } from './types';
import { getPeriodMonthKeys } from './storage';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportRentfolioExcel(state: RentfolioState, monthKeys: string[]): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Rentfolio by The Idea Shelf';
  wb.created = new Date();

  const propMap = new Map(state.properties.map((p) => [p.id, p.name]));

  // Sheet 1: Rent Ledger
  const ws = wb.addWorksheet('Rent Ledger');
  ws.columns = [
    { header: 'Month', key: 'month', width: 12 },
    { header: 'Property', key: 'property', width: 22 },
    { header: 'Unit', key: 'unit', width: 12 },
    { header: 'Tenant', key: 'tenant', width: 22 },
    { header: 'Rent (PHP)', key: 'rent', width: 14 },
    { header: 'Utilities (PHP)', key: 'utilities', width: 15 },
    { header: 'Total Due (PHP)', key: 'due', width: 15 },
    { header: 'Paid (PHP)', key: 'paid', width: 14 },
    { header: 'Balance (PHP)', key: 'balance', width: 14 },
    { header: 'Status', key: 'status', width: 12 },
  ];
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF17243B' } };

  for (const mk of monthKeys) {
    for (const u of state.units) {
      const lease = state.leases.find((l) => l.unitId === u.id);
      const rent = lease ? lease.monthlyRentPhp : u.status === 'occupied' ? u.monthlyRentPhp : 0;
      const utilities = state.meterReadings
        .filter((r) => r.unitId === u.id && r.monthKey === mk)
        .reduce((s, r) => s + r.amountPhp, 0);
      const paid = state.payments
        .filter((p) => p.unitId === u.id && p.monthKey === mk)
        .reduce((s, p) => s + p.amountPhp, 0);
      const due = lease || u.status === 'occupied' ? rent + utilities : 0;
      const balance = Math.max(0, due - paid);
      const status = !lease && u.status !== 'occupied' ? 'Vacant' : balance <= 0 && due > 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';
      ws.addRow({
        month: mk,
        property: propMap.get(u.propertyId) || '',
        unit: u.unitCode,
        tenant: lease?.tenantName || 'Vacant',
        rent,
        utilities,
        due,
        paid,
        balance,
        status,
      });
    }
  }

  // Sheet 2: Submeter Readings
  const wsMeter = wb.addWorksheet('Submeters');
  wsMeter.columns = [
    { header: 'Month', key: 'month', width: 12 },
    { header: 'Unit', key: 'unit', width: 12 },
    { header: 'Utility', key: 'utility', width: 12 },
    { header: 'Previous', key: 'prev', width: 12 },
    { header: 'Current', key: 'curr', width: 12 },
    { header: 'Rate (PHP)', key: 'rate', width: 12 },
    { header: 'Amount (PHP)', key: 'amount', width: 14 },
    { header: 'Date Read', key: 'date', width: 14 },
  ];
  wsMeter.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  wsMeter.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF147D78' } };
  const unitMap = new Map(state.units.map((u) => [u.id, u.unitCode]));
  for (const r of state.meterReadings) {
    wsMeter.addRow({
      month: r.monthKey,
      unit: unitMap.get(r.unitId) || r.unitId,
      utility: r.utility,
      prev: r.prevReading,
      curr: r.currReading,
      rate: r.ratePerUnit,
      amount: r.amountPhp,
      date: r.readingDate,
    });
  }

  // Sheet 3: Maintenance
  const wsMaint = wb.addWorksheet('Maintenance');
  wsMaint.columns = [
    { header: 'Unit', key: 'unit', width: 12 },
    { header: 'Issue', key: 'title', width: 28 },
    { header: 'Category', key: 'category', width: 14 },
    { header: 'Priority', key: 'priority', width: 10 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'Cost (PHP)', key: 'cost', width: 14 },
    { header: 'Date', key: 'date', width: 14 },
  ];
  wsMaint.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  wsMaint.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF17243B' } };
  for (const m of state.maintenance) {
    wsMaint.addRow({
      unit: unitMap.get(m.unitId) || 'General',
      title: m.title,
      category: m.category,
      priority: m.priority,
      status: m.status,
      cost: m.costPhp,
      date: m.loggedDate,
    });
  }

  const buffer = await wb.xlsx.writeBuffer();
  triggerDownload(
    new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `rentfolio-ledger-${state.activeMonth}.xlsx`,
  );
}

export function exportRentfolioCsv(state: RentfolioState): void {
  const monthKeys = getPeriodMonthKeys(state.activeMonth, state.periodMode);
  const rows: string[][] = [['Month', 'Unit', 'Tenant', 'Rent PHP', 'Utilities PHP', 'Total Due PHP', 'Paid PHP', 'Balance PHP']];
  for (const mk of monthKeys) {
    for (const u of state.units) {
      const lease = state.leases.find((l) => l.unitId === u.id);
      const rent = lease ? lease.monthlyRentPhp : u.status === 'occupied' ? u.monthlyRentPhp : 0;
      const utilities = state.meterReadings
        .filter((r) => r.unitId === u.id && r.monthKey === mk)
        .reduce((s, r) => s + r.amountPhp, 0);
      const paid = state.payments
        .filter((p) => p.unitId === u.id && p.monthKey === mk)
        .reduce((s, p) => s + p.amountPhp, 0);
      const due = lease || u.status === 'occupied' ? rent + utilities : 0;
      const balance = Math.max(0, due - paid);
      rows.push([mk, u.unitCode, lease?.tenantName || 'Vacant', String(rent), String(utilities), String(due), String(paid), String(balance)]);
    }
  }
  const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `rentfolio-ledger-${state.activeMonth}.csv`);
}

export function exportRentfolioJson(state: RentfolioState): void {
  triggerDownload(
    new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }),
    `rentfolio-backup-${state.activeMonth}.json`,
  );
}

// Licensed standalone HTML download strictly generated server-side for verified buyers
export async function downloadLicensedRentfolioHtmlFromServer(
  user: User,
  state: RentfolioState,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const idToken = await user.getIdToken(true);
    const res = await fetch('/api/rentfolio/download', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        portfolioName: state.portfolioName,
        monthKey: state.activeMonth,
        properties: state.properties,
        units: state.units,
        leases: state.leases,
        meterReadings: state.meterReadings,
        payments: state.payments,
        maintenance: state.maintenance,
      }),
    });

    if (!res.ok) {
      let message = 'Unable to download licensed Rentfolio copy.';
      try {
        const d = (await res.json()) as { error?: string };
        if (d.error) message = d.error;
      } catch {
        // Keep generic message
      }
      return { ok: false, error: message };
    }

    const htmlText = await res.text();
    const disp = res.headers.get('content-disposition') || '';
    const nameMatch = disp.match(/filename="([^"]+)"/);
    const filename = nameMatch?.[1] || `rentfolio-licensed-${state.activeMonth}.html`;
    triggerDownload(new Blob([htmlText], { type: 'text/html;charset=utf-8' }), filename);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while verifying your license. Please try again.' };
  }
}
