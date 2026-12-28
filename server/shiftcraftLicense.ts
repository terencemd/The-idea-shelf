import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { APP_CONFIG } from './config.ts';

interface FirebaseClientConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

let cachedFbConfig: FirebaseClientConfig | null = null;

function getFirebaseConfig(): FirebaseClientConfig {
  if (!cachedFbConfig) {
    const raw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8');
    cachedFbConfig = JSON.parse(raw) as FirebaseClientConfig;
  }
  return cachedFbConfig;
}

export interface VerifiedBuyerLicense {
  uid: string;
  email: string;
  orderId: string;
  orderRef: string;
  licenseId: string;
  issuedAt: string;
  isAdminBypass?: boolean;
}

export async function verifyFirebaseIdToken(idToken: string): Promise<{ uid: string; email: string; emailVerified: boolean } | null> {
  const cfg = getFirebaseConfig();
  try {
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cfg.apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const u = data.users?.[0];
    if (!u?.localId || !u?.email) return null;
    return {
      uid: u.localId,
      email: u.email,
      emailVerified: Boolean(u.emailVerified),
    };
  } catch {
    return null;
  }
}

export type ServerLicensedProductId =
  | 'shiftcraft'
  | 'rentfolio'
  | 'ph-salary-payroll-pro'
  | 'research-stats-pro'
  | 'med-board-qbank'
  | 'medledger'
  | 'anatomy-sketchbook'
  | 'philippines-we-once-knew'
  | 'radiology-phrasebook';

const PRODUCT_META: Record<ServerLicensedProductId, { label: string; prefix: string }> = {
  shiftcraft: { label: 'ShiftCraft', prefix: 'SHF' },
  rentfolio: { label: 'Rentfolio', prefix: 'RNT' },
  'ph-salary-payroll-pro': { label: 'Payroll Calculator Pro', prefix: 'PAY' },
  'research-stats-pro': { label: 'Research Stats Pro', prefix: 'RST' },
  'med-board-qbank': { label: 'Medical Board Exam Question Bank', prefix: 'MBQ' },
  medledger: { label: 'MedLedger', prefix: 'MDL' },
  'anatomy-sketchbook': { label: 'The Radiology Sketchbook', prefix: 'RSK' },
  'philippines-we-once-knew': { label: 'Philippines in Photographs', prefix: 'PIP' },
  'radiology-phrasebook': { label: 'The Radiology Reporting Phrasebook', prefix: 'RPB' },
};

