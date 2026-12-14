import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ClipboardList,
  Copy,
  Eye,
  FileText,
  Mail,
  MapPin,
  PackagePlus,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  Ship,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatDestinationLine,
  formatFullDestination,
  formatFullOrigin,
  formatOriginLine,
  getSupabaseStatus,
  SHIPMENT_STATUSES,
  shipmentRepository,
  type EmailDraft,
  type Shipment,
  type ShipmentStatus,
  type TrackingUpdate,
} from '../data/shipmentRepository';
import { renderEmailHtml, renderEmailText } from '../utils/emailTemplate';
import { extractEdgeFunctionError, getSupabaseClient } from '../lib/supabaseClient';
import { PrintInvoiceModal } from '../components/admin/PrintInvoiceModal';
import { StatusText, TrackingUpdatesModal } from '../components/admin/TrackingUpdatesModal';

export type AdminTab = 'overview' | 'shipments' | 'emails';

interface AdminPageProps {
  authToken: string;
  adminEmail?: string;
  activeTab?: AdminTab;
  onTabChange?: (tab: AdminTab) => void;
  shipments: Shipment[];
  trackingUpdates: TrackingUpdate[];
  drafts: EmailDraft[];
  onRefreshStore: () => void;
  onTrackShipment: (trackingNumber: string) => void;
  onSignOut?: () => void;
}

const emptyShipment: Omit<Shipment, 'id' | 'tracking' | 'created'> = {
  status: 'Booked',
  currentLocation: '',
  mode: 'Air',
  carrier: 'Haultrex Express Corridor',
  sender: '',
  senderEmail: '',
  senderPhone: '',
  originStreet: '',
  originCity: '',
  originRegion: '',
  originPostal: '',
  originCountry: '',
  recipient: '',
  recipientEmail: '',
  recipientPhone: '',
  destinationStreet: '',
  destinationCity: '',
  destinationRegion: '',
  destinationPostal: '',
  destinationCountry: '',
  cargo: '',
  packages: '1',
  weight: '',
  dimensions: '',
  pickup: '',
  estimated: '',
  customFee: '0.00',
  total: '0.00',
  paid: '0.00',
  paymentMethod: '',
  paymentReference: '',
  paymentStatus: 'Pending',
  notes: '',
};

const asMoney = (val: string | number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
    Number(val) || 0
  );

