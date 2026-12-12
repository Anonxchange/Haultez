import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  EmailDraft,
  PaymentStatus,
  Shipment,
  ShipmentStatus,
  ShipmentStoreState,
  TrackingUpdate,
} from '../data/shipmentRepository';

interface ShipmentRow {
  id: string;
  tracking: string;
  created: string;
  status: string;
  mode: string;
  carrier: string;
  sender: string;
  sender_email: string;
  sender_phone: string;
  origin_street: string;
  origin_city: string;
  origin_region: string;
  origin_postal: string;
  origin_country: string;
  recipient: string;
  recipient_email: string;
  recipient_phone: string;
  destination_street: string;
  destination_city: string;
  destination_region: string;
  destination_postal: string;
  destination_country: string;
  cargo: string;
  packages: string;
  weight: string;
  dimensions: string;
  pickup: string;
  estimated: string;
  custom_fee: string;
  total: string;
  paid: string;
  payment_method: string;
  payment_reference: string;
  payment_status: string;
  notes: string;
}

interface TrackingUpdateRow {
  id: string;
  shipment_id: string;
  status: string;
  location: string;
  description: string;
  timestamp: string;
}

interface EmailDraftRow {
  id: string;
  shipment_id: string | null;
  tracking: string;
  recipient: string;
  subject: string;
  body: string;
  updated: string;
}

export type SupabaseSyncStatus = {
  state: 'not_configured' | 'checking' | 'connected' | 'error';
  message: string;
};

let cachedClient: SupabaseClient | null = null;
let cachedCombo = '';

let syncStatus: SupabaseSyncStatus = {
  state: 'not_configured',
  message:
    'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not configured. Saving to browser localStorage only.',
};

function setSyncStatus(next: SupabaseSyncStatus) {
  syncStatus = next;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('haultrex-store-updated'));
  }
}

export function getSupabaseStatus(): SupabaseSyncStatus {
  if (!isSupabaseConfigured() && syncStatus.state === 'not_configured') {
    return syncStatus;
  }
  return syncStatus;
}

