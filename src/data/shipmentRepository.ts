import {
  deleteSupabaseDraft,
  deleteSupabaseShipment,
  fetchSupabaseShipmentByTracking,
  getSupabaseStatus,
  initSupabaseRuntimeConfig,
  insertSupabaseTrackingUpdate,
  isSupabaseConfigured,
  loadSupabaseStore,
  upsertSupabaseDraft,
  upsertSupabaseShipment,
} from '../lib/supabaseClient';

export { getSupabaseStatus, isSupabaseConfigured };

export type ShipmentStatus =
  | 'Booked'
  | 'Picked up'
  | 'In transit'
  | 'Stopover'
  | 'Held by Customs'
  | 'Out for delivery'
  | 'Delayed'
  | 'Delivered'
  | 'Exception'
  | 'Failed delivery';

export type PaymentStatus = 'Pending' | 'Partial' | 'Paid' | 'Overdue';

export type TrackingUpdate = {
  id: string;
  shipmentId: string;
  status: ShipmentStatus;
  location: string;
  description: string;
  timestamp: string;
};

export type Shipment = {
  id: string;
  tracking: string;
  created: string;
  status: ShipmentStatus;
  currentLocation: string;
  mode: string;
  carrier: string;
  sender: string;
  senderEmail: string;
  senderPhone: string;
  originStreet: string;
  originCity: string;
  originRegion: string;
  originPostal: string;
  originCountry: string;
  recipient: string;
  recipientEmail: string;
  recipientPhone: string;
  destinationStreet: string;
  destinationCity: string;
  destinationRegion: string;
  destinationPostal: string;
  destinationCountry: string;
  cargo: string;
  packages: string;
  weight: string;
  dimensions: string;
  pickup: string;
  estimated: string;
  customFee: string;
  total: string;
  paid: string;
  paymentMethod: string;
  paymentReference: string;
  paymentStatus: PaymentStatus;
  notes: string;
};

export type EmailDraft = {
  id: string;
  shipmentId: string | null;
  tracking: string;
  recipient: string;
  subject: string;
  body: string;
  updated: string;
};

export type ShipmentStoreState = {
  shipments: Shipment[];
  trackingUpdates: TrackingUpdate[];
  drafts: EmailDraft[];
};

export type RepositoryMutationResult = {
  ok: boolean;
  state: ShipmentStoreState;
  error?: string;
};

const STORAGE_KEY = 'haultrex.operations.store.v1';
export const STORE_SYNC_EVENT = 'haultrex-store-updated';

export const SHIPMENT_STATUSES: ShipmentStatus[] = [
  'Booked',
  'Picked up',
  'In transit',
  'Stopover',
  'Held by Customs',
  'Out for delivery',
  'Delayed',
  'Delivered',
  'Exception',
  'Failed delivery',
];

export const SEED_SHIPMENTS: Shipment[] = [];
export const SEED_TRACKING_UPDATES: TrackingUpdate[] = [];
export const SEED_DRAFTS: EmailDraft[] = [];

const LEGACY_MOCK_SHIPMENT_IDS = new Set([
  'shp-htx-482910',
  'shp-htx-771204',
  'shp-htx-309458',
]);
const LEGACY_MOCK_TRACKING_CODES = new Set([
  'HTX-482910',
  'HTX-771204',
  'HTX-309458',
]);
const LEGACY_MOCK_DRAFT_IDS = new Set(['drf-htx-309458']);

