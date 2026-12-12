import {
  formatFullDestination,
  formatFullOrigin,
  type Shipment,
  type TrackingUpdate,
} from '../data/shipmentRepository';

const COMPANY = {
  name: 'Haultrex Logistics',
  address: '427 Harborview Ave, Seattle, WA 98101, USA',
  email: 'support@haultrex.com',
  website: typeof window !== 'undefined' ? window.location.origin : 'https://haultrex.com',
};

const BANNER_ASSET = '/src/assets/images/hero_freight_corridor_1797091909081.jpg';

export type InvoiceEvent = {
  status: string;
  location: string;
  description: string;
  timestamp: string;
};

export type InvoiceRecord = {
  tracking_number: string;
  status: string;
  mode: string;
  carrier: string;
  origin_city: string;
  origin_country: string;
  destination_city: string;
  destination_country: string;
  created_at: string;
  pickup_date: string | null;
  estimated_delivery: string | null;
  weight?: number | string | null;
  id?: number | string | null;
  package_count?: number | null;
  dimensions?: string | null;
  cost?: number | string | null;
  clearance_cost?: number | string | null;
  amount_paid?: number | string | null;
  payment_status?: string | null;
  payment_method?: string | null;
  payment_reference?: string | null;
  departure_date?: string | null;
  product_name?: string | null;
  package_description?: string | null;
  sender_name?: string | null;
  sender_address?: string | null;
  sender_phone?: string | null;
  recipient_name?: string | null;
  recipient_address?: string | null;
  recipient_phone?: string | null;
  recipient_email?: string | null;
};

export function shipmentToInvoiceRecord(s: Shipment): InvoiceRecord {
  const customFee = Number(s.customFee) || 0;
  const total = Number(s.total) || 0;
  const baseCost = Math.max(0, total - customFee);

  return {
    id: s.id,
    tracking_number: s.tracking,
    status: s.status,
    mode: s.mode,
    carrier: s.carrier,
    origin_city: s.originCity,
    origin_country: s.originCountry,
    destination_city: s.destinationCity,
    destination_country: s.destinationCountry,
    created_at: s.created,
    pickup_date: s.pickup || null,
    estimated_delivery: s.estimated || null,
    weight: s.weight || null,
    package_count: Number.parseInt(s.packages, 10) || 1,
    dimensions: s.dimensions || null,
    cost: baseCost,
    clearance_cost: customFee,
    amount_paid: Number(s.paid) || 0,
    payment_status: s.paymentStatus,
    payment_method: s.paymentMethod,
    payment_reference: s.paymentReference,
    departure_date: s.pickup || s.created,
    product_name: s.cargo || `${s.mode} Freight`,
    sender_name: s.sender,
    sender_address: formatFullOrigin(s),
    sender_phone: s.senderPhone,
    recipient_name: s.recipient,
    recipient_address: formatFullDestination(s),
    recipient_phone: s.recipientPhone,
    recipient_email: s.recipientEmail,
  };
}

function esc(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function place(city?: string | null, country?: string | null): string {
  return [city, country].filter(Boolean).join(', ');
}

function stamp(value: string | null | undefined): string {
  if (!value) return 'N/A';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'N/A'
    : date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
}

function dayLabel(value: string | null | undefined): string {
  if (!value) return '--';
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? '--'
    : new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(date);
}

function money(value: number | null): string {
  return value === null ? '--' : `$${value.toFixed(2)}`;
}

function weightText(value: unknown): string {
  const text = String(value ?? '').trim();
  if (!text) return '';
  return /[a-z]/i.test(text) ? text : `${text} kg`;
}

function toNumber(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

const CODE128 =
  '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(
    ' '
  );

export function barcodeSvg(text: string, moduleWidth = 1.2, height = 50): string {
  const safeText = text || 'HTX-000000';
  const values: number[] = [104];
  for (const char of safeText) {
    const code = char.charCodeAt(0);
    values.push(code >= 32 && code <= 126 ? code - 32 : 31);
  }
  let checksum = values[0];
  for (let i = 1; i < values.length; i += 1) {
    checksum += values[i] * i;
  }
  values.push(checksum % 103, 106);

  const quiet = 10;
  let x = quiet;
  let bars = '';
  for (const value of values) {
    const widths = (CODE128[value] ?? '').split('').map(Number);
    widths.forEach((width, i) => {
      if (i % 2 === 0) {
        bars += `<rect x="${x}" y="0" width="${width}" height="${height}"/>`;
      }
      x += width;
    });
  }
  const totalModules = x + quiet;
  const label = 16;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalModules} ${height + label}" width="${(totalModules * moduleWidth).toFixed(1)}" height="${height + label}" preserveAspectRatio="none" shape-rendering="crispEdges" style="max-width:100%;height:auto"><g fill="#191919">${bars}</g><text x="${totalModules / 2}" y="${height + 12}" text-anchor="middle" font-family="monospace" font-size="10" fill="#191919">${esc(safeText)}</text></svg>`;
}

