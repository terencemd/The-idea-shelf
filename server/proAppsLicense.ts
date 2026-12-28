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

function signLicense(license: VerifiedBuyerLicense): string {
  const payload = `${license.licenseId}|${license.email}|${license.orderRef}|${license.issuedAt}`;
  return crypto
    .createHmac('sha256', APP_CONFIG.sessionSecret)
    .update(payload)
    .digest('hex')
    .slice(0, 32)
    .toUpperCase();
}

export interface PayrollSnapshotPayload {
  companyName: string;
  cutoffLabel: string;
  payFrequency: string;
  rows: Array<{
    employeeId: string;
    name: string;
    role: string;
    basicPeriod: number;
    overtimePay: number;
    allowances: number;
    leaveDeduction: number;
    grossPay: number;
    sss: number;
    philHealth: number;
    pagIbig: number;
    withholdingTax: number;
    otherDeductions: number;
    netPay: number;
  }>;
}

export function buildLicensedPayrollHtml(snapshot: PayrollSnapshotPayload, license: VerifiedBuyerLicense): string {
  const issuedDate = new Date().toISOString().slice(0, 10);
  const sig = signLicense(license);
  const safeMeta = {
    email: escapeHtml(license.email),
    orderRef: escapeHtml(license.orderRef),
    licenseId: escapeHtml(license.licenseId),
    issuedDate: escapeHtml(issuedDate),
    sig: escapeHtml(sig),
  };
  const safeJson = JSON.stringify({
    companyName: String(snapshot.companyName || 'Philippine Payroll Register').slice(0, 120),
    cutoffLabel: String(snapshot.cutoffLabel || '').slice(0, 80),
    payFrequency: String(snapshot.payFrequency || 'semi-monthly').slice(0, 30),
    rows: (Array.isArray(snapshot.rows) ? snapshot.rows : []).slice(0, 300),
  }).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="en" data-license-id="${safeMeta.licenseId}" data-order-ref="${safeMeta.orderRef}" data-license-sig="${safeMeta.sig}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <meta name="robots" content="noindex,nofollow" />
  <title>${escapeHtml(snapshot.companyName || 'Payroll Register')} — Licensed Payroll (${safeMeta.licenseId})</title>
  <!-- LICENSED COPY: ${safeMeta.email} | Order: ${safeMeta.orderRef} | License: ${safeMeta.licenseId} | Sig: ${safeMeta.sig} -->
  <style>
    :root { --navy:#17243B; --teal:#147D78; --ivory:#FAF4E8; --border:#E4DAC7; --muted:#5F6878; }
    * { box-sizing:border-box; }
    body { margin:0; padding:24px; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--ivory); color:var(--navy); }
    .lic-banner { display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; background:var(--navy); color:#F8F4EC; border-radius:10px; padding:9px 14px; font-size:11px; margin-bottom:16px; user-select:none; }
    .lic-banner strong { color:#E9A84A; }
    .wm-overlay { position:fixed; inset:0; pointer-events:none; z-index:0; opacity:0.045; display:flex; flex-wrap:wrap; align-content:space-around; justify-content:space-around; transform:rotate(-22deg) scale(1.2); user-select:none; overflow:hidden; }
    .wm-overlay span { font-family:monospace; font-size:13px; font-weight:700; color:#17243B; margin:48px 36px; white-space:nowrap; }
    .wrap { max-width:1280px; margin:0 auto; position:relative; z-index:1; }
    header { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; border-bottom:2px solid var(--border); padding-bottom:14px; margin-bottom:18px; }
    h1 { margin:0; font-size:24px; font-family:Georgia,serif; }
    .sub { color:var(--muted); font-size:13px; margin-top:4px; }
    button { background:var(--teal); color:#fff; border:none; border-radius:8px; padding:8px 14px; font-weight:600; font-size:13px; cursor:pointer; }
    .scroll { overflow-x:auto; background:#fff; border:1px solid var(--border); border-radius:12px; }
    table { width:100%; border-collapse:collapse; font-size:12px; }
    th, td { border-bottom:1px solid var(--border); padding:9px 8px; text-align:right; }
    th:first-child, td:first-child { text-align:left; }
    th { background:var(--navy); color:#fff; font-weight:600; }
    td { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; }
    td:first-child { font-family:system-ui,-apple-system,sans-serif; }
    tfoot td { font-weight:700; background:#FCF8EF; border-top:2px solid var(--navy); }
    .slip-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:14px; margin-top:20px; }
    .slip { background:#fff; border:1px solid var(--border); border-radius:12px; padding:14px; page-break-inside:avoid; font-size:12px; }
    .slip h3 { margin:0; font-size:15px; font-family:Georgia,serif; }
    .slip .row { display:flex; justify-content:space-between; padding:3px 0; border-bottom:1px dashed #EAE2D3; }
    .slip .net { display:flex; justify-content:space-between; padding-top:8px; margin-top:6px; border-top:2px solid var(--navy); font-weight:700; font-size:14px; color:var(--teal); }
    footer.lic-foot { margin-top:18px; padding-top:10px; border-top:1px solid var(--border); display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; font-size:11px; color:var(--muted); user-select:none; }
    .tamper-msg { display:none; padding:28px; background:#F8E7E4; border:2px solid #A14B40; color:#8A3B31; border-radius:12px; font-weight:600; text-align:center; margin-top:20px; }
    @media print { .no-print { display:none !important; } body { background:#fff; padding:8px; } @page { size:landscape; margin:10mm; } }
  </style>
</head>
<body>
  <div class="wm-overlay" id="wm-grid" aria-hidden="true"></div>
  <div class="wrap" id="app-root">
    <div class="lic-banner" id="lic-banner">
      <span>Licensed Single-Company Copy · <strong>${safeMeta.email}</strong></span>
      <span>Order: <strong>${safeMeta.orderRef}</strong> · License: <strong>${safeMeta.licenseId}</strong> · Issued: ${safeMeta.issuedDate}</span>
    </div>
    <header>
      <div>
        <h1 id="co-title"></h1>
        <div class="sub" id="co-sub"></div>
      </div>
      <div class="no-print"><button onclick="window.print()">Print Register &amp; Payslips</button></div>
    </header>
    <div class="scroll"><table id="reg-table"></table></div>
    <div class="slip-grid" id="slip-grid"></div>
    <footer class="lic-foot" id="lic-foot">
      <span>Philippine Salary &amp; Payroll Pro by The Idea Shelf · Licensed to ${safeMeta.email} (${safeMeta.orderRef}). Redistribution or resale is prohibited. Verify latest SSS/PhilHealth/Pag-IBIG/BIR circulars prior to statutory remittance.</span>
      <span style="font-family:monospace;">SIG:${safeMeta.sig}</span>
    </footer>
  </div>
  <div class="tamper-msg" id="tamper-msg">License watermark integrity check failed. Please re-download your licensed copy from The Idea Shelf → My Shelf.</div>
  <script>
    (function(){
      var LICENSE_TEXT = ${JSON.stringify(`${license.email} · ${license.orderRef}`)};
      var SIG = ${JSON.stringify(sig)};
      var DATA = ${safeJson};
      var esc = function(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
      var php = function(n){ return 'PHP ' + Number(n||0).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2}); };
      var wm = document.getElementById('wm-grid');
      if (wm) { var h=''; for (var i=0;i<18;i++) h+='<span>'+esc(LICENSE_TEXT)+'</span>'; wm.innerHTML=h; }
      document.addEventListener('contextmenu', function(e){ e.preventDefault(); });
      document.addEventListener('keydown', function(e){
        var k=(e.key||'').toLowerCase();
        if (e.key==='F12'||((e.ctrlKey||e.metaKey)&&(k==='u'||k==='s'||(e.shiftKey&&(k==='i'||k==='j'||k==='c'))))) e.preventDefault();
      });
      setInterval(function(){
        var b=document.getElementById('lic-banner'), f=document.getElementById('lic-foot'), r=document.getElementById('app-root'), t=document.getElementById('tamper-msg');
        if (!b||!f||b.textContent.indexOf(${JSON.stringify(license.orderRef)})===-1||f.textContent.indexOf(SIG)===-1){ if(r)r.style.display='none'; if(t)t.style.display='block'; }
      }, 4000);
      document.getElementById('co-title').textContent = DATA.companyName;
      document.getElementById('co-sub').textContent = 'Cutoff: ' + DATA.cutoffLabel + ' · Frequency: ' + DATA.payFrequency;
      var totGross=0, totSSS=0, totPH=0, totPI=0, totTax=0, totNet=0;
      var body = DATA.rows.map(function(x){
        totGross+=Number(x.grossPay||0); totSSS+=Number(x.sss||0); totPH+=Number(x.philHealth||0); totPI+=Number(x.pagIbig||0); totTax+=Number(x.withholdingTax||0); totNet+=Number(x.netPay||0);
        return '<tr><td><strong>'+esc(x.name)+'</strong><br><span style="color:var(--muted);font-size:11px">'+esc(x.role)+'</span></td>'
          +'<td>'+php(x.basicPeriod)+'</td><td>'+php(x.overtimePay)+'</td><td>'+php(x.allowances)+'</td><td>'+php(x.grossPay)+'</td>'
          +'<td>'+php(x.sss)+'</td><td>'+php(x.philHealth)+'</td><td>'+php(x.pagIbig)+'</td><td>'+php(x.withholdingTax)+'</td><td><strong>'+php(x.netPay)+'</strong></td></tr>';
      }).join('');
      document.getElementById('reg-table').innerHTML = '<thead><tr><th>Employee</th><th>Basic</th><th>OT</th><th>Allow.</th><th>Gross</th><th>SSS</th><th>PhilHealth</th><th>Pag-IBIG</th><th>W/Tax</th><th>Net Pay</th></tr></thead><tbody>'+body+'</tbody><tfoot><tr><td>TOTAL ('+DATA.rows.length+')</td><td colspan="3"></td><td>'+php(totGross)+'</td><td>'+php(totSSS)+'</td><td>'+php(totPH)+'</td><td>'+php(totPI)+'</td><td>'+php(totTax)+'</td><td>'+php(totNet)+'</td></tr></tfoot>';
      document.getElementById('slip-grid').innerHTML = DATA.rows.map(function(x){
        return '<div class="slip"><h3>'+esc(x.name)+'</h3><div class="sub" style="margin-bottom:8px">'+esc(x.role)+' · '+esc(DATA.cutoffLabel)+'</div>'
          +'<div class="row"><span>Basic Pay</span><span>'+php(x.basicPeriod)+'</span></div>'
          +'<div class="row"><span>Overtime Pay</span><span>'+php(x.overtimePay)+'</span></div>'
          +'<div class="row"><span>Allowances</span><span>'+php(x.allowances)+'</span></div>'
          +'<div class="row"><span>Leave/Absent Deduction</span><span>- '+php(x.leaveDeduction)+'</span></div>'
          +'<div class="row"><span><strong>Gross Pay</strong></span><span><strong>'+php(x.grossPay)+'</strong></span></div>'
          +'<div class="row"><span>SSS / PhilHealth / Pag-IBIG</span><span>- '+php(Number(x.sss)+Number(x.philHealth)+Number(x.pagIbig))+'</span></div>'
          +'<div class="row"><span>Withholding Tax</span><span>- '+php(x.withholdingTax)+'</span></div>'
          +'<div class="row"><span>Other Deductions</span><span>- '+php(x.otherDeductions)+'</span></div>'
          +'<div class="net"><span>Net Take-Home Pay</span><span>'+php(x.netPay)+'</span></div></div>';
      }).join('');
    })();
  </script>
</body>
</html>`;
}

export interface StatsSnapshotPayload {
  studyTitle: string;
  alpha: number;
  summaryBlocks: Array<{
    heading: string;
    subtitle: string;
    rows: Array<{ label: string; value: string }>;
    interpretation?: string;
  }>;
}

export function buildLicensedStatsHtml(snapshot: StatsSnapshotPayload, license: VerifiedBuyerLicense): string {
  const issuedDate = new Date().toISOString().slice(0, 10);
  const sig = signLicense(license);
  const safeMeta = {
    email: escapeHtml(license.email),
    orderRef: escapeHtml(license.orderRef),
    licenseId: escapeHtml(license.licenseId),
    issuedDate: escapeHtml(issuedDate),
    sig: escapeHtml(sig),
  };
  const blocksHtml = (Array.isArray(snapshot.summaryBlocks) ? snapshot.summaryBlocks : [])
    .slice(0, 20)
    .map((b) => {
      const rows = (Array.isArray(b.rows) ? b.rows : [])
        .slice(0, 60)
        .map((r) => `<tr><td>${escapeHtml(r.label)}</td><td class="num">${escapeHtml(r.value)}</td></tr>`)
        .join('');
      return `<section class="card"><h2>${escapeHtml(b.heading)}</h2><p class="sub">${escapeHtml(b.subtitle)}</p><table><tbody>${rows}</tbody></table>${b.interpretation ? `<p class="interp">${escapeHtml(b.interpretation)}</p>` : ''}</section>`;
    })
    .join('');

  return `<!doctype html>
<html lang="en" data-license-id="${safeMeta.licenseId}" data-order-ref="${safeMeta.orderRef}" data-license-sig="${safeMeta.sig}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <meta name="robots" content="noindex,nofollow" />
  <title>${escapeHtml(snapshot.studyTitle || 'Statistical Report')} — Licensed Report (${safeMeta.licenseId})</title>
  <!-- LICENSED COPY: ${safeMeta.email} | Order: ${safeMeta.orderRef} | License: ${safeMeta.licenseId} | Sig: ${safeMeta.sig} -->
  <style>
    :root { --navy:#17243B; --teal:#147D78; --ivory:#FAF4E8; --border:#E4DAC7; --muted:#5F6878; }
    * { box-sizing:border-box; }
    body { margin:0; padding:24px; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--ivory); color:var(--navy); }
    .lic-banner { display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; background:var(--navy); color:#F8F4EC; border-radius:10px; padding:9px 14px; font-size:11px; margin-bottom:16px; user-select:none; }
    .lic-banner strong { color:#E9A84A; }
    .wm-overlay { position:fixed; inset:0; pointer-events:none; z-index:0; opacity:0.045; display:flex; flex-wrap:wrap; align-content:space-around; justify-content:space-around; transform:rotate(-22deg) scale(1.2); user-select:none; overflow:hidden; }
    .wm-overlay span { font-family:monospace; font-size:13px; font-weight:700; color:#17243B; margin:48px 36px; white-space:nowrap; }
    .wrap { max-width:960px; margin:0 auto; position:relative; z-index:1; }
    header { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; border-bottom:2px solid var(--border); padding-bottom:14px; margin-bottom:18px; }
    h1 { margin:0; font-size:24px; font-family:Georgia,serif; }
    h2 { margin:0; font-size:17px; font-family:Georgia,serif; }
    .sub { color:var(--muted); font-size:12px; margin:4px 0 12px; }
    button { background:var(--teal); color:#fff; border:none; border-radius:8px; padding:8px 14px; font-weight:600; font-size:13px; cursor:pointer; }
    .card { background:#fff; border:1px solid var(--border); border-radius:12px; padding:18px; margin-bottom:16px; page-break-inside:avoid; }
    table { width:100%; border-collapse:collapse; font-size:13px; }
    td { border-bottom:1px solid var(--border); padding:7px 6px; }
    td.num { text-align:right; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-weight:600; }
    .interp { margin:12px 0 0; padding:10px 12px; border-left:3px solid var(--teal); background:#F1F8F7; font-size:12px; line-height:1.5; }
    footer.lic-foot { margin-top:18px; padding-top:10px; border-top:1px solid var(--border); display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; font-size:11px; color:var(--muted); user-select:none; }
    .tamper-msg { display:none; padding:28px; background:#F8E7E4; border:2px solid #A14B40; color:#8A3B31; border-radius:12px; font-weight:600; text-align:center; margin-top:20px; }
    @media print { .no-print { display:none !important; } body { background:#fff; padding:8px; } }
  </style>
</head>
<body>
  <div class="wm-overlay" id="wm-grid" aria-hidden="true"></div>
  <div class="wrap" id="app-root">
    <div class="lic-banner" id="lic-banner">
      <span>Licensed Single-Researcher Copy · <strong>${safeMeta.email}</strong></span>
      <span>Order: <strong>${safeMeta.orderRef}</strong> · License: <strong>${safeMeta.licenseId}</strong> · Issued: ${safeMeta.issuedDate}</span>
    </div>
    <header>
      <div>
        <h1>${escapeHtml(snapshot.studyTitle || 'Research Statistics Report')}</h1>
        <div class="sub">Significance level α = ${escapeHtml(String(snapshot.alpha ?? 0.05))} · Generated offline report</div>
      </div>
      <div class="no-print"><button onclick="window.print()">Print / Save PDF</button></div>
    </header>
    ${blocksHtml || '<p class="sub">No analysis blocks included in this snapshot.</p>'}
    <footer class="lic-foot" id="lic-foot">
      <span>Research Statistics Calculator Pro by The Idea Shelf · Licensed to ${safeMeta.email} (${safeMeta.orderRef}). Redistribution or resale is prohibited.</span>
      <span style="font-family:monospace;">SIG:${safeMeta.sig}</span>
    </footer>
  </div>
  <div class="tamper-msg" id="tamper-msg">License watermark integrity check failed. Please re-download your licensed copy from The Idea Shelf → My Shelf.</div>
  <script>
    (function(){
      var LICENSE_TEXT = ${JSON.stringify(`${license.email} · ${license.orderRef}`)};
      var SIG = ${JSON.stringify(sig)};
      var wm = document.getElementById('wm-grid');
      if (wm) { var h=''; for (var i=0;i<18;i++) h+='<span>'+LICENSE_TEXT.replace(/</g,'&lt;')+'</span>'; wm.innerHTML=h; }
      document.addEventListener('contextmenu', function(e){ e.preventDefault(); });
      document.addEventListener('keydown', function(e){
        var k=(e.key||'').toLowerCase();
        if (e.key==='F12'||((e.ctrlKey||e.metaKey)&&(k==='u'||k==='s'||(e.shiftKey&&(k==='i'||k==='j'||k==='c'))))) e.preventDefault();
      });
      setInterval(function(){
        var b=document.getElementById('lic-banner'), f=document.getElementById('lic-foot'), r=document.getElementById('app-root'), t=document.getElementById('tamper-msg');
        if (!b||!f||b.textContent.indexOf(${JSON.stringify(license.orderRef)})===-1||f.textContent.indexOf(SIG)===-1){ if(r)r.style.display='none'; if(t)t.style.display='block'; }
      }, 4000);
    })();
  </script>
</body>
</html>`;
}