export function stripLegacyMockRecords(state: ShipmentStoreState): ShipmentStoreState {
  const removedShipmentIds = new Set<string>(LEGACY_MOCK_SHIPMENT_IDS);
  for (const shipment of state.shipments) {
    if (LEGACY_MOCK_TRACKING_CODES.has(shipment.tracking.trim().toUpperCase())) {
      removedShipmentIds.add(shipment.id);
    }
  }
  return {
    shipments: state.shipments.filter((s) => !removedShipmentIds.has(s.id)),
    trackingUpdates: state.trackingUpdates.filter(
      (u) => !removedShipmentIds.has(u.shipmentId)
    ),
    drafts: state.drafts.filter(
      (d) =>
        !LEGACY_MOCK_DRAFT_IDS.has(d.id) &&
        !LEGACY_MOCK_TRACKING_CODES.has(d.tracking.trim().toUpperCase()) &&
        (!d.shipmentId || !removedShipmentIds.has(d.shipmentId))
    ),
  };
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function normalizeTrackingCode(raw: string): string {
  let clean = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (/^HTX\d{6}$/.test(clean)) {
    clean = `${clean.slice(0, 3)}-${clean.slice(3)}`;
  }
  return clean;
}

export function generateTrackingNumber(existing: Shipment[]): string {
  const used = new Set(existing.map((s) => s.tracking.toUpperCase()));
  for (let i = 0; i < 40; i += 1) {
    const code = `HTX-${Math.floor(100000 + Math.random() * 900000)}`;
    if (!used.has(code)) return code;
  }
  return `HTX-${Date.now().toString().slice(-6)}`;
}

function getDefaultStore(): ShipmentStoreState {
  return {
    shipments: [],
    trackingUpdates: [],
    drafts: [],
  };
}

export function readShipmentStore(): ShipmentStoreState {
  if (typeof window === 'undefined') return getDefaultStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return getDefaultStore();
    }
    const parsed = JSON.parse(raw) as Partial<ShipmentStoreState>;
    if (!Array.isArray(parsed.shipments)) {
      return getDefaultStore();
    }
    const rawState: ShipmentStoreState = {
      shipments: parsed.shipments.map((s) => ({
        ...s,
        currentLocation: typeof s.currentLocation === 'string' ? s.currentLocation : '',
      })),
      trackingUpdates: Array.isArray(parsed.trackingUpdates) ? parsed.trackingUpdates : [],
      drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
    };
    return stripLegacyMockRecords(rawState);
  } catch {
    return getDefaultStore();
  }
}

function writeShipmentCache(next: ShipmentStoreState): ShipmentStoreState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues; cloud store remains authoritative
    }
    window.dispatchEvent(new CustomEvent(STORE_SYNC_EVENT));
  }
  return next;
}

let inflightSync: Promise<ShipmentStoreState | null> | null = null;

