import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders } from '../_shared/cors.ts';
import {
  isValidEmail,
  renderEmailHtml,
  renderEmailText,
  resolveSiteUrl,
  sanitizeMultiline,
  sanitizeSingleLine,
} from '../_shared/emailTemplate.ts';

function json(req: Request, status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...getCorsHeaders(req, false),
      'Content-Type': 'application/json',
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req, false) });
  }

  if (req.method !== 'POST') {
    return json(req, 405, { error: 'Method not allowed.' });
  }

  const authHeader = req.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return json(req, 401, { error: 'Authentication required.' });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
  if (!supabaseUrl || !supabaseAnonKey) {
    return json(req, 500, { error: 'Supabase runtime environment is missing.' });
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) {
    return json(req, 401, { error: 'Invalid or expired Supabase session.' });
  }

  const user = userData.user;
  const appMeta = (user.app_metadata || {}) as {
    role?: unknown;
    roles?: unknown;
    is_admin?: unknown;
  };
  let isAdmin =
    appMeta.role === 'admin' ||
    (Array.isArray(appMeta.roles) && appMeta.roles.includes('admin')) ||
    appMeta.is_admin === true;

  if (!isAdmin) {
    const { data: roleRow } = await supabase
      .from('admin_users')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();
    isAdmin = roleRow?.role === 'admin';
  }

  if (!isAdmin) {
    return json(req, 403, { error: 'Admin role is required to send emails.' });
  }

  const resendApiKey = (Deno.env.get('RESEND_API_KEY') || '').trim();
  const fromEmail =
    sanitizeSingleLine(Deno.env.get('RESEND_FROM_EMAIL'), 200) ||
    'Haultrex Logistics <onboarding@resend.dev>';

  const bodyJson = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  if (bodyJson.action === 'status') {
    return json(req, 200, {
      ok: true,
      configured: Boolean(resendApiKey),
      fromEmail,
    });
  }

  if (!resendApiKey) {
    return json(req, 503, {
      error: 'RESEND_API_KEY is not configured in Supabase Edge Function secrets.',
    });
  }

  const to = sanitizeSingleLine(bodyJson.to, 254);
  const subject = sanitizeSingleLine(bodyJson.subject, 200);
  const messageBody = sanitizeMultiline(bodyJson.body, 10_000);
  const tracking = sanitizeSingleLine(bodyJson.tracking, 40) || undefined;
  const status = sanitizeSingleLine(bodyJson.status, 60) || undefined;
  const route = sanitizeSingleLine(bodyJson.route, 180) || undefined;
  const eta = sanitizeSingleLine(bodyJson.eta, 80) || undefined;
  const replyTo = sanitizeSingleLine(bodyJson.replyTo, 254) || undefined;

  if (!isValidEmail(to)) {
    return json(req, 400, { error: 'Enter a valid recipient email address.' });
  }
  if (!subject) {
    return json(req, 400, { error: 'Email subject is required.' });
  }
  if (!messageBody) {
    return json(req, 400, { error: 'Email message body is required.' });
  }
  if (replyTo && !isValidEmail(replyTo)) {
    return json(req, 400, { error: 'Reply-To email address is invalid.' });
  }

  const siteUrl = resolveSiteUrl(req);
  const templateParts = {
    subject,
    body: messageBody,
    tracking,
    status,
    route,
    eta,
    siteUrl,
  };

  const payload: Record<string, unknown> = {
    from: fromEmail,
    to: [to],
    subject,
    html: renderEmailHtml(templateParts),
    text: renderEmailText(templateParts),
  };
  if (replyTo) {
    payload.reply_to = replyTo;
  }

  const upstream = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = (await upstream.json().catch(() => ({}))) as {
    id?: string;
    message?: string;
  };

  if (!upstream.ok) {
    return json(req, upstream.status >= 400 && upstream.status < 500 ? upstream.status : 502, {
      error: data.message || `Resend returned HTTP ${upstream.status}.`,
    });
  }

  return json(req, 200, {
    ok: true,
    id: data.id || '',
    to,
    from: fromEmail,
  });
});
