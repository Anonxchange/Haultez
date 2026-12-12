import { Printer, X } from 'lucide-react';
import {
  formatFullDestination,
  formatFullOrigin,
  type Shipment,
  type TrackingUpdate,
} from '../../data/shipmentRepository';
import {
  printInvoice,
  shipmentToInvoiceRecord,
  toInvoiceEvents,
} from '../../utils/invoice';

function asMoney(val: string | number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(val) || 0);
}

function niceDate(d: string): string {
  if (!d) return '—';
  const parsed = new Date(`${d.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return d;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function PrintInvoiceModal({
  shipment,
  updates,
  onClose,
}: {
  shipment: Shipment;
  updates: TrackingUpdate[];
  onClose: () => void;
}) {
  const fee = Number(shipment.customFee) || 0;
  const shippingCharge = Math.max(0, (Number(shipment.total) || 0) - fee);
  const balance = Math.max(0, (Number(shipment.total) || 0) - (Number(shipment.paid) || 0));

  const shipmentUpdates = updates
    .filter((u) => u.shipmentId === shipment.id)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const handlePrint = () => {
    printInvoice(shipmentToInvoiceRecord(shipment), toInvoiceEvents(shipmentUpdates));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#F9F9F9] border border-black/15 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="print-invoice-title"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white border-b border-black/10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#EF3B24]">
              Shipment Document
            </p>
            <h2 id="print-invoice-title" className="text-lg font-bold text-[#191919]">
              Print waybill &amp; invoice · {shipment.tracking}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close print preview"
            className="w-9 h-9 rounded-lg border border-black/10 flex items-center justify-center text-[#191919] hover:border-[#191919] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-xs text-[#616161]">
            Review the waybill, route, and payment breakdown before opening the 2-page printable
            invoice with Code 128 barcode.
          </p>

          <article className="rounded-xl bg-white border border-black/15 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b-2 border-[#EF3B24]">
              <div className="flex items-center gap-2.5">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect width="24" height="24" rx="5" fill="#191919" />
                  <path d="M6.5 7.5H11.5L14 12L11.5 16.5H6.5L9 12L6.5 7.5Z" fill="#EF3B24" />
                  <path d="M13 7.5H16.5L19 12L16.5 16.5H13L15.5 12L13 7.5Z" fill="#F9F9F9" />
                </svg>
                <div>
                  <div className="font-[family-name:var(--font-display)] text-lg font-bold text-[#191919]">
                    Haultrex Logistics
                  </div>
                  <div className="text-[11px] text-[#616161]">
                    427 Harborview Ave, Seattle, WA 98101
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-[#191919]">Shipment Waybill</div>
                <div className="text-xs text-[#616161]">Operations record · Preview copy</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-[#F9F9F9] px-4 py-3 border border-black/8">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#616161]">
                  Tracking reference
                </div>
                <div className="font-[family-name:var(--font-mono)] text-base font-bold text-[#191919]">
                  {shipment.tracking}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] uppercase tracking-wider text-[#616161]">
                  Status
                </div>
                <div className="text-sm font-bold text-[#EF3B24]">{shipment.status}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <section className="rounded-lg border border-black/10 p-4 space-y-1.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#616161]">
                  Sender / Origin
                </h3>
                <p className="text-sm font-semibold text-[#191919]">{shipment.sender}</p>
                <p className="text-xs text-[#616161]">
                  {shipment.senderEmail || '—'} · {shipment.senderPhone || '—'}
                </p>
                <p className="text-xs text-[#191919] leading-relaxed">
                  {formatFullOrigin(shipment)}
                </p>
              </section>

              <section className="rounded-lg border border-black/10 p-4 space-y-1.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#616161]">
                  Recipient / Destination
                </h3>
                <p className="text-sm font-semibold text-[#191919]">{shipment.recipient}</p>
                <p className="text-xs text-[#616161]">
                  {shipment.recipientEmail || '—'} · {shipment.recipientPhone || '—'}
                </p>
                <p className="text-xs text-[#191919] leading-relaxed">
                  {formatFullDestination(shipment)}
                </p>
              </section>

              <section className="rounded-lg border border-black/10 p-4 space-y-1.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#616161]">
                  Shipment Details
                </h3>
                <p className="text-xs text-[#191919]">
                  <strong>Cargo:</strong> {shipment.cargo || '—'}
                </p>
                <p className="text-xs text-[#191919]">
                  <strong>Mode / Carrier:</strong> {shipment.mode} / {shipment.carrier || 'Haultrex'}
                </p>
                <p className="text-xs text-[#191919]">
                  <strong>Packages:</strong> {shipment.packages} · <strong>Weight:</strong>{' '}
                  {shipment.weight || '—'}
                </p>
                <p className="text-xs text-[#191919]">
                  <strong>Dimensions:</strong> {shipment.dimensions || '—'}
                </p>
                <p className="text-xs text-[#191919] tabular-nums">
                  <strong>Pickup:</strong> {niceDate(shipment.pickup)} · <strong>ETA:</strong>{' '}
                  {niceDate(shipment.estimated)}
                </p>
              </section>

              <section className="rounded-lg border border-black/10 p-4 space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#616161]">
                  Charges &amp; Payment
                </h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-[#F9F9F9] p-2 rounded">
                    <span className="text-[#616161] block text-[10px]">Shipping charge</span>
                    <strong className="tabular-nums">{asMoney(shippingCharge)}</strong>
                  </div>
                  <div className="bg-[#F9F9F9] p-2 rounded">
                    <span className="text-[#616161] block text-[10px]">Custom fee</span>
                    <strong className="tabular-nums">{asMoney(fee)}</strong>
                  </div>
                  <div className="bg-[#F9F9F9] p-2 rounded">
                    <span className="text-[#616161] block text-[10px]">Total / Paid</span>
                    <strong className="tabular-nums">
                      {asMoney(shipment.total)} / {asMoney(shipment.paid)}
                    </strong>
                  </div>
                  <div className="bg-[#F9F9F9] p-2 rounded">
                    <span className="text-[#616161] block text-[10px]">Balance due</span>
                    <strong className="tabular-nums text-[#EF3B24]">{asMoney(balance)}</strong>
                  </div>
                </div>
                <p className="text-xs text-[#616161]">
                  Method: {shipment.paymentMethod || '—'} · Ref:{' '}
                  {shipment.paymentReference || '—'} · Status: {shipment.paymentStatus}
                </p>
              </section>
            </div>

            {shipment.notes && (
              <div className="rounded-lg border border-black/10 p-4">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#616161] mb-1">
                  Operations Notes
                </h3>
                <p className="text-xs text-[#191919] leading-relaxed">{shipment.notes}</p>
              </div>
            )}

            <div className="pt-2 border-t border-black/8 text-[11px] text-[#616161]">
              Record created {niceDate(shipment.created)} · Print generates a 2-page official
              Haultrex invoice with Code 128 barcode and checkpoint history.
            </div>
          </article>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-black/15 text-xs font-semibold text-[#191919] hover:border-[#191919] cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print 2-Page Invoice</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