function getSupabaseCredentials(): { url: string; key: string } {
  const envUrl = String(import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const envKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (
    envUrl &&
    envKey &&
    envUrl.startsWith('https://') &&
    !envUrl.includes('YOUR_PROJECT_REF') &&
    !envKey.includes('YOUR_SUPABASE_')
  ) {
    return { url: envUrl, key: envKey };
  }
  return { url: '', key: '' };
}

export async function initSupabaseRuntimeConfig(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (getSupabaseCredentials().url && syncStatus.state === 'not_configured') {
    setSyncStatus({ state: 'checking', message: 'Connecting to Supabase...' });
  }
}

export function isSupabaseConfigured(): boolean {
  const { url, key } = getSupabaseCredentials();
  return (
    Boolean(url && key) &&
    url.startsWith('https://') &&
    !url.includes('YOUR_PROJECT_REF') &&
    !key.includes('YOUR_SUPABASE_')
  );
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  const { url, key } = getSupabaseCredentials();
  const combo = `${url}::${key}`;
  if (!cachedClient || cachedCombo !== combo) {
    cachedClient = createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
    cachedCombo = combo;
  }
  return cachedClient;
}

export async function extractEdgeFunctionError(error: unknown): Promise<string> {
  if (!error || typeof error !== 'object') return 'Edge Function request failed.';
  const errObj = error as { message?: string; context?: Response };
  if (errObj.context && typeof errObj.context.json === 'function') {
    try {
      const payload = (await errObj.context.clone().json()) as { error?: string; message?: string };
      if (payload?.error) return payload.error;
      if (payload?.message) return payload.message;
    } catch {
      // Fall through to message
    }
  }
  const msg = errObj.message || 'Edge Function request failed.';
  if (msg.includes('Failed to send a request to the Edge Function')) {
    return 'Supabase Edge Function is not deployed yet. Deploy the function in supabase/functions/ to Supabase.';
  }
  return msg;
}

export async function verifySupabaseAdminAccess(): Promise<
  | { status: 'ok'; token: string; email: string }
  | { status: 'unconfigured' }
  | { status: 'unauthenticated'; error?: string }
  | {
      status: 'forbidden';
      user: { id: string; email: string };
      reason: string;
      schemaMissing?: boolean;
    }
> {
  const client = getSupabaseClient();
  if (!client) return { status: 'unconfigured' };

  const { data: sessionData } = await client.auth.getSession();
  const session = sessionData.session;
  if (!session?.access_token) {
    return { status: 'unauthenticated' };
  }

  const { data: userData, error: userErr } = await client.auth.getUser();
  if (userErr || !userData.user) {
    return {
      status: 'unauthenticated',
      error: userErr?.message || 'Supabase session expired. Please sign in again.',
    };
  }

  const user = userData.user;
  const appMeta = (user.app_metadata || {}) as {
    role?: unknown;
    roles?: unknown;
    is_admin?: unknown;
  };
  if (
    appMeta.role === 'admin' ||
    (Array.isArray(appMeta.roles) && appMeta.roles.includes('admin')) ||
    appMeta.is_admin === true
  ) {
    return { status: 'ok', token: session.access_token, email: user.email || '' };
  }

  const { data: roleRow, error: roleErr } = await client
    .from('admin_users')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle();

  if (roleRow?.role === 'admin') {
    return { status: 'ok', token: session.access_token, email: user.email || '' };
  }

  const schemaMissing = Boolean(
    roleErr &&
      (roleErr.code === '42P01' ||
        roleErr.code === 'PGRST205' ||
        roleErr.message.includes('does not exist'))
  );

  if (!roleErr) {
    const { data: rpcIsAdmin } = await client.rpc('is_admin');
    if (rpcIsAdmin === true) {
      return { status: 'ok', token: session.access_token, email: user.email || '' };
    }
  }

  return {
    status: 'forbidden',
    user: { id: user.id, email: user.email || '' },
    schemaMissing,
    reason: schemaMissing
      ? 'The admin_users table is missing in Supabase. Run supabase/schema.sql first, then assign admin to this user.'
      : roleErr?.message || 'Signed in, but this user is not assigned the admin role in Supabase yet.',
  };
}

function toShipment(row: ShipmentRow): Shipment {
  return {
    id: row.id,
    tracking: row.tracking,
    created: row.created,
    status: row.status as ShipmentStatus,
    mode: row.mode,
    carrier: row.carrier,
    sender: row.sender,
    senderEmail: row.sender_email,
    senderPhone: row.sender_phone,
    originStreet: row.origin_street,
    originCity: row.origin_city,
    originRegion: row.origin_region,
    originPostal: row.origin_postal,
    originCountry: row.origin_country,
    recipient: row.recipient,
    recipientEmail: row.recipient_email,
    recipientPhone: row.recipient_phone,
    destinationStreet: row.destination_street,
    destinationCity: row.destination_city,
    destinationRegion: row.destination_region,
    destinationPostal: row.destination_postal,
    destinationCountry: row.destination_country,
    cargo: row.cargo,
    packages: row.packages,
    weight: row.weight,
    dimensions: row.dimensions,
    pickup: row.pickup,
    estimated: row.estimated,
    customFee: row.custom_fee,
    total: row.total,
    paid: row.paid,
    paymentMethod: row.payment_method,
    paymentReference: row.payment_reference,
    paymentStatus: row.payment_status as PaymentStatus,
    notes: row.notes,
  };
}

function toShipmentRow(s: Shipment): ShipmentRow {
  return {
    id: s.id,
    tracking: s.tracking,
    created: s.created,
    status: s.status,
    mode: s.mode,
    carrier: s.carrier,
    sender: s.sender,
    sender_email: s.senderEmail,
    sender_phone: s.senderPhone,
    origin_street: s.originStreet,
    origin_city: s.originCity,
    origin_region: s.originRegion,
    origin_postal: s.originPostal,
    origin_country: s.originCountry,
    recipient: s.recipient,
    recipient_email: s.recipientEmail,
    recipient_phone: s.recipientPhone,
    destination_street: s.destinationStreet,
    destination_city: s.destinationCity,
    destination_region: s.destinationRegion,
    destination_postal: s.destinationPostal,
    destination_country: s.destinationCountry,
    cargo: s.cargo,
    packages: s.packages,
    weight: s.weight,
    dimensions: s.dimensions,
    pickup: s.pickup,
    estimated: s.estimated,
    custom_fee: s.customFee,
    total: s.total,
    paid: s.paid,
    payment_method: s.paymentMethod,
    payment_reference: s.paymentReference,
    payment_status: s.paymentStatus,
    notes: s.notes,
  };
}

function toUpdate(row: TrackingUpdateRow): TrackingUpdate {
  return {
    id: row.id,
    shipmentId: row.shipment_id,
    status: row.status as ShipmentStatus,
    location: row.location,
    description: row.description,
    timestamp: row.timestamp,
  };
}

function toUpdateRow(u: TrackingUpdate): TrackingUpdateRow {
  return {
    id: u.id,
    shipment_id: u.shipmentId,
    status: u.status,
    location: u.location,
    description: u.description,
    timestamp: u.timestamp,
  };
}

function toDraft(row: EmailDraftRow): EmailDraft {
  return {
    id: row.id,
    shipmentId: row.shipment_id,
    tracking: row.tracking,
    recipient: row.recipient,
    subject: row.subject,
    body: row.body,
    updated: row.updated,
  };
}

function toDraftRow(d: EmailDraft): EmailDraftRow {
  return {
    id: d.id,
    shipment_id: d.shipmentId,
    tracking: d.tracking,
    recipient: d.recipient,
    subject: d.subject,
    body: d.body,
    updated: d.updated,
  };
}

function formatSupabaseError(err: { message?: string; code?: string } | null | undefined): string {
  if (!err) return 'Unknown Supabase error.';
  const msg = err.message || 'Supabase request failed.';
  if (err.code === '42501' || msg.toLowerCase().includes('permission denied')) {
    return 'Supabase permission denied (42501) for anon role. Run supabase/schema.sql (including the GRANT statements and RLS policies) in your Supabase SQL Editor.';
  }
  if (msg.includes('does not exist') || err.code === '42P01' || err.code === 'PGRST205') {
    return 'Supabase tables not found. Run supabase/schema.sql in your Supabase SQL Editor.';
  }
  return msg;
}

export async function loadSupabaseStore(): Promise<ShipmentStoreState | null> {
  await initSupabaseRuntimeConfig();
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data: sessionData } = await client.auth.getSession();
    const hasSession = Boolean(sessionData.session);

    const [sRes, uRes, dRes] = await Promise.all([
      client.from('shipments').select('*').order('created_at', { ascending: false }),
      client.from('tracking_updates').select('*').order('timestamp', { ascending: false }),
      hasSession
        ? client.from('email_drafts').select('*').order('updated', { ascending: false })
        : Promise.resolve({ data: [] as EmailDraftRow[], error: null }),
    ]);

    const firstErr = sRes.error || uRes.error;
    if (firstErr) {
      const reason = formatSupabaseError(firstErr);
      console.warn('Supabase read failed:', reason);
      setSyncStatus({ state: 'error', message: reason });
      return null;
    }

    setSyncStatus({
      state: 'connected',
      message: 'Connected to Supabase PostgreSQL.',
    });

    const draftsData = !dRes.error && Array.isArray(dRes.data) ? (dRes.data as EmailDraftRow[]) : [];

    return {
      shipments: (sRes.data as ShipmentRow[]).map(toShipment),
      trackingUpdates: (uRes.data as TrackingUpdateRow[]).map(toUpdate),
      drafts: draftsData.map(toDraft),
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Supabase connection error.';
    console.warn('Supabase store error:', reason);
    setSyncStatus({ state: 'error', message: reason });
    return null;
  }
}

