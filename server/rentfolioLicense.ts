import crypto from 'crypto';
import { APP_CONFIG } from './config.ts';
import type { VerifiedBuyerLicense } from './shiftcraftLicense.ts';

function escapeHtml(input: string): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface RentfolioSnapshotPayload {
  portfolioName: string;
  monthKey: string;
  properties: Array<{ id: string; name: string; address: string }>;
  units: Array<{
    id: string;
    propertyId: string;
    unitCode: string;
    type: string;
    monthlyRentPhp: number;
    depositPhp: number;
    status: string;
  }>;
  leases: Array<{
    id: string;
    unitId: string;
    tenantName: string;
    phone: string;
    email: string;
    startDate: string;
    endDate: string;
    dueDay: number;
    monthlyRentPhp: number;
  }>;
  meterReadings: Array<{
    id: string;
    unitId: string;
    monthKey: string;
    utility: string;
    prevReading: number;
    currReading: number;
    ratePerUnit: number;
    amountPhp: number;
  }>;
  payments: Array<{
    id: string;
    unitId: string;
    monthKey: string;
    datePaid: string;
    amountPhp: number;
    method: string;
    reference: string;
    note: string;
  }>;
  maintenance: Array<{
    id: string;
    unitId: string;
    title: string;
    priority: string;
    status: string;
    costPhp: number;
    loggedDate: string;
  }>;
}

