import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  Printer,
  Search,
  Settings2,
  Truck,
} from 'lucide-react';
import { TRACKING_STEPS } from '../data/haultrexData';
import {
  formatDestinationLine,
  formatOriginLine,
  getTrackingStage,
  normalizeTrackingCode,
  type Shipment,
  type TrackingUpdate,
} from '../data/shipmentRepository';
import {
  printInvoice,
  shipmentToInvoiceRecord,
  toInvoiceEvents,
} from '../utils/invoice';

interface TrackingPageProps {
  shipments: Shipment[];
  trackingUpdates: TrackingUpdate[];
  initialTrackingCode?: string;
  onRequestShipmentHelp: (trackingNumber: string) => void;
  onOpenAdmin: () => void;
}

function formatDateLabel(raw: string): string {
  if (!raw) return 'Pending schedule';
  const parsed = new Date(`${raw.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatCheckpointTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

export function TrackingPage({
  shipments,
  trackingUpdates,
  initialTrackingCode,
  onRequestShipmentHelp,
  onOpenAdmin,
}: TrackingPageProps) {
  const [input, setInput] = useState(initialTrackingCode || '');
  const [activeCode, setActiveCode] = useState<string | null>(
    initialTrackingCode ? normalizeTrackingCode(initialTrackingCode) : null
  );
  const [notFound, setNotFound] = useState(false);

  const shipmentByCode = useMemo(() => {
    const map = new Map<string, Shipment>();
    for (const s of shipments) {
      map.set(normalizeTrackingCode(s.tracking), s);
    }
    return map;
  }, [shipments]);

  useEffect(() => {
    if (initialTrackingCode) {
      const normalized = normalizeTrackingCode(initialTrackingCode);
      setInput(normalized);
      if (shipmentByCode.has(normalized)) {
        setActiveCode(normalized);
        setNotFound(false);
      } else {
        setActiveCode(null);
        setNotFound(true);
      }
    }
  }, [initialTrackingCode, shipmentByCode]);

  const handleLookup = (rawCode: string) => {
    const normalized = normalizeTrackingCode(rawCode);
    setInput(normalized);
    if (!normalized) {
      setActiveCode(null);
      setNotFound(false);
      return;
    }
    if (shipmentByCode.has(normalized)) {
      setActiveCode(normalized);
      setNotFound(false);
    } else {
      setActiveCode(null);
      setNotFound(true);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleLookup(input);
  };

  const activeShipment = activeCode ? shipmentByCode.get(activeCode) ?? null : null;

  const activeCheckpoints = useMemo(() => {
    if (!activeShipment) return [];
    return trackingUpdates
      .filter((u) => u.shipmentId === activeShipment.id)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [activeShipment, trackingUpdates]);

  const stage = activeShipment ? getTrackingStage(activeShipment.status) : null;
  const latestEvent = activeCheckpoints[0] ?? null;

  const originText = activeShipment ? formatOriginLine(activeShipment) : '';
  const destinationText = activeShipment ? formatDestinationLine(activeShipment) : '';
  const headline = activeShipment
    ? activeShipment.status === 'Delivered'
      ? `Delivered in ${activeShipment.destinationCity || 'destination'}`
      : latestEvent
        ? `${activeShipment.status} · ${latestEvent.location}`
        : `${activeShipment.status} · En route to ${activeShipment.destinationCity || 'destination'}`
    : '';
  const summaryNote =
    latestEvent?.description ||
    activeShipment?.notes ||
    'Shipment registered with Haultrex dispatch. Live checkpoints appear below as cargo moves.';

  return (
    <div>
      {/* Hero + Search */}
      <section className="bg-[#191919] text-[#F9F9F9] py-20 lg:py-24">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-4 max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
                Track Shipment
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight leading-[1.1] text-white">
                Track Your Freight
              </h1>
              <p className="text-lg text-[#B0B0B0] leading-relaxed">
                Enter your tracking number for live checkpoints, status updates, and
                printable waybills synchronized with Operations Admin.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-2 self-start lg:self-auto px-4 py-2.5 rounded-lg border border-white/20 hover:border-[#EF3B24] text-xs font-semibold text-[#F9F9F9] transition-colors cursor-pointer"
            >
              <Settings2 className="w-4 h-4 text-[#EF3B24]" />
              <span>Open Operations Admin</span>
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="max-w-2xl space-y-4"
            aria-label="Track shipment by number"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <label htmlFor="tracking-input" className="sr-only">
                Tracking number
              </label>
              <div className="relative flex-1">
                <Package className="w-5 h-5 text-[#9A9A9A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="tracking-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Enter tracking number"
                  className="w-full min-h-[52px] pl-12 pr-4 rounded-lg bg-[#242424] border border-[#3A3A3A] text-base font-[family-name:var(--font-mono)] text-white placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#EF3B24]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 min-h-[52px] px-7 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Track</span>
              </button>
            </div>

          </form>
        </div>
      </section>

      {/* Result / Empty / Error Area */}
      <section className="py-16 lg:py-20 bg-[#F9F9F9] min-h-[420px]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8">
          {!activeShipment && !notFound && (
            <div className="rounded-2xl bg-white border border-black/10 p-10 sm:p-14 text-center max-w-2xl mx-auto space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#FBE7E3] text-[#EF3B24] flex items-center justify-center mx-auto">
                <Truck className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-[#191919]">
                Where is my shipment?
              </h2>
              <p className="text-sm sm:text-base text-[#616161] leading-relaxed">
                Your tracking number is in your booking confirmation email or created
                inside the Operations Admin desk. Enter it above to inspect checkpoints
                and print the invoice.
              </p>
            </div>
          )}

          {notFound && (
            <div className="rounded-2xl bg-white border border-[#EF3B24]/30 p-10 sm:p-14 text-center max-w-2xl mx-auto space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#FBE7E3] text-[#C92F18] flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-[#191919]">
                We couldn&apos;t find that tracking number
              </h2>
              <p className="text-sm sm:text-base text-[#616161] leading-relaxed">
                Check the number and try again. Tracking numbers look like{' '}
                <span className="font-[family-name:var(--font-mono)] font-medium text-[#191919]">
                  HTX-123456
                </span>
                . If you need to register this shipment, create it in Operations Admin or
                message dispatch.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onRequestShipmentHelp(input)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#191919] hover:bg-[#2B2B2B] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>Contact Dispatch</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-black/15 hover:border-[#191919] text-sm font-semibold text-[#191919] transition-colors cursor-pointer"
                >
                  <span>Open Admin Desk</span>
                </button>
              </div>
            </div>
          )}

          {activeShipment && stage && (
            <div className="space-y-8">
              {/* Top Summary Card */}
              <div className="rounded-2xl bg-white border border-black/10 p-6 sm:p-10 space-y-8">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-8 border-b border-black/10">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-[family-name:var(--font-mono)] text-sm font-medium text-[#616161]">
                        {activeShipment.tracking}
                      </span>
                      <span aria-hidden="true" className="text-[#9A9A9A]">
                        ·
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                          stage.tone === 'success'
                            ? 'text-emerald-700'
                            : stage.tone === 'warning'
                              ? 'text-amber-700'
                              : stage.tone === 'danger'
                                ? 'text-[#C92F18]'
                                : 'text-[#EF3B24]'
                        }`}
                      >
                        {stage.tone === 'success' ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : stage.tone === 'warning' || stage.tone === 'danger' ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : (
                          <Truck className="w-4 h-4" />
                        )}
                        <span>{activeShipment.status}</span>
                      </span>
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-bold text-[#191919]">
                      {headline}
                    </h2>
                    <p className="text-sm sm:text-base text-[#616161] max-w-2xl leading-relaxed">
                      {summaryNote}
                    </p>
                  </div>

                  <div className="flex flex-col items-start lg:items-end gap-4 shrink-0">
                    <div className="grid grid-cols-2 gap-6 lg:text-right">
                      <div>
                        <div className="text-xs text-[#616161]">Estimated delivery</div>
                        <div className="text-base sm:text-lg font-bold text-[#191919] mt-0.5 tabular-nums">
                          {formatDateLabel(activeShipment.estimated)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[#616161]">Last update</div>
                        <div className="text-base sm:text-lg font-medium text-[#191919] mt-0.5 tabular-nums">
                          {latestEvent
                            ? formatCheckpointTime(latestEvent.timestamp)
                            : formatDateLabel(activeShipment.created)}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        printInvoice(
                          shipmentToInvoiceRecord(activeShipment),
                          toInvoiceEvents(activeCheckpoints)
                        )
                      }
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#191919] hover:bg-[#EF3B24] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Print Waybill / Invoice</span>
                    </button>
                  </div>
                </div>

                {/* Progress Corridor Bar */}
                <div className="space-y-6">
                  <div className="flex items-center justify-between text-xs sm:text-sm font-medium text-[#191919]">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#616161]" />
                      <span>From: {originText}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span>To: {destinationText}</span>
                      <MapPin className="w-4 h-4 text-[#EF3B24]" />
                    </span>
                  </div>

                  <div className="relative h-2 rounded-full bg-black/8 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        stage.tone === 'success'
                          ? 'bg-emerald-600'
                          : stage.tone === 'warning'
                            ? 'bg-amber-600'
                            : stage.tone === 'danger'
                              ? 'bg-[#C92F18]'
                              : 'bg-[#EF3B24]'
                      }`}
                      style={{ width: `${stage.pct}%` }}
                    />
                  </div>

                  {/* 5-Stage Stepper */}
                  <div
                    role="list"
                    aria-label="Shipment milestones"
                    className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-2"
                  >
                    {TRACKING_STEPS.map((label, index) => {
                      const isDone =
                        index < stage.step || activeShipment.status === 'Delivered';
                      const isCurrent =
                        index === stage.step && activeShipment.status !== 'Delivered';
                      return (
                        <div
                          key={label}
                          role="listitem"
                          className="flex items-center gap-2.5"
                        >
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                              isDone
                                ? 'bg-[#191919] text-white'
                                : isCurrent
                                  ? 'bg-[#EF3B24] text-white'
                                  : 'bg-black/8 text-[#616161]'
                            }`}
                          >
                            {isDone ? <Check className="w-3.5 h-3.5" /> : index + 1}
                          </div>
                          <span
                            className={`text-xs sm:text-sm ${
                              isDone || isCurrent
                                ? 'font-semibold text-[#191919]'
                                : 'text-[#616161]'
                            }`}
                          >
                            {label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom 2-Column: History + Details */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 rounded-2xl bg-white border border-black/10 p-6 sm:p-8 space-y-6">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-xl font-bold text-[#191919]">
                      Shipment history
                    </h3>
                    <span className="text-xs text-[#616161] tabular-nums">
                      {activeCheckpoints.length}{' '}
                      {activeCheckpoints.length === 1 ? 'checkpoint' : 'checkpoints'}
                    </span>
                  </div>

                  {activeCheckpoints.length === 0 ? (
                    <p className="text-sm text-[#616161]">
                      No location checkpoints recorded yet. Add an update in Operations Admin.
                    </p>
                  ) : (
                    <ol className="space-y-6">
                      {activeCheckpoints.map((ev, idx) => (
                        <li key={ev.id} className="flex items-start gap-4">
                          <div
                            className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${
                              idx === 0 ? 'bg-[#EF3B24]' : 'bg-black/25'
                            }`}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm sm:text-base font-semibold text-[#191919]">
                              {ev.status} · {ev.location}
                            </div>
                            <div className="text-xs sm:text-sm text-[#616161] mt-0.5 flex flex-wrap items-center gap-2">
                              {ev.description && <span>{ev.description}</span>}
                              {ev.description && <span aria-hidden="true">·</span>}
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="w-3.5 h-3.5" />
                                {formatCheckpointTime(ev.timestamp)}
                              </span>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                <div className="lg:col-span-5 rounded-2xl bg-white border border-black/10 p-6 sm:p-8 flex flex-col justify-between gap-8">
                  <div className="space-y-6">
                    <h3 className="text-xl font-bold text-[#191919]">
                      Shipment details
                    </h3>
                    <dl className="divide-y divide-black/8 border-y border-black/8">
                      <div className="py-3 flex items-center justify-between gap-4 text-sm">
                        <dt className="text-[#616161]">From</dt>
                        <dd className="font-medium text-[#191919] text-right">
                          {originText}
                        </dd>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4 text-sm">
                        <dt className="text-[#616161]">To</dt>
                        <dd className="font-medium text-[#191919] text-right">
                          {destinationText}
                        </dd>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4 text-sm">
                        <dt className="text-[#616161]">Service / Mode</dt>
                        <dd className="font-medium text-[#191919] text-right">
                          {activeShipment.mode} · {activeShipment.carrier || 'Haultrex'}
                        </dd>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4 text-sm">
                        <dt className="text-[#616161]">Cargo</dt>
                        <dd className="font-medium text-[#191919] text-right">
                          {activeShipment.cargo || 'Standard freight'}
                        </dd>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4 text-sm">
                        <dt className="text-[#616161]">Packages / Weight</dt>
                        <dd className="font-medium text-[#191919] text-right tabular-nums">
                          {activeShipment.packages} pkg · {activeShipment.weight || 'TBD'}
                        </dd>
                      </div>
                      {activeShipment.dimensions && (
                        <div className="py-3 flex items-center justify-between gap-4 text-sm">
                          <dt className="text-[#616161]">Dimensions</dt>
                          <dd className="font-medium text-[#191919] text-right tabular-nums">
                            {activeShipment.dimensions}
                          </dd>
                        </div>
                      )}
                      {activeShipment.paymentReference && (
                        <div className="py-3 flex items-center justify-between gap-4 text-sm">
                          <dt className="text-[#616161]">Reference</dt>
                          <dd className="font-medium text-[#191919] text-right font-[family-name:var(--font-mono)]">
                            {activeShipment.paymentReference}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => onRequestShipmentHelp(activeShipment.tracking)}
                      className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-lg border border-black/15 hover:border-[#191919] text-sm font-semibold text-[#191919] transition-colors cursor-pointer"
                    >
                      <span>Need help with this shipment?</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onOpenAdmin}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold text-[#616161] hover:text-[#EF3B24] transition-colors cursor-pointer"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      <span>Update this shipment in Operations Admin</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