const ICONS = {
  package:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
  logo:
    '<svg width="34" height="34" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="5" fill="#191919"/><path d="M6.5 7.5H11.5L14 12L11.5 16.5H6.5L9 12L6.5 7.5Z" fill="#EF3B24"/><path d="M13 7.5H16.5L19 12L16.5 16.5H13L15.5 12L13 7.5Z" fill="#F9F9F9"/></svg>',
  officialStamp: (dateStr: string) =>
    `<svg width="142" height="142" viewBox="0 0 150 150" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="75" cy="75" r="68" stroke="#191919" stroke-width="3" stroke-dasharray="6 3"/><circle cx="75" cy="75" r="56" stroke="#EF3B24" stroke-width="2"/><text x="75" y="48" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" font-weight="700" fill="#191919" letter-spacing="1.5">HAULTREX</text><text x="75" y="71" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="700" fill="#EF3B24" letter-spacing="1">VERIFIED</text><text x="75" y="88" text-anchor="middle" font-family="Arial,sans-serif" font-size="9" font-weight="700" fill="#191919" letter-spacing="1">DISPATCH STAMP</text><text x="75" y="108" text-anchor="middle" font-family="monospace" font-size="8.5" fill="#616161">${esc(dateStr)}</text></svg>`,
  dutyStamp:
    '<svg width="110" height="110" viewBox="0 0 110 110" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="6" y="24" width="98" height="62" rx="4" stroke="#EF3B24" stroke-width="2.5"/><rect x="11" y="29" width="88" height="52" rx="2" stroke="#EF3B24" stroke-width="1" stroke-dasharray="3 2"/><text x="55" y="48" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" font-weight="700" fill="#EF3B24" letter-spacing="1">WAYBILL</text><text x="55" y="63" text-anchor="middle" font-family="Arial,sans-serif" font-size="9" font-weight="700" fill="#191919">CLEARED</text><text x="55" y="75" text-anchor="middle" font-family="monospace" font-size="8" fill="#616161">SEATTLE HQ</text></svg>',
};