export function buildLicensedRentfolioHtml(snapshot: RentfolioSnapshotPayload, license: VerifiedBuyerLicense): string {
  const issuedStamp = new Date().toISOString();
  const sigPayload = `${license.licenseId}|${license.email}|${license.orderRef}|${license.issuedAt}`;
  const signature = crypto
    .createHmac('sha256', APP_CONFIG.sessionSecret)
    .update(sigPayload)
    .digest('hex')
    .slice(0, 32)
    .toUpperCase();

  const safeDataJson = JSON.stringify({
    portfolioName: String(snapshot.portfolioName || 'Rentfolio Property Ledger').slice(0, 120),
    monthKey: String(snapshot.monthKey || new Date().toISOString().slice(0, 7)).slice(0, 10),
    properties: (Array.isArray(snapshot.properties) ? snapshot.properties : []).slice(0, 50),
    units: (Array.isArray(snapshot.units) ? snapshot.units : []).slice(0, 300),
    leases: (Array.isArray(snapshot.leases) ? snapshot.leases : []).slice(0, 500),
    meterReadings: (Array.isArray(snapshot.meterReadings) ? snapshot.meterReadings : []).slice(0, 1000),
    payments: (Array.isArray(snapshot.payments) ? snapshot.payments : []).slice(0, 2000),
    maintenance: (Array.isArray(snapshot.maintenance) ? snapshot.maintenance : []).slice(0, 1000),
  }).replace(/</g, '\\u003c');

  const safeLicenseMeta = {
    email: escapeHtml(license.email),
    orderRef: escapeHtml(license.orderRef),
    licenseId: escapeHtml(license.licenseId),
    issuedDate: escapeHtml(issuedStamp.slice(0, 10)),
    sig: escapeHtml(signature),
  };

  return `<!doctype html>
<html lang="en" data-license-id="${safeLicenseMeta.licenseId}" data-order-ref="${safeLicenseMeta.orderRef}" data-license-sig="${safeLicenseMeta.sig}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <meta name="robots" content="noindex,nofollow" />
  <title>${escapeHtml(snapshot.portfolioName || 'Rentfolio')} — Licensed Offline Ledger (${safeLicenseMeta.licenseId})</title>
  <!-- LICENSED COPY: ${safeLicenseMeta.email} | Order: ${safeLicenseMeta.orderRef} | License: ${safeLicenseMeta.licenseId} | Sig: ${safeLicenseMeta.sig} -->
  <style>
    :root { --navy:#17243B; --teal:#147D78; --ivory:#FAF4E8; --cream:#FCF1DD; --border:#E4DAC7; --muted:#5F6878; --ochre:#9A6820; }
    * { box-sizing:border-box; }
    body { margin:0; padding:24px; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--ivory); color:var(--navy); position:relative; }
    .lic-banner { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; background:var(--navy); color:#F8F4EC; border-radius:10px; padding:9px 14px; font-size:11px; margin-bottom:16px; user-select:none; -webkit-user-select:none; }
    .lic-banner strong { color:#E9A84A; }
    .wrap { max-width:1280px; margin:0 auto; position:relative; z-index:1; }
    .wm-overlay { position:fixed; inset:0; pointer-events:none; z-index:0; opacity:0.045; overflow:hidden; display:flex; flex-wrap:wrap; align-content:space-around; justify-content:space-around; transform:rotate(-22deg) scale(1.2); user-select:none; }
    .wm-overlay span { font-family:monospace; font-size:13px; font-weight:700; color:#17243B; margin:48px 36px; white-space:nowrap; }
    header { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; border-bottom:2px solid var(--border); padding-bottom:14px; margin-bottom:18px; user-select:none; }
    h1 { margin:0; font-size:24px; font-family:Georgia,serif; }
    .sub { color:var(--muted); font-size:13px; margin-top:4px; }
    .kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:12px; margin-bottom:18px; }
    .kpi { background:#fff; border:1px solid var(--border); border-radius:12px; padding:12px 14px; }
    .kpi .lbl { font-size:11px; color:var(--muted); }
    .kpi .val { font-family:monospace; font-size:18px; font-weight:700; margin-top:4px; }
    button { background:var(--teal); color:#fff; border:none; border-radius:8px; padding:8px 14px; font-weight:600; font-size:13px; cursor:pointer; }
    button.sec { background:#fff; color:var(--navy); border:1px solid var(--border); }
    .scroll { overflow-x:auto; background:#fff; border:1px solid var(--border); border-radius:12px; margin-bottom:18px; }
    table { width:100%; border-collapse:collapse; font-size:12px; }
    th, td { border-bottom:1px solid var(--border); padding:9px 10px; text-align:left; }
    th { background:var(--navy); color:#fff; font-weight:600; user-select:none; }
    td.num { text-align:right; font-family:monospace; }
    .badge { display:inline-block; padding:2px 8px; border-radius:6px; font-size:11px; font-weight:600; }
    .b-paid { background:#E1F3F2; color:#0F5C59; }
    .b-part { background:#FDF0D5; color:#8B5E1A; }
    .b-due { background:#F8E7E4; color:#8A3B31; }
    .b-vac { background:#F2ECE0; color:#5F6878; }
    footer.lic-foot { margin-top:18px; padding-top:10px; border-top:1px solid var(--border); display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; font-size:11px; color:var(--muted); user-select:none; }
    .tamper-msg { display:none; padding:28px; background:#F8E7E4; border:2px solid #A14B40; color:#8A3B31; border-radius:12px; font-weight:600; text-align:center; margin-top:20px; }
    @media print { .no-print { display:none !important; } body { background:#fff; padding:8px; } .wm-overlay { opacity:0.06; } @page { size:landscape; margin:10mm; } }
  </style>
</head>
<body>
  <div class="wm-overlay" id="wm-grid" aria-hidden="true"></div>
  <div class="wrap" id="app-root">
    <div class="lic-banner" id="lic-banner">
      <span>Licensed Single-Portfolio Copy · <strong>${safeLicenseMeta.email}</strong></span>
      <span>Order: <strong>${safeLicenseMeta.orderRef}</strong> · License: <strong>${safeLicenseMeta.licenseId}</strong> · Issued: ${safeLicenseMeta.issuedDate}</span>
    </div>
    <header>
      <div>
        <h1 id="pf-title"></h1>
        <div class="sub" id="pf-sub"></div>
      </div>
      <div class="no-print" style="display:flex;gap:8px;align-items:center;">
        <input type="month" id="month-picker" style="padding:7px 10px;border:1px solid var(--border);border-radius:8px;background:#fff;font-size:13px;" />
        <button class="sec" onclick="window.print()">Print / Save PDF</button>
      </div>
    </header>
    <div class="kpis" id="kpi-strip"></div>
    <div class="scroll"><table id="ledger-table"></table></div>
    <div class="scroll"><table id="maint-table"></table></div>
    <footer class="lic-foot" id="lic-foot">
      <span>Rentfolio by The Idea Shelf · Licensed to ${safeLicenseMeta.email} (${safeLicenseMeta.orderRef}). Redistribution or resale is prohibited.</span>
      <span style="font-family:monospace;">SIG:${safeLicenseMeta.sig}</span>
    </footer>
  </div>
  <div class="tamper-msg" id="tamper-msg">License watermark integrity check failed. Please re-download your licensed copy from The Idea Shelf → My Shelf.</div>
  <script>
    (function(){
      var LICENSE_TEXT = ${JSON.stringify(`${license.email} · ${license.orderRef}`)};
      var SIG = ${JSON.stringify(signature)};
      var DATA = ${safeDataJson};
      var esc = function(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
      var php = function(n){ return 'PHP ' + Number(n||0).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2}); };

      var wm = document.getElementById('wm-grid');
      if (wm) {
        var htmlWm = '';
        for (var i = 0; i < 18; i++) htmlWm += '<span>' + esc(LICENSE_TEXT) + '</span>';
        wm.innerHTML = htmlWm;
      }

      document.addEventListener('contextmenu', function(e){ e.preventDefault(); });
      document.addEventListener('keydown', function(e){
        var k = (e.key || '').toLowerCase();
        if (e.key === 'F12' || ((e.ctrlKey || e.metaKey) && (k === 'u' || k === 's' || (e.shiftKey && (k === 'i' || k === 'j' || k === 'c'))))) {
          e.preventDefault();
        }
      });

      function checkWatermark() {
        var b = document.getElementById('lic-banner');
        var f = document.getElementById('lic-foot');
        var root = document.getElementById('app-root');
        var tm = document.getElementById('tamper-msg');
        if (!b || !f || b.textContent.indexOf(${JSON.stringify(license.orderRef)}) === -1 || f.textContent.indexOf(SIG) === -1) {
          if (root) root.style.display = 'none';
          if (tm) tm.style.display = 'block';
        }
      }
      setInterval(checkWatermark, 4000);

      var picker = document.getElementById('month-picker');
      picker.value = DATA.monthKey || new Date().toISOString().slice(0,7);
      document.getElementById('pf-title').textContent = DATA.portfolioName;

      function render(){
        var mk = picker.value;
        document.getElementById('pf-sub').textContent = 'Licensed Offline Property Ledger · Billing Month: ' + mk;
        var propMap = {}; DATA.properties.forEach(function(p){ propMap[p.id] = p.name; });
        var expected = 0, collected = 0, balanceTotal = 0;
        var rows = DATA.units.map(function(u){
          var lease = DATA.leases.find(function(l){ return l.unitId === u.id; });
          var rent = lease ? Number(lease.monthlyRentPhp || u.monthlyRentPhp || 0) : (u.status === 'occupied' ? Number(u.monthlyRentPhp || 0) : 0);
          var util = DATA.meterReadings.filter(function(r){ return r.unitId === u.id && r.monthKey === mk; }).reduce(function(s,r){ return s + Number(r.amountPhp || 0); }, 0);
          var paid = DATA.payments.filter(function(p){ return p.unitId === u.id && p.monthKey === mk; }).reduce(function(s,p){ return s + Number(p.amountPhp || 0); }, 0);
          var due = lease || u.status === 'occupied' ? rent + util : 0;
          var bal = Math.max(0, due - paid);
          expected += due; collected += paid; balanceTotal += bal;
          var st = !lease && u.status !== 'occupied' ? ['Vacant','b-vac'] : (bal <= 0 && due > 0 ? ['Paid','b-paid'] : (paid > 0 ? ['Partial','b-part'] : ['Unpaid','b-due']));
          return '<tr><td><strong>' + esc(u.unitCode) + '</strong><br><span style="color:var(--muted);font-size:11px">' + esc(propMap[u.propertyId] || '') + '</span></td>'
            + '<td>' + esc(lease ? lease.tenantName : 'Vacant') + (lease && lease.endDate ? '<br><span style="color:var(--muted);font-size:11px">Ends ' + esc(lease.endDate) + '</span>' : '') + '</td>'
            + '<td class="num">' + php(rent) + '</td>'
            + '<td class="num">' + php(util) + '</td>'
            + '<td class="num"><strong>' + php(due) + '</strong></td>'
            + '<td class="num">' + php(paid) + '</td>'
            + '<td class="num"><strong>' + php(bal) + '</strong></td>'
            + '<td><span class="badge ' + st[1] + '">' + st[0] + '</span></td></tr>';
        }).join('');

        document.getElementById('kpi-strip').innerHTML =
          '<div class="kpi"><div class="lbl">Units</div><div class="val">' + DATA.units.length + '</div></div>'
          + '<div class="kpi"><div class="lbl">Expected (' + esc(mk) + ')</div><div class="val">' + php(expected) + '</div></div>'
          + '<div class="kpi"><div class="lbl">Collected</div><div class="val" style="color:var(--teal)">' + php(collected) + '</div></div>'
          + '<div class="kpi"><div class="lbl">Outstanding Balance</div><div class="val" style="color:#8A3B31">' + php(balanceTotal) + '</div></div>';

        document.getElementById('ledger-table').innerHTML = '<thead><tr><th>Unit</th><th>Tenant / Lease</th><th style="text-align:right">Rent</th><th style="text-align:right">Utilities</th><th style="text-align:right">Total Due</th><th style="text-align:right">Paid</th><th style="text-align:right">Balance</th><th>Status</th></tr></thead><tbody>' + (rows || '<tr><td colspan="8" style="color:var(--muted)">No units in this snapshot.</td></tr>') + '</tbody>';

        var unitMap = {}; DATA.units.forEach(function(u){ unitMap[u.id] = u.unitCode; });
        var mRows = DATA.maintenance.map(function(m){
          return '<tr><td>' + esc(unitMap[m.unitId] || 'General') + '</td><td>' + esc(m.title) + '</td><td>' + esc(m.priority) + '</td><td>' + esc(m.status) + '</td><td class="num">' + php(m.costPhp) + '</td><td>' + esc(m.loggedDate) + '</td></tr>';
        }).join('');
        document.getElementById('maint-table').innerHTML = '<thead><tr><th>Unit</th><th>Maintenance Note</th><th>Priority</th><th>Status</th><th style="text-align:right">Cost</th><th>Logged</th></tr></thead><tbody>' + (mRows || '<tr><td colspan="6" style="color:var(--muted)">No maintenance notes recorded.</td></tr>') + '</tbody>';
      }
      picker.addEventListener('change', render);
      render();
    })();
  </script>
</body>
</html>`;
}