export async function fetchProductEntitlement(
  idToken: string,
  targetProductId: ServerLicensedProductId,
): Promise<{ license: VerifiedBuyerLicense | null; statusCode: number; error?: string }> {
  const identity = await verifyFirebaseIdToken(idToken);
  if (!identity) {
    return { license: null, statusCode: 401, error: 'Invalid or expired sign-in session. Please sign in again.' };
  }
  if (!identity.emailVerified) {
    return { license: null, statusCode: 403, error: 'A verified email address is required to download licensed software.' };
  }

  const { label, prefix } = PRODUCT_META[targetProductId];
  const cfg = getFirebaseConfig();
  const entitlementId = `${identity.uid}_${targetProductId}`;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}/documents/productEntitlements/${encodeURIComponent(entitlementId)}`;

  try {
    const fsRes = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
    });

    if (fsRes.ok) {
      const doc = (await fsRes.json()) as {
        fields?: Record<string, { stringValue?: string; integerValue?: string; doubleValue?: number }>;
      };
      const f = doc.fields || {};
      const status = f.status?.stringValue;
      const productId = f.productId?.stringValue;
      const ownerUid = f.userId?.stringValue;

      if (productId === targetProductId && status === 'active' && ownerUid === identity.uid) {
        return {
          statusCode: 200,
          license: {
            uid: identity.uid,
            email: f.userEmail?.stringValue || identity.email,
            orderId: f.orderId?.stringValue || '',
            orderRef: f.orderRef?.stringValue || 'VERIFIED',
            licenseId: f.licenseId?.stringValue || `${prefix}-VERIFIED`,
            issuedAt: f.issuedAt?.stringValue || new Date().toISOString(),
          },
        };
      }
      return { license: null, statusCode: 403, error: `Your ${label} license is not currently active.` };
    }

    // Allow verified platform owner to download a watermarked owner test copy
    if (identity.email.toLowerCase() === APP_CONFIG.adminEmail) {
      return {
        statusCode: 200,
        license: {
          uid: identity.uid,
          email: identity.email,
          orderId: 'owner_preview',
          orderRef: 'OWNER-COPY',
          licenseId: `${prefix}-${new Date().getFullYear()}-OWNER001`,
          issuedAt: new Date().toISOString(),
          isAdminBypass: true,
        },
      };
    }

    return {
      license: null,
      statusCode: 403,
      error: `No verified ${label} purchase found for this account. Complete QR Ph checkout and wait for owner approval.`,
    };
  } catch {
    return { license: null, statusCode: 502, error: 'Could not verify license status right now. Please try again.' };
  }
}

export async function fetchShiftCraftEntitlement(idToken: string) {
  return fetchProductEntitlement(idToken, 'shiftcraft');
}

function escapeHtml(input: string): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface RosterSnapshotPayload {
  workspaceName: string;
  periodLabel: string;
  visibleDates: string[];
  shiftTemplates: Array<{
    id: string;
    code: string;
    name: string;
    startTime: string;
    endTime: string;
    paidHours: number;
    color: string;
    isOff: boolean;
  }>;
  employees: Array<{
    id: string;
    name: string;
    role: string;
    department?: string;
  }>;
  assignments: Record<string, string>;
  leaves: Array<{
    employeeId: string;
    type: string;
    startDate: string;
    endDate: string;
  }>;
}

export function buildLicensedShiftCraftHtml(snapshot: RosterSnapshotPayload, license: VerifiedBuyerLicense): string {
  const issuedStamp = new Date().toISOString();
  const sigPayload = `${license.licenseId}|${license.email}|${license.orderRef}|${license.issuedAt}`;
  const signature = crypto
    .createHmac('sha256', APP_CONFIG.sessionSecret)
    .update(sigPayload)
    .digest('hex')
    .slice(0, 32)
    .toUpperCase();

  const safeDataJson = JSON.stringify({
    workspaceName: String(snapshot.workspaceName || 'ShiftCraft Duty Roster').slice(0, 120),
    periodLabel: String(snapshot.periodLabel || '').slice(0, 80),
    visibleDates: (Array.isArray(snapshot.visibleDates) ? snapshot.visibleDates : []).slice(0, 62),
    shiftTemplates: (Array.isArray(snapshot.shiftTemplates) ? snapshot.shiftTemplates : []).slice(0, 40),
    employees: (Array.isArray(snapshot.employees) ? snapshot.employees : []).slice(0, 200),
    assignments: snapshot.assignments && typeof snapshot.assignments === 'object' ? snapshot.assignments : {},
    leaves: (Array.isArray(snapshot.leaves) ? snapshot.leaves : []).slice(0, 500),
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
  <title>${escapeHtml(snapshot.workspaceName || 'ShiftCraft')} — Licensed Roster (${safeLicenseMeta.licenseId})</title>
  <!-- LICENSED COPY: ${safeLicenseMeta.email} | Order: ${safeLicenseMeta.orderRef} | License: ${safeLicenseMeta.licenseId} | Sig: ${safeLicenseMeta.sig} -->
  <style>
    :root { --navy:#17243B; --teal:#147D78; --ivory:#FAF4E8; --cream:#FCF1DD; --border:#E4DAC7; --muted:#5F6878; }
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
    button { background:var(--teal); color:#fff; border:none; border-radius:8px; padding:8px 14px; font-weight:600; font-size:13px; cursor:pointer; }
    button.sec { background:#fff; color:var(--navy); border:1px solid var(--border); }
    .toolbar { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px; align-items:center; user-select:none; }
    .brush { padding:5px 11px; border-radius:7px; border:1px solid var(--border); background:#fff; color:var(--navy); font-size:12px; font-weight:700; cursor:pointer; }
    .brush.active { outline:2px solid var(--navy); }
    .scroll { overflow-x:auto; background:#fff; border:1px solid var(--border); border-radius:12px; }
    table { width:100%; border-collapse:collapse; font-size:12px; }
    th, td { border:1px solid var(--border); padding:8px 6px; text-align:center; }
    th { background:var(--navy); color:#fff; font-weight:600; user-select:none; }
    th.emp, td.emp { text-align:left; min-width:190px; position:sticky; left:0; background:#fff; z-index:1; }
    th.emp { background:var(--navy); z-index:2; }
    td.cell { cursor:pointer; font-weight:700; user-select:none; min-width:52px; }
    .c-teal { background:#E1F3F2; color:#0F5C59; }
    .c-amber { background:#FDF0D5; color:#8B5E1A; }
    .c-navy { background:#E4E9F2; color:#17243B; }
    .c-sage { background:#E8F1E4; color:#2F5B2A; }
    .c-rose { background:#F8E7E4; color:#8A3B31; }
    .c-slate { background:#F2ECE0; color:#5F6878; }
    .legend { display:flex; flex-wrap:wrap; gap:10px; margin-top:16px; font-size:12px; user-select:none; }
    .leg-item { display:inline-flex; align-items:center; gap:6px; padding:4px 10px; border:1px solid var(--border); border-radius:8px; background:#fff; }
    .chip { font-weight:700; padding:2px 7px; border-radius:5px; }
    footer.lic-foot { margin-top:18px; padding-top:10px; border-top:1px solid var(--border); display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; font-size:11px; color:var(--muted); user-select:none; }
    .tamper-msg { display:none; padding:28px; background:#F8E7E4; border:2px solid #A14B40; color:#8A3B31; border-radius:12px; font-weight:600; text-align:center; margin-top:20px; }
    @media print { .no-print { display:none !important; } body { background:#fff; padding:8px; } .wm-overlay { opacity:0.06; } @page { size:landscape; margin:10mm; } }
  </style>
</head>
<body>
  <div class="wm-overlay" id="wm-grid" aria-hidden="true"></div>
  <div class="wrap" id="app-root">
    <div class="lic-banner" id="lic-banner">
      <span>Licensed Single-Team Copy · <strong>${safeLicenseMeta.email}</strong></span>
      <span>Order: <strong>${safeLicenseMeta.orderRef}</strong> · License: <strong>${safeLicenseMeta.licenseId}</strong> · Issued: ${safeLicenseMeta.issuedDate}</span>
    </div>
    <header>
      <div>
        <h1 id="ws-title"></h1>
        <div class="sub" id="ws-sub"></div>
      </div>
      <div class="no-print" style="display:flex;gap:8px;">
        <button class="sec" onclick="window.print()">Print / Save PDF</button>
        <button onclick="resetLocal()">Reset Snapshot</button>
      </div>
    </header>
    <div class="toolbar no-print" id="brush-bar"></div>
    <div class="scroll"><table id="roster-table"></table></div>
    <div class="legend" id="legend"></div>
    <footer class="lic-foot" id="lic-foot">
      <span>ShiftCraft by The Idea Shelf · Licensed to ${safeLicenseMeta.email} (${safeLicenseMeta.orderRef}). Redistribution or resale is prohibited.</span>
      <span style="font-family:monospace;">SIG:${safeLicenseMeta.sig}</span>
    </footer>
  </div>
  <div class="tamper-msg" id="tamper-msg">License watermark integrity check failed. Please re-download your licensed copy from The Idea Shelf → My Shelf.</div>
  <script>
    (function(){
      var LICENSE_TEXT = ${JSON.stringify(`${license.email} · ${license.orderRef}`)};
      var SIG = ${JSON.stringify(signature)};
      var SNAPSHOT = ${safeDataJson};
      var KEY = 'sc_lic_' + ${JSON.stringify(license.licenseId)} + '_' + (SNAPSHOT.visibleDates[0] || '');
      var assignments = Object.assign({}, SNAPSHOT.assignments);
      try { var s = localStorage.getItem(KEY); if (s) assignments = JSON.parse(s); } catch (e) {}
      var activeBrush = SNAPSHOT.shiftTemplates[0] ? SNAPSHOT.shiftTemplates[0].id : '';
      var days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
      var tplMap = new Map(SNAPSHOT.shiftTemplates.map(function(t){ return [t.id, t]; }));

      // Populate subtle tiled watermark
      var wm = document.getElementById('wm-grid');
      if (wm) {
        var htmlWm = '';
        for (var i = 0; i < 18; i++) htmlWm += '<span>' + LICENSE_TEXT.replace(/</g,'&lt;') + '</span>';
        wm.innerHTML = htmlWm;
      }

      // Casual copy / inspection deterrence (keeps roster painting usable)
      document.addEventListener('contextmenu', function(e){ e.preventDefault(); });
      document.addEventListener('keydown', function(e){
        var k = (e.key || '').toLowerCase();
        if (e.key === 'F12' || ((e.ctrlKey || e.metaKey) && (k === 'u' || k === 's' || (e.shiftKey && (k === 'i' || k === 'j' || k === 'c'))))) {
          e.preventDefault();
        }
      });

      // Light DOM watermark check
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

      document.getElementById('ws-title').textContent = SNAPSHOT.workspaceName;
      document.getElementById('ws-sub').textContent = 'Licensed Offline Roster · ' + SNAPSHOT.periodLabel;

      function save() { try { localStorage.setItem(KEY, JSON.stringify(assignments)); } catch (e) {} }
      window.resetLocal = function() { assignments = Object.assign({}, SNAPSHOT.assignments); save(); render(); };
      function isLeave(empId, dk) { return SNAPSHOT.leaves.find(function(l){ return l.employeeId === empId && dk >= l.startDate && dk <= l.endDate; }); }
      function renderBrush() {
        var bar = document.getElementById('brush-bar');
        bar.innerHTML = '<span style="font-size:12px;font-weight:600;color:var(--muted)">Paint brush:</span>';
        SNAPSHOT.shiftTemplates.forEach(function(t){
          var b = document.createElement('button');
          b.className = 'brush c-' + t.color + (activeBrush === t.id ? ' active' : '');
          b.textContent = t.code + ' · ' + t.name;
          b.onclick = function(){ activeBrush = t.id; renderBrush(); };
          bar.appendChild(b);
        });
        var clr = document.createElement('button');
        clr.className = 'brush' + (activeBrush === '' ? ' active' : '');
        clr.textContent = 'Erase';
        clr.onclick = function(){ activeBrush = ''; renderBrush(); };
        bar.appendChild(clr);
      }
      function render() {
        var tbl = document.getElementById('roster-table');
        var html = '<thead><tr><th class="emp">Employee</th>';
        SNAPSHOT.visibleDates.forEach(function(dk){
          var d = new Date(dk + 'T00:00:00');
          html += '<th>' + days[d.getDay()] + '<br>' + (d.getMonth()+1) + '/' + d.getDate() + '</th>';
        });
        html += '<th>Hours</th></tr></thead><tbody>';
        SNAPSHOT.employees.forEach(function(emp){
          var hrs = 0;
          html += '<tr><td class="emp"><strong>' + String(emp.name).replace(/</g,'&lt;') + '</strong><br><span style="color:var(--muted);font-size:11px">' + String(emp.role || '').replace(/</g,'&lt;') + '</span></td>';
          SNAPSHOT.visibleDates.forEach(function(dk){
            var lv = isLeave(emp.id, dk);
            if (lv) { html += '<td class="c-rose">' + String(lv.type).slice(0,3).toUpperCase() + '</td>'; return; }
            var k = emp.id + '::' + dk;
            var t = tplMap.get(assignments[k] || '');
            if (t) hrs += Number(t.paidHours || 0);
            html += '<td class="cell ' + (t ? 'c-' + t.color : '') + '" data-k="' + k.replace(/"/g,'&quot;') + '">' + (t ? t.code : '') + '</td>';
          });
          html += '<td><strong>' + hrs.toFixed(1) + 'h</strong></td></tr>';
        });
        html += '</tbody>';
        tbl.innerHTML = html;
        tbl.querySelectorAll('td.cell').forEach(function(td){
          td.onclick = function(){
            var k = td.getAttribute('data-k');
            if (activeBrush === '') delete assignments[k];
            else assignments[k] = activeBrush;
            save(); render();
          };
        });
        document.getElementById('legend').innerHTML = SNAPSHOT.shiftTemplates.map(function(t){
          return '<span class="leg-item"><span class="chip c-' + t.color + '">' + t.code + '</span> ' + String(t.name).replace(/</g,'&lt;') + (t.isOff ? '' : ' (' + t.startTime + '–' + t.endTime + ', ' + t.paidHours + 'h)') + '</span>';
        }).join('');
      }
      renderBrush();
      render();
    })();
  </script>
</body>
</html>`;
}
