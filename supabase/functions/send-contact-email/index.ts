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
      ...getCorsHeaders(req, true),
      'Content-Type': 'application/json',
    },
  });
}

async function sendViaResend(params: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const payload: Record<string, unknown> = {
    from: params.from,
    to: [params.to],
    subject: params.subject,
    html: params.html,
    text: params.text,
  };
  if (params.replyTo && isValidEmail(params.replyTo)) {
    payload.reply_to = params.replyTo;
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) {
      return { ok: false, error: data.message || `Resend returned HTTP ${res.status}.` };
    }
    return { ok: true, id: data.id || '' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unable to reach Resend API.' };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req, true) });
  }

  if (req.method !== 'POST') {
    return json(req, 405, { error: 'Method not allowed.' });
  }

  const bodyJson = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = sanitizeSingleLine(bodyJson.name, 140);
  const company = sanitizeSingleLine(bodyJson.company, 140);
  const email = sanitizeSingleLine(bodyJson.email, 254);
  const phone = sanitizeSingleLine(bodyJson.phone, 60);
  const service = sanitizeSingleLine(bodyJson.service, 100) || 'Freight quote';
  const notes = sanitizeMultiline(bodyJson.notes, 5000);
  const tracking = sanitizeSingleLine(bodyJson.tracking, 40);

  if (!isValidEmail(email)) {
    return json(req, 400, { error: 'Enter a valid email address.' });
  }
  if (!tracking) {
    return json(req, 400, { error: 'Tracking reference is required.' });
  }

  const resendApiKey = (Deno.env.get('RESEND_API_KEY') || '').trim();
  if (!resendApiKey) {
    return json(req, 200, {
      ok: true,
      configured: false,
      dispatchSent: false,
      confirmationSent: false,
      message: 'Quote saved. Set RESEND_API_KEY in Supabase Edge Function secrets to enable email delivery.',
    });
  }

  const fromEmail =
    sanitizeSingleLine(Deno.env.get('RESEND_FROM_EMAIL'), 200) ||
    'Haultrex Logistics <onboarding@resend.dev>';
  const contactRecipient = sanitizeSingleLine(Deno.env.get('CONTACT_RECIPIENT_EMAIL'), 254);
  const siteUrl = resolveSiteUrl(req);
  const greetingName = name || company || 'there';

  let dispatchSent = false;
  let confirmationSent = false;
  let emailError = '';

  if (isValidEmail(contactRecipient)) {
    const dispatchSubject = `New quote request · ${tracking} (${service})`;
    const dispatchBody = [
      'A new freight inquiry has been submitted from the Haultrex Contact page.',
      [
        `Contact: ${name || 'Not provided'}`,
        company ? `Company: ${company}` : '',
        `Email: ${email}`,
        phone ? `Phone: ${phone}` : '',
        `Service needed: ${service}`,
        notes ? `Cargo / notes:\n${notes}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    ].join('\n\n');

    const dispatchRes = await sendViaResend({
      apiKey: resendApiKey,
      from: fromEmail,
      to: contactRecipient,
      subject: dispatchSubject,
      html: renderEmailHtml({
        subject: dispatchSubject,
        body: dispatchBody,
        tracking,
        status: 'Booked',
        route: service,
        siteUrl,
      }),
      text: renderEmailText({
        subject: dispatchSubject,
        body: dispatchBody,
        tracking,
        status: 'Booked',
        route: service,
        siteUrl,
      }),
      replyTo: email,
    });

    if (dispatchRes.ok) {
      dispatchSent = true;
    } else {
      emailError = dispatchRes.error;
    }
  }

  const confirmSubject = `We received your freight quote request · ${tracking}`;
  const confirmBody = [
    `Hello ${greetingName},`,
    `Thank you for contacting Haultrex Logistics. We have logged your ${service.toLowerCase()} inquiry in our operations desk and assigned your tracking reference below.`,
    [
      `Service requested: ${service}`,
      company ? `Company: ${company}` : '',
      phone ? `Phone: ${phone}` : '',
      notes ? `Notes: ${notes}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    'Our dispatch team reviews quote requests within one business day. For urgent or same-day freight, call +1 (800) 555-0192.',
  ].join('\n\n');

  const confirmRes = await sendViaResend({
    apiKey: resendApiKey,
    from: fromEmail,
    to: email,
    subject: confirmSubject,
    html: renderEmailHtml({
      subject: confirmSubject,
      body: confirmBody,
      tracking,
      status: 'Booked',
      route: service,
      siteUrl,
    }),
    text: renderEmailText({
      subject: confirmSubject,
      body: confirmBody,
      tracking,
      status: 'Booked',
      route: service,
      siteUrl,
    }),
    replyTo: isValidEmail(contactRecipient) ? contactRecipient : undefined,
  });

  if (confirmRes.ok) {
    confirmationSent = true;
  } else if (!emailError) {
    emailError = confirmRes.error;
  }

  return json(req, 200, {
    ok: true,
    configured: true,
    dispatchSent,
    confirmationSent,
    emailError: dispatchSent || confirmationSent ? undefined : emailError,
  });
});