const niceDate = (d: string) => {
  if (!d) return '—';
  const parsed = new Date(`${d.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return d;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

function Field({
  label,
  name,
  value,
  required = false,
  type = 'text',
  placeholder = '',
  min,
  step,
}: {
  label: string;
  name: string;
  value?: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
  min?: string;
  step?: string;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={`field-${name}`} className="block text-xs font-semibold text-[#191919]">
        {label}
        {required ? ' *' : ''}
      </label>
      <input
        id={`field-${name}`}
        name={name}
        type={type}
        defaultValue={value}
        required={required}
        placeholder={placeholder}
        min={min}
        step={step}
        className="w-full min-h-[42px] px-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
      />
    </div>
  );
}

function AddressFields({
  prefix,
  title,
  data,
}: {
  prefix: 'origin' | 'destination';
  title: string;
  data?: Shipment;
}) {
  const isSender = prefix === 'origin';
  return (
    <section className="rounded-xl bg-white border border-black/10 p-5 space-y-4">
      <h3 className="text-sm font-bold text-[#191919]">{title}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field
          label={isSender ? 'Sender name' : 'Recipient name'}
          name={isSender ? 'sender' : 'recipient'}
          value={data?.[isSender ? 'sender' : 'recipient']}
          required
        />
        <Field
          label="Email"
          name={isSender ? 'senderEmail' : 'recipientEmail'}
          value={data?.[isSender ? 'senderEmail' : 'recipientEmail']}
          type="email"
        />
        <Field
          label="Phone"
          name={isSender ? 'senderPhone' : 'recipientPhone'}
          value={data?.[isSender ? 'senderPhone' : 'recipientPhone']}
        />
        <Field
          label="Street address"
          name={isSender ? 'originStreet' : 'destinationStreet'}
          value={data?.[isSender ? 'originStreet' : 'destinationStreet']}
          required
        />
        <Field
          label="City"
          name={isSender ? 'originCity' : 'destinationCity'}
          value={data?.[isSender ? 'originCity' : 'destinationCity']}
          required
        />
        <Field
          label="State / province"
          name={isSender ? 'originRegion' : 'destinationRegion'}
          value={data?.[isSender ? 'originRegion' : 'destinationRegion']}
        />
        <Field
          label="Postal code"
          name={isSender ? 'originPostal' : 'destinationPostal'}
          value={data?.[isSender ? 'originPostal' : 'destinationPostal']}
        />
        <Field
          label="Country"
          name={isSender ? 'originCountry' : 'destinationCountry'}
          value={data?.[isSender ? 'originCountry' : 'destinationCountry']}
          required
        />
      </div>
    </section>
  );
}

function ShipmentModal({
  shipment,
  latestLocation,
  onClose,
  onSave,
}: {
  shipment?: Shipment;
  latestLocation?: string;
  onClose: () => void;
  onSave: (s: Shipment) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(
    shipment?.currentLocation || latestLocation || ''
  );
  const [baseCharge, setBaseCharge] = useState(() =>
    shipment
      ? Math.max(0, Number(shipment.total) - Number(shipment.customFee || 0)).toFixed(2)
      : '0.00'
  );
  const [customFee, setCustomFee] = useState(shipment?.customFee || '0.00');
  const calculatedTotal = (Number(baseCharge) || 0) + (Number(customFee) || 0);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const values = Object.fromEntries(fd.entries()) as Record<string, string>;
    const clean = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()]));

    if (!clean.sender || !clean.recipient || !clean.originCity || !clean.destinationCity) {
      setError('Sender, recipient, and both city fields are required.');
      return;
    }

    const baseAmount = Number(clean.baseCharge || 0);
    const customAmount = Number(clean.customFee || 0);
    const paidAmount = Number(clean.paid || 0);
    if (
      ![baseAmount, customAmount, paidAmount].every(Number.isFinite) ||
      baseAmount < 0 ||
      customAmount < 0 ||
      paidAmount < 0
    ) {
      setError('Charges, custom fee, and amount paid must be valid non-negative numbers.');
      return;
    }

    const totalNum = baseAmount + customAmount;
    const now = new Date().toISOString().slice(0, 10);
    const record: Shipment = {
      ...emptyShipment,
      ...clean,
      currentLocation: currentLocation.trim(),
      id: shipment?.id || shipmentRepository.makeId(),
      tracking: shipment?.tracking || clean.tracking || '',
      created: shipment?.created || now,
      status: (clean.status as ShipmentStatus) || 'Booked',
      customFee: customAmount.toFixed(2),
      total: totalNum.toFixed(2),
      paid: paidAmount.toFixed(2),
      paymentStatus:
        paidAmount >= totalNum && totalNum > 0
          ? 'Paid'
          : paidAmount > 0
            ? 'Partial'
            : ((clean.paymentStatus as Shipment['paymentStatus']) || 'Pending'),
    };
    setError('');
    setSaving(true);
    try {
      const result = await onSave(record);
      if (!result.ok) {
        setError(result.error || 'Failed to save shipment to Supabase.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#F9F9F9] border border-black/15 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shipment-modal-title"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white border-b border-black/10">
          <h2 id="shipment-modal-title" className="text-lg font-bold text-[#191919]">
            {shipment ? `Update shipment · ${shipment.tracking}` : 'Create new shipment'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-lg border border-black/10 flex items-center justify-center text-[#191919] hover:border-[#191919] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2.5 rounded-xl bg-[#FBE7E3] border border-[#EF3B24]/30 px-4 py-3 text-sm text-[#C92F18]"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <section className="rounded-xl bg-white border border-black/10 p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#191919]">Shipment details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label htmlFor="shipment-status" className="block text-xs font-semibold text-[#191919]">
                  Status
                </label>
                <select
                  id="shipment-status"
                  name="status"
                  defaultValue={shipment?.status || 'Booked'}
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                >
                  {SHIPMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="shipment-mode" className="block text-xs font-semibold text-[#191919]">
                  Mode
                </label>
                <select
                  id="shipment-mode"
                  name="mode"
                  defaultValue={shipment?.mode || 'Air'}
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                >
                  {['Air', 'Road', 'Sea', 'Rail'].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <Field
                label="Tracking code (auto if blank)"
                name="tracking"
                value={shipment?.tracking || ''}
                placeholder="HTX-XXXXXX"
              />
              <Field label="Carrier" name="carrier" value={shipment?.carrier || 'Haultrex Express'} required />
              <Field label="Cargo description" name="cargo" value={shipment?.cargo} required />
              <Field label="Package count" name="packages" type="number" value={shipment?.packages || '1'} required />
              <Field label="Weight" name="weight" value={shipment?.weight} placeholder="e.g. 42 kg" />
              <Field label="Dimensions" name="dimensions" value={shipment?.dimensions} placeholder="e.g. 60 × 40 × 35 cm" />
              <Field label="Pickup date" name="pickup" type="date" value={shipment?.pickup} />
              <Field label="Estimated delivery" name="estimated" type="date" value={shipment?.estimated} />
            </div>
          </section>

          <section className="rounded-xl bg-white border border-[#EF3B24]/30 p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#191919] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#EF3B24]" />
                  <span>Current location &amp; live route position</span>
                </h3>
                <p className="text-xs text-[#616161] mt-0.5">
                  Shown on the public Track Shipment overview and pins the active map marker. You can update this anytime.
                </p>
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="field-currentLocation" className="block text-xs font-semibold text-[#191919]">
                Current location
              </label>
              <input
                id="field-currentLocation"
                name="currentLocation"
                type="text"
                value={currentLocation}
                onChange={(e) => setCurrentLocation(e.target.value)}
                placeholder="e.g. Frankfurt Cargo Terminal, Germany"
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
              />
            </div>
          </section>

          <AddressFields prefix="origin" title="Sender & origin" data={shipment} />
          <AddressFields prefix="destination" title="Recipient & destination" data={shipment} />

          <section className="rounded-xl bg-white border border-black/10 p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#191919]">Charges &amp; payment</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="shipment-base-charge" className="block text-xs font-semibold text-[#191919]">
                  Shipping charge (USD) *
                </label>
                <input
                  id="shipment-base-charge"
                  name="baseCharge"
                  type="number"
                  min="0"
                  step="0.01"
                  value={baseCharge}
                  onChange={(e) => setBaseCharge(e.target.value)}
                  required
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] tabular-nums focus:outline-none focus:border-[#EF3B24]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="shipment-custom-fee" className="block text-xs font-semibold text-[#191919]">
                  Customs / clearance fee (USD)
                </label>
                <input
                  id="shipment-custom-fee"
                  name="customFee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={customFee}
                  onChange={(e) => setCustomFee(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] tabular-nums focus:outline-none focus:border-[#EF3B24]"
                />
              </div>

              <div
                className="sm:col-span-2 flex items-center justify-between rounded-lg bg-[#F9F9F9] border border-black/10 px-4 py-3 text-sm"
                aria-live="polite"
              >
                <span className="text-[#616161]">Total charge including customs fee</span>
                <strong className="text-base font-bold text-[#191919] tabular-nums">
                  {asMoney(calculatedTotal)}
                </strong>
              </div>

              <Field
                label="Amount paid (USD)"
                name="paid"
                type="number"
                min="0"
                step="0.01"
                value={shipment?.paid || '0.00'}
                required
              />
              <Field label="Payment method" name="paymentMethod" value={shipment?.paymentMethod} />
              <Field label="Payment reference" name="paymentReference" value={shipment?.paymentReference} />
            </div>
          </section>

          <section className="rounded-xl bg-white border border-black/10 p-5 space-y-2">
            <label htmlFor="shipment-notes" className="block text-sm font-bold text-[#191919]">
              Operations notes
            </label>
            <textarea
              id="shipment-notes"
              name="notes"
              rows={3}
              defaultValue={shipment?.notes}
              className="w-full p-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
            />
          </section>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 rounded-lg border border-black/15 text-xs font-semibold text-[#191919] hover:border-[#191919] disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>
                {saving
                  ? 'Saving to cloud...'
                  : shipment
                    ? 'Save changes'
                    : 'Create shipment'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DetailPanel({
  shipment,
  currentLocation,
  updateCount,
  onEdit,
  onPrint,
  onTracking,
  onTrackPublic,
  onPrepareEmail,
  onSetLocation,
}: {
  shipment: Shipment;
  currentLocation: string;
  updateCount: number;
  onEdit: () => void;
  onPrint: () => void;
  onTracking: () => void;
  onTrackPublic: () => void;
  onPrepareEmail: () => void;
  onSetLocation: (location: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const balance = Math.max(0, Number(shipment.total) - Number(shipment.paid));
  const [locationInput, setLocationInput] = useState(currentLocation);
  const [updatingLocation, setUpdatingLocation] = useState(false);
  const [locationError, setLocationError] = useState('');

  useEffect(() => {
    setLocationInput(currentLocation);
    setLocationError('');
  }, [shipment.id, currentLocation]);

  async function handleLocationSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = locationInput.trim();
    if (!trimmed) return;
    setUpdatingLocation(true);
    setLocationError('');
    try {
      const res = await onSetLocation(trimmed);
      if (!res.ok) {
        setLocationError(res.error || 'Could not update location in Supabase.');
      }
    } finally {
      setUpdatingLocation(false);
    }
  }

  return (
    <aside className="rounded-2xl bg-white border border-black/10 p-6 space-y-5">
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-black/10">
        <div>
          <div className="font-[family-name:var(--font-mono)] text-lg font-bold text-[#191919]">
            {shipment.tracking}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <StatusText status={shipment.status} />
            {currentLocation && (
              <span className="inline-flex items-center gap-1 text-xs text-[#616161]">
                <MapPin className="w-3 h-3 text-[#EF3B24]" />
                <span>{currentLocation}</span>
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onEdit}
            title="Edit shipment"
            aria-label="Edit shipment"
            className="w-9 h-9 rounded-lg border border-black/10 flex items-center justify-center text-[#191919] hover:border-[#EF3B24] hover:text-[#EF3B24] cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onPrint}
            title="Print record"
            aria-label="Print shipment record"
            className="w-9 h-9 rounded-lg border border-black/10 flex items-center justify-center text-[#191919] hover:border-[#EF3B24] hover:text-[#EF3B24] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="pb-4 border-b border-black/10 space-y-3">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#616161]">
          Live Tracking Sync
        </div>
        <p className="text-xs text-[#616161]">
          {updateCount} recorded {updateCount === 1 ? 'update' : 'updates'} · synced directly to
          the public Track Shipment page.
        </p>

        <form onSubmit={handleLocationSubmit} className="space-y-1.5">
          <label
            htmlFor="detail-current-location"
            className="block text-[11px] font-semibold text-[#191919]"
          >
            Current location
          </label>
          <div className="flex gap-2">
            <input
              id="detail-current-location"
              type="text"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="e.g. Frankfurt Cargo Terminal"
              className="flex-1 min-w-0 min-h-[38px] px-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-xs text-[#191919] focus:outline-none focus:border-[#EF3B24]"
            />
            <button
              type="submit"
              disabled={
                updatingLocation || !locationInput.trim() || locationInput.trim() === currentLocation
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#191919] hover:bg-[#333333] disabled:opacity-45 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{updatingLocation ? 'Saving...' : 'Set location'}</span>
            </button>
          </div>
          {locationError && (
            <div className="text-[11px] text-[#C92F18] font-medium pt-0.5">{locationError}</div>
          )}
        </form>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onTracking}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-xs font-semibold cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>{updateCount ? 'Add / Review Updates' : 'Add Tracking Update'}</span>
          </button>
          <button
            type="button"
            onClick={onTrackPublic}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-black/15 hover:border-[#191919] text-xs font-semibold text-[#191919] cursor-pointer"
          >
            <span>View in Live Tracker</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="pb-4 border-b border-black/10 space-y-2.5">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#616161]">
          Movement
        </h3>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[#616161] block">Mode / carrier</span>
            <strong className="font-medium text-[#191919]">
              {shipment.mode} · {shipment.carrier || 'Unassigned'}
            </strong>
          </div>
          <div>
            <span className="text-[#616161] block">Cargo</span>
            <strong className="font-medium text-[#191919]">{shipment.cargo || '—'}</strong>
          </div>
          <div>
            <span className="text-[#616161] block">Packages / weight</span>
            <strong className="font-medium text-[#191919]">
              {shipment.packages} pkg · {shipment.weight || '—'}
            </strong>
          </div>
          <div>
            <span className="text-[#616161] block">Pickup / ETA</span>
            <strong className="font-medium text-[#191919] tabular-nums">
              {niceDate(shipment.pickup)} / {niceDate(shipment.estimated)}
            </strong>
          </div>
        </div>
      </div>

      <div className="pb-4 border-b border-black/10 space-y-2.5">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#616161]">
          Origin &amp; Destination
        </h3>
        <div className="space-y-2 text-xs">
          <div>
            <span className="text-[#616161] block">Sender</span>
            <strong className="font-medium text-[#191919]">{shipment.sender}</strong>
            <div className="text-[#616161]">{formatFullOrigin(shipment)}</div>
          </div>
          <div>
            <span className="text-[#616161] block">Recipient</span>
            <strong className="font-medium text-[#191919]">{shipment.recipient}</strong>
            <div className="text-[#616161]">{formatFullDestination(shipment)}</div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#616161]">
          Charges &amp; Correspondence
        </h3>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[#616161] block">Total / Paid</span>
            <strong className="font-medium text-[#191919] tabular-nums">
              {asMoney(shipment.total)} / {asMoney(shipment.paid)}
            </strong>
          </div>
          <div>
            <span className="text-[#616161] block">Balance due</span>
            <strong className="font-bold text-[#EF3B24] tabular-nums">
              {asMoney(balance)}
            </strong>
          </div>
        </div>
        <button
          type="button"
          onClick={onPrepareEmail}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-black/15 hover:border-[#191919] text-xs font-semibold text-[#191919] cursor-pointer"
        >
          <Mail className="w-3.5 h-3.5" />
          <span>Email Customer Update</span>
        </button>
      </div>
    </aside>
  );
}

export function AdminPage({
  authToken,
  adminEmail: _adminEmail,
  activeTab,
  onTabChange,
  shipments,
  trackingUpdates,
  drafts,
  onRefreshStore,
  onTrackShipment,
  onSignOut: _onSignOut,
}: AdminPageProps) {
  const [internalTab, setInternalTab] = useState<AdminTab>('overview');
  const tab = activeTab ?? internalTab;
  const setTab = (next: AdminTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const [selectedId, setSelectedId] = useState<string | null>(shipments[0]?.id ?? null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All statuses');
  const [editing, setEditing] = useState<Shipment | undefined>();
  const [confirmDelete, setConfirmDelete] = useState<Shipment | null>(null);
  const [trackingModalShipment, setTrackingModalShipment] = useState<Shipment | null>(null);
  const [printModalShipment, setPrintModalShipment] = useState<Shipment | null>(null);
  const [toast, setToast] = useState('');

  const [draftTracking, setDraftTracking] = useState('');
  const [draftRecipient, setDraftRecipient] = useState('');
  const [draftSubject, setDraftSubject] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [previewEmailHtml, setPreviewEmailHtml] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSendError, setEmailSendError] = useState('');
  const [resendStatus, setResendStatus] = useState<{
    checked: boolean;
    configured: boolean;
    fromEmail: string;
  }>({
    checked: false,
    configured: false,
    fromEmail: 'Haultrex Logistics <onboarding@resend.dev>',
  });
  const supabaseStatus = getSupabaseStatus();

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  useEffect(() => {
    let active = true;
    const client = getSupabaseClient();
    if (!client) {
      setResendStatus((prev) => ({ ...prev, checked: true, configured: false }));
      return;
    }

    void client.functions
      .invoke<{ ok?: boolean; configured?: boolean; fromEmail?: string }>('send-admin-email', {
        body: { action: 'status' },
      })
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data) {
          setResendStatus((prev) => ({ ...prev, checked: true, configured: false }));
          return;
        }
        setResendStatus({
          checked: true,
          configured: Boolean(data.configured),
          fromEmail: data.fromEmail || 'Haultrex Logistics <onboarding@resend.dev>',
        });
      })
      .catch(() => {
        if (!active) return;
        setResendStatus((prev) => ({ ...prev, checked: true }));
      });
    return () => {
      active = false;
    };
  }, [authToken]);

  useEffect(() => {
    if (selectedId && !shipments.some((s) => s.id === selectedId)) {
      setSelectedId(shipments[0]?.id ?? null);
    }
  }, [shipments, selectedId]);

  const selected = shipments.find((s) => s.id === selectedId) || null;

  const visible = useMemo(
    () =>
      shipments
        .filter((s) => {
          const term = search.trim().toLowerCase();
          const matches =
            !term ||
            [s.tracking, s.sender, s.recipient, s.originCity, s.destinationCity, s.carrier].some(
              (v) => v.toLowerCase().includes(term)
            );
          return matches && (filter === 'All statuses' || s.status === filter);
        })
        .sort((a, b) => b.created.localeCompare(a.created)),
    [shipments, search, filter]
  );

  const balanceTotal = shipments.reduce(
    (sum, s) => sum + Math.max(0, Number(s.total) - Number(s.paid)),
    0
  );
  const inMotionCount = shipments.filter(
    (s) => s.status === 'In transit' || s.status === 'Picked up' || s.status === 'Out for delivery'
  ).length;
  const bookedCount = shipments.filter((s) => s.status === 'Booked').length;

  async function handleSaveShipment(
    record: Shipment
  ): Promise<{ ok: boolean; error?: string }> {
    const isUpdate = shipments.some((s) => s.id === record.id);
    const result = await shipmentRepository.saveShipmentAsync(record, isUpdate);
    onRefreshStore();
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    const savedRecord =
      result.state.shipments.find((s) => s.id === record.id) ?? result.state.shipments[0];
    if (savedRecord) setSelectedId(savedRecord.id);
    setEditing(undefined);
    setTab('shipments');
    notify(
      isUpdate
        ? `Updated ${savedRecord?.tracking ?? record.tracking} in Supabase & Tracker.`
        : `Saved ${savedRecord?.tracking ?? ''} to Supabase & synced to Tracker.`
    );
    return { ok: true };
  }

  async function handleDeleteShipment(s: Shipment) {
    const result = await shipmentRepository.deleteShipmentAsync(s.id);
    onRefreshStore();
    if (!result.ok) {
      notify(result.error || `Failed to delete ${s.tracking} from Supabase.`);
      return;
    }
    setConfirmDelete(null);
    notify(`Deleted ${s.tracking} from Supabase.`);
  }

  const latestLocationMap = useMemo(() => {
    const map = new Map<string, string>();
    const sorted = [...trackingUpdates].sort((a, b) =>
      String(b.timestamp || '').localeCompare(String(a.timestamp || ''))
    );
    for (const upd of sorted) {
      if (!map.has(upd.shipmentId) && upd.location.trim()) {
        map.set(upd.shipmentId, upd.location.trim());
      }
    }
    return map;
  }, [trackingUpdates]);

  const getResolvedLocation = (s: Shipment): string =>
    (s.currentLocation || latestLocationMap.get(s.id) || '').trim();

  async function handleSaveTrackingUpdate(
    input: Pick<TrackingUpdate, 'status' | 'location' | 'description'>
  ): Promise<{ ok: boolean; error?: string }> {
    if (!trackingModalShipment) return { ok: false, error: 'No shipment selected.' };
    const result = await shipmentRepository.recordTrackingUpdateAsync(
      trackingModalShipment.id,
      input
    );
    onRefreshStore();
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    setSelectedId(trackingModalShipment.id);
    notify(`Saved tracking checkpoint for ${trackingModalShipment.tracking} to Supabase.`);
    return { ok: true };
  }

  async function handleSetCurrentLocation(
    shipment: Shipment,
    nextLocation: string
  ): Promise<{ ok: boolean; error?: string }> {
    const result = await shipmentRepository.setCurrentLocationAsync(shipment.id, nextLocation);
    onRefreshStore();
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    setSelectedId(shipment.id);
    notify(`Updated current location for ${shipment.tracking} in Supabase.`);
    return { ok: true };
  }

  function prepareDraft(s?: Shipment) {
    setEditingDraftId(null);
    setDraftTracking(s?.tracking || '');
    setDraftRecipient(s?.recipientEmail || '');
    setDraftSubject(s ? `Shipment update · ${s.tracking}` : '');
    setDraftBody(
      s
        ? `Hello ${s.recipient},\n\nHere is a quick update about your shipment ${s.tracking}.\n\nCurrent status: ${s.status}\nEstimated delivery: ${niceDate(s.estimated)}\n\nPlease contact your logistics coordinator if you have questions.\n\nHaultrex Logistics`
        : ''
    );
    setTab('emails');
  }

  async function handleSaveDraft(e: FormEvent) {
    e.preventDefault();
    const match = shipments.find((s) => s.tracking === draftTracking);
    const draft: EmailDraft = {
      id: editingDraftId || shipmentRepository.makeId(),
      shipmentId: match?.id ?? null,
      tracking: draftTracking,
      recipient: draftRecipient,
      subject: draftSubject,
      body: draftBody,
      updated: new Date().toISOString(),
    };
    const res = await shipmentRepository.saveDraftAsync(draft);
    onRefreshStore();
    if (!res.ok) {
      setEmailSendError(res.error || 'Could not save draft to Supabase.');
      return;
    }
    setEmailSendError('');
    setEditingDraftId(res.state.drafts[0]?.id ?? draft.id);
    notify(`Draft saved to Supabase${match ? ` for ${match.tracking}` : ''}.`);
  }

  function getTemplateContext() {
    const match = shipments.find((s) => s.tracking === draftTracking);
    return {
      subject: draftSubject || 'Shipment update',
      body: draftBody || 'Enter a message to preview.',
      tracking: draftTracking || undefined,
      status: match?.status,
      route: match
        ? `${formatOriginLine(match)} → ${formatDestinationLine(match)}`
        : undefined,
      eta: match?.estimated ? niceDate(match.estimated) : undefined,
      siteUrl: window.location.origin,
    };
  }

  function handleCopyPlainEmail() {
    const text = renderEmailText(getTemplateContext());
    void navigator.clipboard?.writeText(text);
    notify('Email text copied to clipboard.');
  }

  async function handleSendEmail() {
    setEmailSendError('');
    if (!draftRecipient.trim() || !draftSubject.trim() || !draftBody.trim()) {
      setEmailSendError('Recipient email, subject, and message body are required to send.');
      return;
    }

    const client = getSupabaseClient();
    if (!client) {
      setEmailSendError('Customer email service is temporarily unavailable.');
      return;
    }

    const match = shipments.find((s) => s.tracking === draftTracking);
    setSendingEmail(true);
    try {
      const { data, error } = await client.functions.invoke<{
        ok?: boolean;
        error?: string;
        to?: string;
      }>('send-admin-email', {
        body: {
          to: draftRecipient.trim(),
          subject: draftSubject.trim(),
          body: draftBody.trim(),
          tracking: draftTracking || undefined,
          status: match?.status,
          route: match
            ? `${formatOriginLine(match)} → ${formatDestinationLine(match)}`
            : undefined,
          eta: match?.estimated ? niceDate(match.estimated) : undefined,
        },
      });

      if (error || !data?.ok) {
        const message = error
          ? await extractEdgeFunctionError(error)
          : data?.error || 'Failed to send customer email.';
        setEmailSendError(message);
        return;
      }

      const recipientShown = data.to || draftRecipient.trim();
      if (editingDraftId) {
        await shipmentRepository.deleteDraftAsync(editingDraftId);
        onRefreshStore();
      }
      setEditingDraftId(null);
      setDraftTracking('');
      setDraftRecipient('');
      setDraftSubject('');
      setDraftBody('');
      setPreviewEmailHtml(false);
      notify(`Email sent to ${recipientShown}.`);
    } catch {
      setEmailSendError('Network error while sending customer email.');
    } finally {
      setSendingEmail(false);
    }
  }

  return (
    <div className="bg-[#F9F9F9] min-h-[calc(100vh-72px)]">
      {/* Sub-navigation bar */}
      <div className="bg-white border-b border-black/10">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-12 sm:h-14 flex items-center justify-between gap-4">
          <div className="sm:hidden text-xs font-semibold uppercase tracking-wider text-[#616161]">
            {tab === 'overview'
              ? 'Overview'
              : tab === 'shipments'
                ? `Shipments (${shipments.length})`
                : `Customer Email (${drafts.length})`}
          </div>
          <nav className="hidden sm:flex items-center gap-6 text-sm" aria-label="Operations navigation">
            <button
              type="button"
              onClick={() => setTab('overview')}
              className={`py-4 border-b-2 font-medium transition-colors cursor-pointer ${
                tab === 'overview'
                  ? 'border-[#EF3B24] text-[#191919] font-semibold'
                  : 'border-transparent text-[#616161] hover:text-[#191919]'
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => setTab('shipments')}
              className={`py-4 border-b-2 font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                tab === 'shipments'
                  ? 'border-[#EF3B24] text-[#191919] font-semibold'
                  : 'border-transparent text-[#616161] hover:text-[#191919]'
              }`}
            >
              <span>Shipments</span>
              <span className="text-xs text-[#616161] tabular-nums">({shipments.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('emails')}
              className={`py-4 border-b-2 font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                tab === 'emails'
                  ? 'border-[#EF3B24] text-[#191919] font-semibold'
                  : 'border-transparent text-[#616161] hover:text-[#191919]'
              }`}
            >
              <span>Customer Email</span>
              <span className="text-xs text-[#616161] tabular-nums">({drafts.length})</span>
            </button>
          </nav>

          <div className="flex items-center gap-3 text-xs text-[#616161]">
            <span
              className={`font-medium ${
                supabaseStatus.state === 'connected'
                  ? 'text-emerald-700'
                  : supabaseStatus.state === 'error'
                    ? 'text-[#C92F18]'
                    : 'text-amber-700'
              }`}
              title={supabaseStatus.message}
            >
              {supabaseStatus.state === 'connected'
                ? 'Cloud Sync Active'
                : supabaseStatus.state === 'error'
                  ? 'Sync Attention Needed'
                  : supabaseStatus.state === 'checking'
                    ? 'Syncing...'
                    : 'Offline Mode'}
            </span>
            <button
              type="button"
              onClick={() => {
                void shipmentRepository.syncFromServer().then((next) => {
                  onRefreshStore();
                  notify(
                    next
                      ? 'Synced with Supabase database.'
                      : getSupabaseStatus().message || 'Could not reach Supabase.'
                  );
                });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/12 hover:border-[#191919] text-[#191919] font-medium cursor-pointer"
              title="Sync shipments with database"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 space-y-8">
        {(supabaseStatus.state === 'error' || supabaseStatus.state === 'not_configured') && (
          <div
            role="alert"
            className="rounded-xl bg-[#FBE7E3] border border-[#EF3B24]/40 px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#C92F18]"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Supabase cloud sync issue</div>
                <div className="mt-0.5 text-[#7F1D1D]">{supabaseStatus.message}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                void shipmentRepository.syncFromServer().then(() => {
                  onRefreshStore();
                });
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#EF3B24]/30 hover:border-[#C92F18] text-xs font-semibold text-[#C92F18] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Sync</span>
            </button>
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-[#616161] pb-4 border-b border-black/10">
          <span>
            Haultrex Global Logistics /{' '}
            {tab === 'overview'
              ? 'Operations Desk'
              : tab === 'shipments'
                ? 'Shipment Register'
                : 'Customer Correspondence'}
          </span>
          <span className="tabular-nums">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </span>
        </div>

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#EF3B24]">
                  Operations Snapshot
                </p>
                <h1 className="text-3xl sm:text-4xl font-bold text-[#191919] mt-1">
                  Good day. Here&apos;s the desk.
                </h1>
                <p className="text-sm sm:text-base text-[#616161] mt-1">
                  Create shipments, update live checkpoints, and print invoices synced directly
                  with the public tracking portal.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing({ ...emptyShipment, id: '', tracking: '', created: '' })}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-sm font-semibold shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New shipment</span>
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl bg-white border border-black/10 p-5">
                <div className="text-xs text-[#616161]">Total shipments</div>
                <div className="text-3xl font-bold text-[#191919] mt-2 tabular-nums">
                  {String(shipments.length).padStart(2, '0')}
                </div>
                <div className="text-xs text-[#616161] mt-1">Across all statuses</div>
              </div>
              <div className="rounded-xl bg-white border border-black/10 p-5">
                <div className="text-xs text-[#616161]">In motion</div>
                <div className="text-3xl font-bold text-[#EF3B24] mt-2 tabular-nums">
                  {String(inMotionCount).padStart(2, '0')}
                </div>
                <div className="text-xs text-[#616161] mt-1">Picked up or in transit</div>
              </div>
              <div className="rounded-xl bg-white border border-black/10 p-5">
                <div className="text-xs text-[#616161]">Awaiting pickup</div>
                <div className="text-3xl font-bold text-[#191919] mt-2 tabular-nums">
                  {String(bookedCount).padStart(2, '0')}
                </div>
                <div className="text-xs text-[#616161] mt-1">Booked shipments</div>
              </div>
              <div className="rounded-xl bg-white border border-black/10 p-5">
                <div className="text-xs text-[#616161]">Balance outstanding</div>
                <div className="text-3xl font-bold text-[#191919] mt-2 tabular-nums">
                  {asMoney(balanceTotal)}
                </div>
                <div className="text-xs text-[#616161] mt-1">From shipment invoices</div>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-black/10 overflow-hidden">
              <div className="px-6 py-4 border-b border-black/10 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-[#191919]">Recent shipments</h2>
                  <p className="text-xs text-[#616161]">
                    Click any shipment to inspect or push a live tracking update
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('shipments')}
                  className="px-3.5 py-2 rounded-lg border border-black/15 hover:border-[#191919] text-xs font-semibold text-[#191919] cursor-pointer"
                >
                  View all
                </button>
              </div>
              <ShipmentTable
                shipments={[...shipments].sort((a, b) => b.created.localeCompare(a.created)).slice(0, 5)}
                latestLocationMap={latestLocationMap}
                selectedId={selectedId}
                onSelect={(s) => {
                  setSelectedId(s.id);
                  setTab('shipments');
                }}
                onEdit={(s) => setEditing(s)}
                onTrackPublic={(s) => onTrackShipment(s.tracking)}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-8 rounded-2xl bg-white border border-black/10 p-6 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#EF3B24]">
                  Database &amp; Sync Status
                </p>
                <h2 className="text-lg font-bold text-[#191919]">
                  {supabaseStatus.state === 'connected'
                    ? 'Connected to Operations Cloud.'
                    : supabaseStatus.state === 'error'
                      ? 'Operations sync needs attention.'
                      : 'Running in offline session mode.'}
                </h2>
                <p className="text-sm text-[#616161] leading-relaxed">
                  {supabaseStatus.state === 'connected'
                    ? 'Shipments, tracking checkpoints, and email drafts are persisted centrally and synced immediately to Track Shipment.'
                    : supabaseStatus.message}
                </p>
              </div>
              <div className="lg:col-span-4 rounded-2xl bg-[#191919] text-white p-6 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#EF3B24]">
                    Quick Action
                  </p>
                  <p className="text-sm text-[#B0B0B0] mt-2">
                    Register a new cargo booking and generate its HTX tracking reference.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditing({ ...emptyShipment, id: '', tracking: '', created: '' })}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-sm font-semibold cursor-pointer"
                >
                  <PackagePlus className="w-4 h-4" />
                  <span>Record a shipment</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SHIPMENTS TAB */}
        {tab === 'shipments' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#EF3B24]">
                  Shipment Register
                </p>
                <h1 className="text-3xl font-bold text-[#191919] mt-1">Shipments</h1>
                <p className="text-sm text-[#616161] mt-1">
                  Create, edit, print waybills, and record live checkpoints.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing({ ...emptyShipment, id: '', tracking: '', created: '' })}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-sm font-semibold shrink-0 cursor-pointer"
              >
                <PackagePlus className="w-4 h-4" />
                <span>Create shipment</span>
              </button>
            </div>

            {confirmDelete && (
              <div
                role="alert"
                className="rounded-xl bg-[#FBE7E3] border border-[#EF3B24]/40 px-5 py-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 text-sm text-[#191919]">
                  <AlertTriangle className="w-5 h-5 text-[#C92F18] shrink-0" />
                  <span>
                    Permanently delete{' '}
                    <strong className="font-[family-name:var(--font-mono)]">
                      {confirmDelete.tracking}
                    </strong>{' '}
                    and its checkpoint history?
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(null)}
                    className="px-3.5 py-1.5 rounded-lg bg-white border border-black/15 text-xs font-semibold text-[#191919] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteShipment(confirmDelete)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#C92F18] text-white text-xs font-semibold cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 rounded-2xl bg-white border border-black/10 overflow-hidden">
                <div className="p-4 border-b border-black/10 flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#616161] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search tracking, sender, recipient, city, carrier"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="w-full min-h-[42px] pl-10 pr-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                    />
                  </div>
                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    aria-label="Filter by status"
                    className="min-h-[42px] px-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                  >
                    <option>All statuses</option>
                    {SHIPMENT_STATUSES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <ShipmentTable
                  shipments={visible}
                  latestLocationMap={latestLocationMap}
                  selectedId={selectedId}
                  onSelect={(s) => setSelectedId(s.id)}
                  onEdit={(s) => setEditing(s)}
                  onDelete={(s) => setConfirmDelete(s)}
                  onPrint={(s) => setPrintModalShipment(s)}
                  onTrackPublic={(s) => onTrackShipment(s.tracking)}
                />
              </div>

              <div className="lg:col-span-5">
                {selected ? (
                  <DetailPanel
                    shipment={selected}
                    currentLocation={getResolvedLocation(selected)}
                    updateCount={
                      trackingUpdates.filter((u) => u.shipmentId === selected.id).length
                    }
                    onEdit={() => setEditing(selected)}
                    onPrint={() => setPrintModalShipment(selected)}
                    onTracking={() => setTrackingModalShipment(selected)}
                    onTrackPublic={() => onTrackShipment(selected.tracking)}
                    onPrepareEmail={() => prepareDraft(selected)}
                    onSetLocation={(loc) => handleSetCurrentLocation(selected, loc)}
                  />
                ) : (
                  <div className="rounded-2xl bg-white border border-black/10 p-12 text-center space-y-3">
                    <ClipboardList className="w-8 h-8 text-[#EF3B24] mx-auto" />
                    <h3 className="text-base font-bold text-[#191919]">Select a shipment</h3>
                    <p className="text-xs text-[#616161]">
                      Choose a shipment row to inspect contacts, checkpoints, and billing.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* CUSTOMER EMAIL & DRAFTS TAB */}
        {tab === 'emails' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#EF3B24]">
                  Customer Correspondence
                </p>
                <h1 className="text-3xl font-bold text-[#191919] mt-1">Customer email</h1>
                <p className="text-sm text-[#616161] mt-1">
                  Send branded Haultrex shipment updates via Resend or save drafts for review.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium bg-white ${
                    resendStatus.configured
                      ? 'border-emerald-200 text-emerald-700'
                      : 'border-amber-200 text-amber-700'
                  }`}
                  title={`Sender: ${resendStatus.fromEmail}`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>
                    {resendStatus.configured
                      ? 'Email Delivery Ready'
                      : resendStatus.checked
                        ? 'Email Delivery Pending'
                        : 'Checking Email Service...'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEmailSendError('');
                    prepareDraft();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-sm font-semibold shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>New email</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleSaveDraft}
                className="lg:col-span-7 rounded-2xl bg-white border border-black/10 p-6 space-y-5"
              >
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-lg font-bold text-[#191919]">
                    {editingDraftId ? 'Edit message draft' : 'Compose customer update'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setPreviewEmailHtml((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/15 text-xs font-semibold text-[#191919] hover:border-[#191919] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{previewEmailHtml ? 'Edit Form' : 'Preview HTML Email'}</span>
                  </button>
                </div>

                {previewEmailHtml ? (
                  <iframe
                    title="Email HTML template preview"
                    sandbox=""
                    srcDoc={renderEmailHtml(getTemplateContext())}
                    className="w-full h-[420px] rounded-xl border border-black/15 bg-white"
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label
                        htmlFor="draft-shipment"
                        className="block text-xs font-semibold text-[#191919]"
                      >
                        Shipment
                      </label>
                      <select
                        id="draft-shipment"
                        value={draftTracking}
                        onChange={(e) => {
                          const t = e.target.value;
                          setDraftTracking(t);
                          const match = shipments.find((x) => x.tracking === t);
                          if (match) {
                            setDraftRecipient(match.recipientEmail);
                            setDraftSubject(`Shipment update · ${match.tracking}`);
                            setDraftBody(
                              `Hello ${match.recipient},\n\nHere is a quick update about your shipment ${match.tracking}.\n\nCurrent status: ${match.status}\nEstimated delivery: ${niceDate(match.estimated)}\n\nPlease contact your logistics coordinator if you have questions.\n\nHaultrex Logistics`
                            );
                          }
                        }}
                        className="w-full min-h-[42px] px-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                      >
                        <option value="">Choose shipment (optional)</option>
                        {shipments.map((s) => (
                          <option key={s.id} value={s.tracking}>
                            {s.tracking} · {s.recipient}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="draft-recipient"
                        className="block text-xs font-semibold text-[#191919]"
                      >
                        Recipient email
                      </label>
                      <input
                        id="draft-recipient"
                        type="email"
                        value={draftRecipient}
                        onChange={(e) => setDraftRecipient(e.target.value)}
                        required
                        className="w-full min-h-[42px] px-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label
                        htmlFor="draft-subject"
                        className="block text-xs font-semibold text-[#191919]"
                      >
                        Subject
                      </label>
                      <input
                        id="draft-subject"
                        value={draftSubject}
                        onChange={(e) => setDraftSubject(e.target.value)}
                        required
                        className="w-full min-h-[42px] px-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label
                        htmlFor="draft-body"
                        className="block text-xs font-semibold text-[#191919]"
                      >
                        Message
                      </label>
                      <textarea
                        id="draft-body"
                        rows={7}
                        value={draftBody}
                        onChange={(e) => setDraftBody(e.target.value)}
                        required
                        className="w-full p-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                      />
                    </div>
                  </div>
                )}

                {emailSendError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl bg-[#FBE7E3] border border-[#EF3B24]/30 px-4 py-3 text-xs text-[#C92F18]"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{emailSendError}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/8">
                  <span className="text-xs text-[#616161]">
                    {resendStatus.configured
                      ? `Sending as ${resendStatus.fromEmail} using the Haultrex template.`
                      : 'Customer email delivery is not enabled for this environment.'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyPlainEmail}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-black/15 hover:border-[#191919] text-xs font-semibold text-[#191919] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy text</span>
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-black/15 hover:border-[#191919] text-xs font-semibold text-[#191919] cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{editingDraftId ? 'Update draft' : 'Save draft'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={sendingEmail}
                      onClick={() => void handleSendEmail()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{sendingEmail ? 'Sending...' : 'Send Email'}</span>
                    </button>
                  </div>
                </div>
              </form>

              <div className="lg:col-span-5 rounded-2xl bg-white border border-black/10 overflow-hidden">
                <div className="px-6 py-4 border-b border-black/10 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-[#191919]">Saved drafts</h2>
                    <p className="text-xs text-[#616161]">
                      {drafts.length} unsent {drafts.length === 1 ? 'draft' : 'drafts'}
                    </p>
                  </div>
                  <FileText className="w-4 h-4 text-[#616161]" />
                </div>

                {drafts.length ? (
                  <div className="divide-y divide-black/8">
                    {drafts.map((d) => (
                      <div
                        key={d.id}
                        className="p-4 hover:bg-[#F9F9F9] flex items-start justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDraftId(d.id);
                            setDraftTracking(d.tracking);
                            setDraftRecipient(d.recipient);
                            setDraftSubject(d.subject);
                            setDraftBody(d.body);
                            setPreviewEmailHtml(false);
                          }}
                          className="text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <div className="text-sm font-semibold text-[#191919] truncate">
                            {d.subject || '(No subject)'}
                          </div>
                          <div className="text-xs text-[#616161] mt-1 truncate">
                            {d.recipient} · {d.tracking || 'No shipment'} · Unsent
                          </div>
                        </button>
                        <button
                          type="button"
                          aria-label="Delete draft"
                          onClick={() => {
                            void shipmentRepository.deleteDraftAsync(d.id).then((res) => {
                              onRefreshStore();
                              if (!res.ok) {
                                notify(res.error || 'Could not delete draft from Supabase.');
                                return;
                              }
                              if (editingDraftId === d.id) setEditingDraftId(null);
                            });
                          }}
                          className="p-1.5 rounded text-[#616161] hover:text-[#C92F18] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-10 text-center space-y-2">
                    <Mail className="w-7 h-7 text-[#EF3B24] mx-auto" />
                    <h3 className="text-sm font-bold text-[#191919]">No saved drafts</h3>
                    <p className="text-xs text-[#616161]">
                      Compose a shipment update and save it here for review.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {editing && (
        <ShipmentModal
          key={editing.id || 'new'}
          shipment={editing.id ? editing : undefined}
          latestLocation={editing.id ? latestLocationMap.get(editing.id) : undefined}
          onClose={() => setEditing(undefined)}
          onSave={handleSaveShipment}
        />
      )}

      {trackingModalShipment && (
        <TrackingUpdatesModal
          shipment={
            shipments.find((s) => s.id === trackingModalShipment.id) ?? trackingModalShipment
          }
          updates={trackingUpdates}
          onClose={() => setTrackingModalShipment(null)}
          onSave={handleSaveTrackingUpdate}
        />
      )}

      {printModalShipment && (
        <PrintInvoiceModal
          shipment={printModalShipment}
          updates={trackingUpdates}
          onClose={() => setPrintModalShipment(null)}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed right-5 bottom-5 z-50 rounded-xl bg-[#191919] text-white px-4 py-3 text-xs font-medium shadow-xl border border-white/10"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function ShipmentTable({
  shipments,
  latestLocationMap,
  selectedId,
  onSelect,
  onEdit,
  onDelete,
  onPrint,
  onTrackPublic,
}: {
  shipments: Shipment[];
  latestLocationMap?: Map<string, string>;
  selectedId?: string | null;
  onSelect: (s: Shipment) => void;
  onEdit?: (s: Shipment) => void;
  onDelete?: (s: Shipment) => void;
  onPrint?: (s: Shipment) => void;
  onTrackPublic?: (s: Shipment) => void;
}) {
  if (!shipments.length) {
    return (
      <div className="p-12 text-center space-y-2">
        <Ship className="w-8 h-8 text-[#EF3B24] mx-auto" />
        <h3 className="text-base font-bold text-[#191919]">No shipments match</h3>
        <p className="text-xs text-[#616161]">
          Adjust your search or status filter, or create a new shipment.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#F9F9F9] border-b border-black/10 text-[11px] uppercase tracking-wider text-[#616161]">
            <th className="py-3 px-4 font-semibold">Tracking</th>
            <th className="py-3 px-4 font-semibold">Route</th>
            <th className="py-3 px-4 font-semibold">Mode</th>
            <th className="py-3 px-4 font-semibold">Status &amp; Location</th>
            <th className="py-3 px-4 font-semibold text-right">Balance</th>
            <th className="py-3 px-4 font-semibold text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-black/8 text-xs">
          {shipments.map((s) => {
            const bal = Math.max(0, Number(s.total) - Number(s.paid));
            const isSelected = selectedId === s.id;
            const resolvedLoc = (s.currentLocation || latestLocationMap?.get(s.id) || '').trim();
            return (
              <tr
                key={s.id}
                onClick={() => onSelect(s)}
                className={`cursor-pointer transition-colors ${
                  isSelected ? 'bg-[#FBE7E3]/35' : 'hover:bg-[#F9F9F9]'
                }`}
              >
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <div className="font-[family-name:var(--font-mono)] font-bold text-[#191919]">
                    {s.tracking}
                  </div>
                  <div className="text-[11px] text-[#616161] truncate max-w-[160px]">
                    {s.sender}
                  </div>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <div className="font-medium text-[#191919]">
                    {formatOriginLine(s)} → {formatDestinationLine(s)}
                  </div>
                  <div className="text-[11px] text-[#616161] truncate max-w-[190px]">
                    {s.recipient}
                  </div>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap text-[#616161]">{s.mode}</td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <StatusText status={s.status} />
                  {resolvedLoc && (
                    <div className="text-[11px] text-[#616161] truncate max-w-[160px] mt-0.5">
                      {resolvedLoc}
                    </div>
                  )}
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap text-right font-medium tabular-nums text-[#191919]">
                  {asMoney(bal)}
                </td>
                <td
                  className="py-3.5 px-4 whitespace-nowrap text-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center gap-1">
                    {onTrackPublic && (
                      <button
                        type="button"
                        onClick={() => onTrackPublic(s)}
                        title={`Track ${s.tracking}`}
                        aria-label={`View ${s.tracking} in live tracker`}
                        className="p-1.5 rounded hover:bg-black/5 text-[#616161] hover:text-[#EF3B24] cursor-pointer"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    )}
                    {onEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(s)}
                        title="Edit shipment"
                        aria-label={`Edit ${s.tracking}`}
                        className="p-1.5 rounded hover:bg-black/5 text-[#616161] hover:text-[#191919] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    )}
                    {onPrint && (
                      <button
                        type="button"
                        onClick={() => onPrint(s)}
                        title="Print invoice"
                        aria-label={`Print ${s.tracking}`}
                        className="p-1.5 rounded hover:bg-black/5 text-[#616161] hover:text-[#191919] cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(s)}
                        title="Delete shipment"
                        aria-label={`Delete ${s.tracking}`}
                        className="p-1.5 rounded hover:bg-black/5 text-[#616161] hover:text-[#C92F18] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