export async function upsertSupabaseShipment(
  shipment: Shipment,
  initialUpdate?: TrackingUpdate
): Promise<boolean> {
  await initSupabaseRuntimeConfig();
  const client = getSupabaseClient();
  if (!client) return false;

  const { error } = await client.from('shipments').upsert(toShipmentRow(shipment));
  if (error) {
    const reason = formatSupabaseError(error);
    console.warn('Supabase shipment upsert failed:', reason);
    setSyncStatus({ state: 'error', message: reason });
    return false;
  }

  if (initialUpdate) {
    const { error: updErr } = await client
      .from('tracking_updates')
      .upsert(toUpdateRow(initialUpdate));
    if (updErr) {
      const reason = formatSupabaseError(updErr);
      console.warn('Supabase initial tracking update failed:', reason);
      setSyncStatus({ state: 'error', message: reason });
      return false;
    }
  }
  setSyncStatus({ state: 'connected', message: 'Connected to Supabase PostgreSQL.' });
  return true;
}

export async function deleteSupabaseShipment(id: string): Promise<boolean> {
  await initSupabaseRuntimeConfig();
  const client = getSupabaseClient();
  if (!client) return false;

  const { error } = await client.from('shipments').delete().eq('id', id);
  if (error) {
    const reason = formatSupabaseError(error);
    console.warn('Supabase shipment delete failed:', reason);
    setSyncStatus({ state: 'error', message: reason });
    return false;
  }
  setSyncStatus({ state: 'connected', message: 'Connected to Supabase PostgreSQL.' });
  return true;
}