export const shipmentRepository = {
  makeId,

  loadAll(): ShipmentStoreState {
    return readShipmentStore();
  },

  async syncFromServer(): Promise<ShipmentStoreState | null> {
    if (typeof window === 'undefined') return null;
    if (inflightSync) return inflightSync;
    inflightSync = initSupabaseRuntimeConfig()
      .then(() => {
        if (!isSupabaseConfigured()) return null;
        return loadSupabaseStore();
      })
      .then((data) => {
        if (!data || !Array.isArray(data.shipments)) return null;
        return writeShipmentCache(
          stripLegacyMockRecords({
            shipments: data.shipments,
            trackingUpdates: Array.isArray(data.trackingUpdates) ? data.trackingUpdates : [],
            drafts: Array.isArray(data.drafts) ? data.drafts : [],
          })
        );
      })
      .catch(() => null)
      .finally(() => {
        inflightSync = null;
      });
    return inflightSync;
  },

  async lookupTrackingAsync(rawCode: string): Promise<ShipmentStoreState | null> {
    const normalized = normalizeTrackingCode(rawCode);
    if (!normalized || !isSupabaseConfigured()) return null;

    const found = await fetchSupabaseShipmentByTracking(normalized);
    if (!found) return null;

    const current = readShipmentStore();
    const otherShipments = current.shipments.filter((s) => s.id !== found.shipment.id);
    const otherUpdates = current.trackingUpdates.filter((u) => u.shipmentId !== found.shipment.id);

    return writeShipmentCache({
      ...current,
      shipments: [found.shipment, ...otherShipments],
      trackingUpdates: [...found.updates, ...otherUpdates],
    });
  },

  async saveShipmentAsync(
    shipment: Shipment,
    isUpdate: boolean
  ): Promise<RepositoryMutationResult> {
    await initSupabaseRuntimeConfig();
    const current = readShipmentStore();

    const tracking = shipment.tracking.trim()
      ? normalizeTrackingCode(shipment.tracking)
      : generateTrackingNumber(current.shipments);
    const id = shipment.id || makeId();
    const cleanCurrentLocation = (shipment.currentLocation || '').trim();
    const record: Shipment = {
      ...shipment,
      id,
      tracking,
      currentLocation: cleanCurrentLocation,
    };

    const previous = isUpdate ? current.shipments.find((s) => s.id === record.id) : undefined;
    const latestPrevUpdateLoc = isUpdate
      ? current.trackingUpdates
          .filter((u) => u.shipmentId === record.id)
          .sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0]?.location || ''
      : '';
    const prevLocation = (previous?.currentLocation || latestPrevUpdateLoc).trim();

    if (!record.currentLocation && prevLocation) {
      record.currentLocation = prevLocation;
    }

    let nextUpdates = current.trackingUpdates;
    let initialUpdate: TrackingUpdate | undefined;
    if (!isUpdate) {
      const originLabel =
        record.currentLocation ||
        [record.originCity, record.originCountry].filter(Boolean).join(', ') ||
        'Haultrex Dispatch Desk';
      if (!record.currentLocation) {
        record.currentLocation = originLabel;
      }
      initialUpdate = {
        id: makeId(),
        shipmentId: record.id,
        status: record.status,
        location: originLabel,
        description:
          record.notes || `Shipment ${record.tracking} registered (${record.mode} freight).`,
        timestamp: new Date().toISOString(),
      };
      nextUpdates = [initialUpdate, ...current.trackingUpdates];
    } else if (
      cleanCurrentLocation &&
      cleanCurrentLocation.toLowerCase() !== prevLocation.toLowerCase()
    ) {
      initialUpdate = {
        id: makeId(),
        shipmentId: record.id,
        status: record.status,
        location: cleanCurrentLocation,
        description: `Current location updated to ${cleanCurrentLocation}.`,
        timestamp: new Date().toISOString(),
      };
      nextUpdates = [initialUpdate, ...current.trackingUpdates];
    }

    const res = await upsertSupabaseShipment(record, initialUpdate);
    if (!res.ok) {
      return { ok: false, state: current, error: res.error };
    }

    const nextShipments = isUpdate
      ? current.shipments.map((s) => (s.id === record.id ? record : s))
      : [record, ...current.shipments];

    const nextState = writeShipmentCache({
      ...current,
      shipments: nextShipments,
      trackingUpdates: nextUpdates,
    });
    return { ok: true, state: nextState };
  },

  async deleteShipmentAsync(id: string): Promise<RepositoryMutationResult> {
    await initSupabaseRuntimeConfig();
    const current = readShipmentStore();
    const res = await deleteSupabaseShipment(id);
    if (!res.ok) {
      return { ok: false, state: current, error: res.error };
    }
    const nextState = writeShipmentCache({
      ...current,
      shipments: current.shipments.filter((s) => s.id !== id),
      trackingUpdates: current.trackingUpdates.filter((u) => u.shipmentId !== id),
    });
    return { ok: true, state: nextState };
  },

  async recordTrackingUpdateAsync(
    shipmentId: string,
    input: Pick<TrackingUpdate, 'status' | 'location' | 'description'>
  ): Promise<RepositoryMutationResult> {
    await initSupabaseRuntimeConfig();
    const current = readShipmentStore();
    const cleanLocation = input.location.trim();
    const newUpdate: TrackingUpdate = {
      id: makeId(),
      shipmentId,
      status: input.status,
      location: cleanLocation,
      description: input.description.trim(),
      timestamp: new Date().toISOString(),
    };

    const res = await insertSupabaseTrackingUpdate(newUpdate);
    if (!res.ok) {
      return { ok: false, state: current, error: res.error };
    }

    const nextShipments = current.shipments.map((s) =>
      s.id === shipmentId
        ? { ...s, status: input.status, currentLocation: cleanLocation || s.currentLocation }
        : s
    );

    const nextState = writeShipmentCache({
      ...current,
      shipments: nextShipments,
      trackingUpdates: [newUpdate, ...current.trackingUpdates],
    });
    return { ok: true, state: nextState };
  },

  async setCurrentLocationAsync(
    shipmentId: string,
    location: string,
    description?: string
  ): Promise<RepositoryMutationResult> {
    await initSupabaseRuntimeConfig();
    const current = readShipmentStore();
    const cleanLocation = location.trim();
    const target = current.shipments.find((s) => s.id === shipmentId);
    if (!target || !cleanLocation) {
      return { ok: false, state: current, error: 'Select a valid shipment and location.' };
    }

    const newUpdate: TrackingUpdate = {
      id: makeId(),
      shipmentId,
      status: target.status,
      location: cleanLocation,
      description: description?.trim() || `Location updated to ${cleanLocation}.`,
      timestamp: new Date().toISOString(),
    };

    const res = await insertSupabaseTrackingUpdate(newUpdate);
    if (!res.ok) {
      return { ok: false, state: current, error: res.error };
    }

    const nextShipments = current.shipments.map((s) =>
      s.id === shipmentId ? { ...s, currentLocation: cleanLocation } : s
    );

    const nextState = writeShipmentCache({
      ...current,
      shipments: nextShipments,
      trackingUpdates: [newUpdate, ...current.trackingUpdates],
    });
    return { ok: true, state: nextState };
  },

  async saveDraftAsync(draft: EmailDraft): Promise<RepositoryMutationResult> {
    await initSupabaseRuntimeConfig();
    const current = readShipmentStore();
    const id = draft.id || makeId();
    const saved: EmailDraft = {
      ...draft,
      id,
      updated: new Date().toISOString(),
    };

    const res = await upsertSupabaseDraft(saved);
    if (!res.ok) {
      return { ok: false, state: current, error: res.error };
    }

    const exists = current.drafts.some((d) => d.id === saved.id);
    const nextDrafts = exists
      ? current.drafts.map((d) => (d.id === saved.id ? saved : d))
      : [saved, ...current.drafts];

    const nextState = writeShipmentCache({
      ...current,
      drafts: nextDrafts,
    });
    return { ok: true, state: nextState };
  },

  async deleteDraftAsync(id: string): Promise<RepositoryMutationResult> {
    await initSupabaseRuntimeConfig();
    const current = readShipmentStore();
    const res = await deleteSupabaseDraft(id);
    if (!res.ok) {
      return { ok: false, state: current, error: res.error };
    }
    const nextState = writeShipmentCache({
      ...current,
      drafts: current.drafts.filter((d) => d.id !== id),
    });
    return { ok: true, state: nextState };
  },

  async createQuoteShipmentAsync(params: {
    trackingNumber: string;
    service: string;
    company: string;
    contactName: string;
    email: string;
    phone: string;
    cargoNotes: string;
  }): Promise<RepositoryMutationResult> {
    const mode = params.service.toLowerCase().includes('air')
      ? 'Air'
      : params.service.toLowerCase().includes('ocean')
        ? 'Sea'
        : params.service.toLowerCase().includes('rail')
          ? 'Rail'
          : 'Road';

    const nowDate = new Date().toISOString().slice(0, 10);
    const record: Shipment = {
      id: makeId(),
      tracking: normalizeTrackingCode(params.trackingNumber),
      created: nowDate,
      status: 'Booked',
      currentLocation: 'Seattle, WA, US',
      mode,
      carrier: 'Haultrex Dispatch Review',
      sender: params.company || params.contactName,
      senderEmail: params.email,
      senderPhone: params.phone,
      originStreet: 'Origin pending confirmation',
      originCity: 'Seattle',
      originRegion: 'WA',
      originPostal: '98101',
      originCountry: 'US',
      recipient: params.company || params.contactName,
      recipientEmail: params.email,
      recipientPhone: params.phone,
      destinationStreet: 'Destination pending confirmation',
      destinationCity: 'Pending route',
      destinationRegion: '',
      destinationPostal: '',
      destinationCountry: 'US',
      cargo: `${params.service} quote request`,
      packages: '1',
      weight: 'TBD',
      dimensions: 'TBD',
      pickup: '',
      estimated: '',
      customFee: '0.00',
      total: '0.00',
      paid: '0.00',
      paymentMethod: 'Pending quote',
      paymentReference: params.trackingNumber,
      paymentStatus: 'Pending',
      notes:
        params.cargoNotes.trim() ||
        `Quote request logged by ${params.contactName} (${params.service}).`,
    };

    return this.saveShipmentAsync(record, false);
  },
};

