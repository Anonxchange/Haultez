import { useState, type FormEvent } from 'react';
import { Check, Clock, MapPin, X } from 'lucide-react';
import {
  SHIPMENT_STATUSES,
  type Shipment,
  type ShipmentStatus,
  type TrackingUpdate,
} from '../../data/shipmentRepository';

function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date not recorded';
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function StatusText({ status }: { status: ShipmentStatus }) {
  const tone =
    status === 'Delivered'
      ? 'text-emerald-700'
      : status === 'Delayed' || status === 'Held by Customs'
        ? 'text-amber-700'
        : status === 'Exception' || status === 'Failed delivery'
          ? 'text-[#C92F18]'
          : status === 'In transit' || status === 'Picked up' || status === 'Out for delivery'
            ? 'text-[#EF3B24]'
            : 'text-[#616161]';

  return <span className={`font-semibold text-xs whitespace-nowrap ${tone}`}>{status}</span>;
}

export function TrackingUpdatesModal({
  shipment,
  updates,
  onClose,
  onSave,
}: {
  shipment: Shipment;
  updates: TrackingUpdate[];
  onClose: () => void;
  onSave: (
    update: Pick<TrackingUpdate, 'status' | 'location' | 'description'>
  ) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [status, setStatus] = useState<ShipmentStatus>(shipment.status);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const history = [...updates]
    .filter((u) => u.shipmentId === shipment.id)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanLocation = location.trim();
    if (!cleanLocation) {
      setError('Enter the location for this tracking update.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const result = await onSave({
        status,
        location: cleanLocation,
        description: description.trim(),
      });
      if (!result.ok) {
        setError(result.error || 'Could not save tracking update to Supabase.');
        return;
      }
      setLocation('');
      setDescription('');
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
      <section
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#F9F9F9] border border-black/15 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tracking-updates-title"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white border-b border-black/10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#EF3B24]">
              Shipment History
            </p>
            <h2 id="tracking-updates-title" className="text-lg font-bold text-[#191919]">
              Tracking updates · {shipment.tracking}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tracking updates"
            className="w-9 h-9 rounded-lg border border-black/10 flex items-center justify-center text-[#191919] hover:border-[#191919] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-xl bg-white border border-black/10 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#616161]">Tracking reference</div>
              <div className="font-[family-name:var(--font-mono)] text-base font-bold text-[#191919]">
                {shipment.tracking}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#616161]">Current location</div>
              <div className="text-xs font-semibold text-[#191919] flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#EF3B24] shrink-0" />
                <span>{shipment.currentLocation || history[0]?.location || 'Not set'}</span>
              </div>
            </div>
            <div className="sm:text-right">
              <div className="text-xs text-[#616161]">Current live status</div>
              <StatusText status={shipment.status} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            <form
              onSubmit={handleSubmit}
              className="md:col-span-5 rounded-xl bg-white border border-black/10 p-5 space-y-4"
            >
              <div>
                <h3 className="text-sm font-bold text-[#191919]">Add location update</h3>
                <p className="text-xs text-[#616161] mt-1 leading-relaxed">
                  The status you save becomes the shipment&apos;s live status and syncs
                  immediately to the Track Shipment page.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg bg-[#FBE7E3] border border-[#EF3B24]/30 px-3 py-2 text-xs text-[#C92F18]"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="tracking-update-status"
                  className="block text-xs font-semibold text-[#191919] mb-1.5"
                >
                  Status
                </label>
                <select
                  id="tracking-update-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ShipmentStatus)}
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                >
                  {SHIPMENT_STATUSES.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="tracking-update-location"
                  className="block text-xs font-semibold text-[#191919] mb-1.5"
                >
                  Location *
                </label>
                <input
                  id="tracking-update-location"
                  type="text"
                  placeholder="e.g. Seattle Port Terminal 5"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                />
              </div>

              <div>
                <label
                  htmlFor="tracking-update-description"
                  className="block text-xs font-semibold text-[#191919] mb-1.5"
                >
                  Customer-visible update
                </label>
                <textarea
                  id="tracking-update-description"
                  rows={3}
                  placeholder="Share a brief checkpoint progress note"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-black/15 text-xs font-semibold text-[#191919] hover:border-[#191919] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Save update'}</span>
                </button>
              </div>
            </form>

            <section
              aria-labelledby="tracking-history-title"
              className="md:col-span-7 rounded-xl bg-white border border-black/10 p-5 space-y-4"
            >
              <h3 id="tracking-history-title" className="text-sm font-bold text-[#191919]">
                Recorded checkpoints ({history.length})
              </h3>

              {history.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <MapPin className="w-6 h-6 text-[#EF3B24] mx-auto" />
                  <p className="text-xs text-[#616161]">
                    No location updates have been recorded for this shipment yet.
                  </p>
                </div>
              ) : (
                <ol className="space-y-4">
                  {history.map((u, idx) => (
                    <li
                      key={u.id}
                      className="relative pl-5 pb-4 border-l border-black/12 last:pb-0"
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full ${
                          idx === 0 ? 'bg-[#EF3B24]' : 'bg-black/25'
                        }`}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <StatusText status={u.status} />
                        <time
                          dateTime={u.timestamp}
                          className="inline-flex items-center gap-1 text-[11px] text-[#616161] tabular-nums"
                        >
                          <Clock className="w-3 h-3" />
                          {formatTimestamp(u.timestamp)}
                        </time>
                      </div>
                      <div className="text-xs font-semibold text-[#191919] mt-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#EF3B24] shrink-0" />
                        <span>{u.location}</span>
                      </div>
                      {u.description && (
                        <p className="text-xs text-[#616161] mt-1 leading-relaxed">
                          {u.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}