export async function insertSupabaseTrackingUpdate(update: TrackingUpdate): Promise<boolean> {
  await initSupabaseRuntimeConfig();
  const client = getSupabaseClient();
  if (!client) return false;

  const { error: uErr } = await client.from('tracking_updates').insert(toUpdateRow(update));
  if (uErr) {
    const reason = formatSupabaseError(uErr);
    console.warn('Supabase tracking update insert failed:', reason);
    setSyncStatus({ state: 'error', message: reason });
    return false;
  }

  const { error: sErr } = await client
    .from('shipments')
    .update({ status: update.status })
    .eq('id', update.shipmentId);
  if (sErr) {
    const reason = formatSupabaseError(sErr);
    console.warn('Supabase shipment status sync failed:', reason);
    setSyncStatus({ state: 'error', message: reason });
    return false;
  }
  setSyncStatus({ state: 'connected', message: 'Connected to Supabase PostgreSQL.' });
  return true;
}

export async function upsertSupabaseDraft(draft: EmailDraft): Promise<boolean> {
  await initSupabaseRuntimeConfig();
  const client = getSupabaseClient();
  if (!client) return false;

  const { error } = await client.from('email_drafts').upsert(toDraftRow(draft));
  if (error) {
    const reason = formatSupabaseError(error);
    console.warn('Supabase draft upsert failed:', reason);
    setSyncStatus({ state: 'error', message: reason });
    return false;
  }
  setSyncStatus({ state: 'connected', message: 'Connected to Supabase PostgreSQL.' });
  return true;
}

export async function deleteSupabaseDraft(id: string): Promise<boolean> {
  await initSupabaseRuntimeConfig();
  const client = getSupabaseClient();
  if (!client) return false;

  const { error } = await client.from('email_drafts').delete().eq('id', id);
  if (error) {
    const reason = formatSupabaseError(error);
    console.warn('Supabase draft delete failed:', reason);
    setSyncStatus({ state: 'error', message: reason });
    return false;
  }
  setSyncStatus({ state: 'connected', message: 'Connected to Supabase PostgreSQL.' });
  return true;
}