export function getTrackingStage(status: ShipmentStatus): {
  step: number;
  pct: number;
  tone: 'default' | 'success' | 'warning' | 'danger';
} {
  switch (status) {
    case 'Booked':
      return { step: 0, pct: 16, tone: 'default' };
    case 'Picked up':
      return { step: 1, pct: 36, tone: 'default' };
    case 'In transit':
      return { step: 2, pct: 58, tone: 'default' };
    case 'Stopover':
      return { step: 2, pct: 64, tone: 'default' };
    case 'Held by Customs':
      return { step: 2, pct: 48, tone: 'warning' };
    case 'Delayed':
      return { step: 2, pct: 44, tone: 'warning' };
    case 'Exception':
    case 'Failed delivery':
      return { step: 3, pct: 74, tone: 'danger' };
    case 'Out for delivery':
      return { step: 3, pct: 84, tone: 'default' };
    case 'Delivered':
      return { step: 4, pct: 100, tone: 'success' };
    default:
      return { step: 0, pct: 16, tone: 'default' };
  }
}

export function formatOriginLine(s: Shipment): string {
  return [s.originCity, s.originRegion, s.originCountry].filter(Boolean).join(', ') || 'Origin pending';
}

export function formatDestinationLine(s: Shipment): string {
  return (
    [s.destinationCity, s.destinationRegion, s.destinationCountry].filter(Boolean).join(', ') ||
    'Destination pending'
  );
}

export function formatFullOrigin(s: Shipment): string {
  return [s.originStreet, s.originCity, s.originRegion, s.originPostal, s.originCountry]
    .filter(Boolean)
    .join(', ');
}

export function formatFullDestination(s: Shipment): string {
  return [
    s.destinationStreet,
    s.destinationCity,
    s.destinationRegion,
    s.destinationPostal,
    s.destinationCountry,
  ]
    .filter(Boolean)
    .join(', ');
}
