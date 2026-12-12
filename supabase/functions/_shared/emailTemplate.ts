const BRAND = {
  name: 'Haultrex Logistics',
  tagline: 'Seattle HQ / Operations Desk',
  address: '427 Harborview Ave, Seattle, WA 98101, USA',
  dark: '#191919',
  accent: '#EF3B24',
};

const esc = (v: string): string =>
  v
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

function sanitizeHttpBaseUrl(raw?: string): string {
  if (!raw) return '';
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.origin;
  } catch {
    return '';
  }
}

export type EmailParts = {
  subject: string;
  body: string;
  tracking?: string;
  siteUrl?: string;
  status?: string;
  route?: string;
  eta?: string;
};

export function renderEmailHtml({
  subject,
  body,
  tracking,
  siteUrl,
  status,
  route,
  eta,
}: EmailParts): string {
  const clean = body.replace(/\r\n/g, '\n').trim();
  const paragraphs = clean
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#191919;">${esc(p).replace(/\n/g, '<br>')}</p>`
    )
    .join('');

  const preheader = esc(clean.replace(/\s+/g, ' ').slice(0, 110));
  const safeBaseUrl = sanitizeHttpBaseUrl(siteUrl);
  const trackUrl = safeBaseUrl
    ? `${safeBaseUrl}/tracking${tracking ? `?code=${encodeURIComponent(tracking)}` : ''}`
    : '';

  const metaLines: string[] = [];
  if (status) {
    metaLines.push(
      `<div style="font-size:13px;color:#191919;margin-top:6px;"><span style="color:#616161;">Status:</span> <strong>${esc(status)}</strong></div>`
    );
  }
  if (route) {
    metaLines.push(
      `<div style="font-size:13px;color:#191919;margin-top:4px;"><span style="color:#616161;">Route:</span> ${esc(route)}</div>`
    );
  }
  if (eta) {
    metaLines.push(
      `<div style="font-size:13px;color:#191919;margin-top:4px;"><span style="color:#616161;">Estimated delivery:</span> ${esc(eta)}</div>`
    );
  }

  const reference = tracking
    ? `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:8px 0 20px;"><tr><td style="background:#f9f9f9;border-left:3px solid ${BRAND.accent};padding:14px 16px;"><div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#616161;">Tracking reference</div><div style="font-size:16px;font-weight:700;color:${BRAND.dark};font-family:'Courier New',Courier,monospace;word-break:break-all;overflow-wrap:anywhere;margin-top:2px;">${esc(tracking)}</div>${metaLines.join('')}</td></tr></table>`
    : '';

  const button =
    tracking && trackUrl
      ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 8px;"><tr><td style="background:${BRAND.accent};border-radius:6px;"><a href="${esc(trackUrl)}" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;font-family:Arial,Helvetica,sans-serif;">Track your shipment</a></td></tr></table>`
      : '';

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #e5e5e5;">
<tr><td style="background:${BRAND.dark};padding:22px 28px;"><div style="font-size:18px;font-weight:700;color:#ffffff;font-family:Arial,Helvetica,sans-serif;">${esc(BRAND.name)}</div><div style="font-size:12px;color:#b0b0b0;margin-top:3px;font-family:Arial,Helvetica,sans-serif;">${esc(BRAND.tagline)}</div></td></tr>
<tr><td style="background:${BRAND.accent};height:3px;line-height:3px;font-size:0;">&nbsp;</td></tr>
<tr><td style="padding:28px;font-family:Arial,Helvetica,sans-serif;">${paragraphs}${reference}${button}</td></tr>
<tr><td style="padding:18px 28px;background:#f9f9f9;border-top:1px solid #e5e5e5;font-family:Arial,Helvetica,sans-serif;"><div style="font-size:12px;line-height:1.6;color:#616161;">This is a service message about a shipment handled by ${esc(BRAND.name)}. Reply to this email if you have any questions.</div><div style="font-size:12px;line-height:1.6;color:#85909a;margin-top:6px;">${esc(BRAND.name)} · ${esc(BRAND.address)}</div></td></tr>
</table></td></tr></table></body></html>`;
}

export function renderEmailText({
  body,
  tracking,
  siteUrl,
  status,
  route,
  eta,
}: EmailParts): string {
  const parts = [body.replace(/\r\n/g, '\n').trim()];
  const safeBaseUrl = sanitizeHttpBaseUrl(siteUrl);

  const summary: string[] = [];
  if (tracking) summary.push(`Tracking reference: ${tracking}`);
  if (status) summary.push(`Status: ${status}`);
  if (route) summary.push(`Route: ${route}`);
  if (eta) summary.push(`Estimated delivery: ${eta}`);
  if (summary.length) parts.push(summary.join('\n'));

  if (tracking && safeBaseUrl) {
    parts.push(
      `Track your shipment: ${safeBaseUrl}/tracking?code=${encodeURIComponent(tracking)}`
    );
  }
  parts.push(`--\n${BRAND.name}\n${BRAND.address}`);
  return parts.filter(Boolean).join('\n\n');
}

export function isValidEmail(raw: string): boolean {
  const val = raw.trim();
  if (!val || val.length > 254 || /[\r\n]/.test(val)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
}

export function sanitizeSingleLine(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

export function sanitizeMultiline(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

export function resolveSiteUrl(req: Request): string {
  const configured = sanitizeSingleLine(Deno.env.get('PUBLIC_SITE_URL'), 250);
  if (configured) {
    const safe = sanitizeHttpBaseUrl(configured);
    if (safe) return safe;
  }
  const origin = req.headers.get('Origin') || '';
  return sanitizeHttpBaseUrl(origin);
}