function buildInvoice(record: InvoiceRecord, updates: InvoiceEvent[]): string {
  const accent = '#EF3B24';
  const ink = '#191919';
  const muted = '#616161';
  const origin = (p: string) => (p.startsWith('/') ? window.location.origin + p : p);

  const tracking = record.tracking_number;
  const originText = place(record.origin_city, record.origin_country);
  const destinationText = place(record.destination_city, record.destination_country);

  const cost = toNumber(record.cost);
  const clearance = toNumber(record.clearance_cost);
  const total = cost === null && clearance === null ? null : (cost ?? 0) + (clearance ?? 0);
  const paid = toNumber(record.amount_paid) ?? 0;
  const balanceDue = total === null ? null : Math.max(0, total - paid);

  const status = record.status.replace(/[_-]+/g, ' ').toUpperCase();
  const service = record.mode ? record.mode.charAt(0).toUpperCase() + record.mode.slice(1) : 'Standard';
  const latest = updates[0]?.location;
  const now = new Date();
  const shortDate = now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });

  const companyLines = [
    `<p><strong>Address:</strong> ${esc(COMPANY.address)}</p>`,
    `<p class="break"><strong>Email:</strong> ${esc(COMPANY.email)}</p>`,
    `<p class="break"><strong>Company Website:</strong> ${esc(COMPANY.website)}</p>`,
  ].join('');

  const senderOffice = record.origin_city || 'Origin';
  const recipientOffice = record.destination_city || 'Destination';
  const bookingMode = record.payment_status === 'Paid' ? 'Prepaid' : 'To Pay';

  const description = record.package_description
    ? esc(record.package_description)
    : [
        `<div><strong>Service:</strong> ${esc(service)} Freight</div>`,
        record.carrier && `<div><strong>Carrier:</strong> ${esc(record.carrier)}</div>`,
        originText &&
          destinationText &&
          `<div><strong>Route:</strong> ${esc(originText)} &rarr; ${esc(destinationText)}</div>`,
        record.package_count && record.package_count > 0
          ? `<div><strong>Packages:</strong> ${esc(record.package_count)}</div>`
          : '',
        weightText(record.weight) && `<div><strong>Weight:</strong> ${esc(weightText(record.weight))}</div>`,
        record.dimensions && `<div><strong>Dimensions:</strong> ${esc(record.dimensions)}</div>`,
        record.estimated_delivery &&
          `<div><strong>Est. Delivery:</strong> ${esc(dayLabel(record.estimated_delivery))}</div>`,
        latest && `<div><strong>Latest location:</strong> ${esc(latest)}</div>`,
      ]
        .filter(Boolean)
        .join('');

  const departure = record.departure_date || record.pickup_date;
  const pageUrl = window.location.href;
  const header = (page: string) => `
    <div class="bar"><span class="muted">${esc(stamp(now.toISOString()))}</span><strong>${esc(COMPANY.name)} | Waybill &amp; Invoice</strong></div>
    <div class="pageno">${ICONS.package}<span>${page}</span></div>`;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Invoice - ${esc(tracking)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  @page { size: A4; margin: 10mm; }
  html, body { background: #fff; }
  body { font-family: "Plus Jakarta Sans", Arial, sans-serif; font-size: 12px; line-height: 1.45; color: ${ink}; }
  p { margin: 0; }
  .muted { color: ${muted}; }
  .break { word-break: break-all; }
  .page { position: relative; border: 2px solid #e5e7eb; overflow: hidden; }
  .page + .page { margin-top: 28px; border-top: 4px solid ${ink}; }
  @media print { .page.first { break-after: page; } .page + .page { margin-top: 0; } }
  .bar { display: flex; justify-content: space-between; align-items: center; padding: 10px 20px; border-bottom: 1px solid #e5e7eb; font-size: 12px; }
  .pageno { display: flex; align-items: center; gap: 6px; padding: 6px 20px; background: #f9f9f9; color: #616161; font-size: 12px; border-bottom: 1px solid #e5e7eb; }
  .brandrow { position: relative; display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 16px 20px; border-bottom: 1px solid #e5e7eb; }
  .brand { display: flex; align-items: center; gap: 10px; }
  .brand-name { font-size: 22px; font-weight: 700; color: ${ink}; letter-spacing: -0.02em; }
  .banner { width: 230px; height: 96px; border: 1px solid #e5e7eb; border-radius: 6px; overflow: hidden; background: #191919; }
  .banner img { width: 100%; height: 100%; object-fit: cover; object-position: center; display: block; }
  .watermark { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-18deg); opacity: 0.08; font-size: 40px; font-weight: 700; color: #191919; white-space: nowrap; pointer-events: none; }
  .tracking { padding: 12px 20px; border-bottom: 1px solid #e5e7eb; font-size: 19px; font-weight: 700; font-family: monospace; }
  .departure { padding: 8px 20px; border-bottom: 1px solid #e5e7eb; font-size: 12px; }
  .company { padding: 12px 20px; text-align: center; border-bottom: 1px solid #e5e7eb; background: #f9f9f9; }
  .company h2 { font-size: 17px; font-weight: 700; margin-bottom: 5px; color: ${ink}; }
  .company p { font-size: 12px; margin-bottom: 2px; }
  .cols3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; padding: 16px 20px; border-bottom: 1px solid #e5e7eb; }
  .cols3 h3 { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #d1d5db; padding-bottom: 4px; margin-bottom: 8px; }
  .party-name { font-weight: 700; font-size: 13.5px; margin-bottom: 5px; }
  .small { font-size: 11px; color: #4b5563; margin-bottom: 3px; }
  .codecol { display: flex; flex-direction: column; align-items: flex-end; }
  .codemeta { margin-top: 10px; text-align: right; font-size: 11px; width: 100%; line-height: 1.7; }
  .tag { display: inline-block; margin-left: 4px; padding: 1px 6px; background: #f3f4f6; border: 1px solid #d1d5db; font-size: 10px; font-weight: 600; }
  .tablewrap { padding: 14px 20px; border-bottom: 1px solid #e5e7eb; }
  table { width: 100%; border-collapse: collapse; border: 1px solid #d1d5db; font-size: 12px; }
  thead { background: #f3f4f6; }
  th, td { text-align: left; padding: 8px; border: 1px solid #d1d5db; vertical-align: top; }
  th { font-weight: 700; font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em; }
  .status-label { display: inline-block; font-size: 11px; font-weight: 700; color: ${accent}; white-space: nowrap; }
  .foot3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; padding: 16px 20px; border-bottom: 1px solid #e5e7eb; break-inside: avoid; }
  .foot3 h3 { font-size: 12px; font-weight: 700; margin-bottom: 8px; }
  .paybox { border: 1px solid #d1d5db; padding: 10px; background: #f9f9f9; }
  .stampwrap { display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .pagefoot { display: flex; justify-content: space-between; align-items: center; padding: 8px 20px; background: #f9f9f9; color: #616161; font-size: 11px; }
  .pagefoot.end { justify-content: flex-end; border-top: 1px solid #e5e7eb; }
  .breakdown { padding: 20px; }
  .breakdown h2 { font-size: 13px; font-weight: 700; margin-bottom: 16px; letter-spacing: 0.04em; }
  .breakdown-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }
  .breakdown h3 { font-size: 11px; font-weight: 700; color: ${muted}; margin-bottom: 6px; }
  .breakdown .amt { font-size: 17px; font-weight: 600; }
  .breakdown .total { font-size: 20px; font-weight: 700; color: ${accent}; }
</style>
</head>
<body>
<div class="page first">
  ${header('1 of 2')}

  <div class="brandrow">
    <div class="brand">${ICONS.logo}<span class="brand-name">${esc(COMPANY.name)}</span></div>
    <div class="banner"><img src="${esc(origin(BANNER_ASSET))}" alt="${esc(COMPANY.name)}"></div>
    <div class="watermark">Verified True Copy</div>
  </div>

  <div class="tracking">Tracking Number: ${esc(tracking)}</div>
  ${departure ? `<div class="departure"><strong>Departure / Pickup Date:</strong> ${esc(stamp(departure))}</div>` : ''}

  <div class="company">
    <h2>${esc(COMPANY.name)}</h2>
    ${companyLines}
  </div>

  <div class="cols3">
    <div>
      <h3>FROM (SENDER)</h3>
      ${record.sender_name ? `<p class="party-name">${esc(record.sender_name)}</p>` : ''}
      <p class="small"><strong>Address:</strong> ${esc(record.sender_address || originText || '--')}</p>
      ${record.sender_phone ? `<p class="small"><strong>Phone:</strong> ${esc(record.sender_phone)}</p>` : ''}
      <p class="small"><strong>Origin Hub:</strong> ${esc(senderOffice)}</p>
    </div>
    <div>
      <h3>TO (CONSIGNEE)</h3>
      ${record.recipient_name ? `<p class="party-name">${esc(record.recipient_name)}</p>` : ''}
      ${record.recipient_phone ? `<p class="small"><strong>Phone:</strong> ${esc(record.recipient_phone)}</p>` : ''}
      ${record.recipient_email ? `<p class="small break"><strong>Email:</strong> ${esc(record.recipient_email)}</p>` : ''}
      <p class="small"><strong>Address:</strong> ${esc(record.recipient_address || destinationText || '--')}</p>
      <p class="small"><strong>Destination Hub:</strong> ${esc(recipientOffice)}</p>
    </div>
    <div class="codecol">
      ${barcodeSvg(tracking)}
      <div class="codemeta">
        <p><strong>Order ID:</strong> ${esc(record.id ?? 'N/A')}</p>
        <p><strong>Booking Mode:</strong><span class="tag">${esc(bookingMode)}</span></p>
        <p><strong>Payment Status:</strong> ${esc(record.payment_status || 'Pending')}</p>
        <p class="break" style="font-family:monospace"><strong>Tracking:</strong> ${esc(tracking)}</p>
      </div>
    </div>
  </div>

  <div class="tablewrap">
    <table>
      <thead><tr><th style="width:44px">Qty</th><th style="width:160px">Cargo</th><th style="width:130px">Status</th><th>Description</th></tr></thead>
      <tbody><tr>
        <td>${esc(record.package_count ?? 1)}</td>
        <td>${esc(record.product_name || 'Shipment')}</td>
        <td><span class="status-label">${esc(status || 'IN TRANSIT')}</span></td>
        <td style="font-size:11px">${description}</td>
      </tr></tbody>
    </table>
  </div>

  <div class="tablewrap">
    <table>
      <thead><tr><th>Shipping Charge</th><th>Customs / Clearance Fee</th><th>Total Charge</th><th>Amount Paid</th><th>Balance Due</th></tr></thead>
      <tbody><tr>
        <td>${esc(money(cost))}</td>
        <td>${esc(money(clearance))}</td>
        <td><strong>${esc(money(total))}</strong></td>
        <td>${esc(money(paid))}</td>
        <td><strong>${esc(money(balanceDue))}</strong></td>
      </tr></tbody>
    </table>
  </div>

  <div class="foot3">
    <div>
      <h3>Payment Summary</h3>
      <div class="paybox">
        <p class="small"><strong>Method:</strong> ${esc(record.payment_method || 'Commercial Account')}</p>
        <p class="small"><strong>Reference:</strong> ${esc(record.payment_reference || tracking)}</p>
        <p class="small"><strong>Settlement:</strong> ${esc(record.payment_status || 'Pending')}</p>
      </div>
      <p class="small" style="margin-top:8px">Issued by Haultrex Global Logistics Operations Desk.</p>
    </div>
    <div class="stampwrap">
      <h3>Official Stamp</h3>
      ${ICONS.officialStamp(shortDate)}
    </div>
    <div class="stampwrap">
      <h3>Clearance Endorsement</h3>
      <div style="transform: rotate(8deg);">${ICONS.dutyStamp}</div>
    </div>
  </div>

  <div class="pagefoot"><span class="break">${esc(pageUrl)}</span><span>1/2</span></div>
</div>

<div class="page">
  ${header('2 of 2')}
  <div class="breakdown">
    <h2>SHIPPING COST &amp; CHECKPOINT BREAKDOWN</h2>
    <div class="breakdown-grid">
      <div><h3>SHIPPING CHARGE</h3><p class="amt">${esc(money(cost))}</p></div>
      <div><h3>CLEARANCE FEE</h3><p class="amt">${esc(money(clearance))}</p></div>
      <div><h3>AMOUNT PAID</h3><p class="amt">${esc(money(paid))}</p></div>
      <div><h3>BALANCE DUE</h3><p class="total">${esc(money(balanceDue))}</p></div>
    </div>
  </div>
  ${
    updates.length
      ? `<div class="tablewrap">
          <table>
            <thead><tr><th>Status</th><th>Location</th><th>Checkpoint Detail</th><th>Timestamp</th></tr></thead>
            <tbody>
              ${updates
                .map(
                  (u) =>
                    `<tr><td><strong>${esc(u.status)}</strong></td><td>${esc(u.location)}</td><td>${esc(u.description)}</td><td>${esc(stamp(u.timestamp))}</td></tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>`
      : ''
  }
  <div class="pagefoot end"><span>2/2</span></div>
</div>
</body>
</html>`;
}

export function printInvoice(record: InvoiceRecord, updates: InvoiceEvent[]): void {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText =
    'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
  document.body.append(frame);

  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) {
    frame.remove();
    return;
  }

  doc.open();
  doc.write(buildInvoice(record, updates));
  doc.close();

  const cleanup = () => window.setTimeout(() => frame.remove(), 500);
  win.addEventListener('afterprint', cleanup, { once: true });

  const images = Array.from(doc.querySelectorAll<HTMLImageElement>('img'));
  const settled = images.map(
    (image) =>
      new Promise<void>((resolve) => {
        const missing = () => {
          image.parentElement?.remove();
          resolve();
        };
        if (image.complete) {
          if (image.naturalWidth === 0) missing();
          else resolve();
          return;
        }
        image.addEventListener('load', () => resolve(), { once: true });
        image.addEventListener('error', missing, { once: true });
      })
  );
  const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, 2500));

  void Promise.race([Promise.all(settled), timeout]).then(() => {
    window.setTimeout(() => {
      win.focus();
      win.print();
      window.setTimeout(() => {
        if (frame.isConnected) frame.remove();
      }, 60_000);
    }, 180);
  });
}

export function toInvoiceEvents(updates: TrackingUpdate[]): InvoiceEvent[] {
  return updates.map((u) => ({
    status: u.status,
    location: u.location,
    description: u.description,
    timestamp: u.timestamp,
  }));
}
