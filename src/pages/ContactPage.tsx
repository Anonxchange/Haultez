import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MapPin,
  PhoneCall,
} from 'lucide-react';
import { CtaBanner } from '../components/CtaBanner';
import type { PageRoute } from '../types';

interface ContactPageProps {
  preselectedService?: string;
  prefilledTrackingRef?: string;
  onNavigate: (page: PageRoute) => void;
  onCreateTrackingRef: (details: {
    trackingNumber: string;
    service: string;
    company: string;
    contactName: string;
    email: string;
    phone: string;
    cargoNotes: string;
  }) => void;
  onTrackCreatedRef: (trackingNumber: string) => void;
}

const SERVICE_OPTIONS = [
  'Warehousing',
  'Supply chain',
  'Rail freight',
  'Land freight',
  'Air freight',
  'Ocean freight',
];

export function ContactPage({
  preselectedService,
  prefilledTrackingRef,
  onNavigate,
  onCreateTrackingRef,
  onTrackCreatedRef,
}: ContactPageProps) {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState(preselectedService || '');
  const [message, setMessage] = useState(
    prefilledTrackingRef
      ? `Assistance needed regarding shipment ${prefilledTrackingRef}: `
      : ''
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedService) setService(preselectedService);
  }, [preselectedService]);

  useEffect(() => {
    if (prefilledTrackingRef) {
      setMessage(`Assistance needed regarding shipment ${prefilledTrackingRef}: `);
    }
  }, [prefilledTrackingRef]);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Please enter your name.';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!phone.trim() || phone.replace(/\D/g, '').length < 7) {
      next.phone = 'Please enter a valid contact phone number.';
    }
    if (!service) next.service = 'Please select a freight service.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    const trackingNumber = `HTX-${randomDigits}`;
    onCreateTrackingRef({
      trackingNumber,
      service,
      company: company.trim() || name.trim(),
      contactName: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      cargoNotes: message.trim(),
    });
    setSubmittedRef(trackingNumber);
  };

  return (
    <div>
      {/* Hero */}
      <section className="bg-[#191919] text-[#F9F9F9] py-20 lg:py-24">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-6">
          <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
            Contact Haultrex
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight leading-[1.1] max-w-3xl text-white">
            Let&apos;s Move Freight
          </h1>
          <p className="text-lg sm:text-xl text-[#B0B0B0] leading-relaxed max-w-2xl">
            No ticket queues. Quote requests get a reply within one business day, urgent
            shipments within the hour.
          </p>
        </div>
      </section>

      {/* Form + Direct Channels */}
      <section className="py-20 lg:py-24 bg-[#F9F9F9]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Request Quote Form */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-black/10 p-7 sm:p-10 space-y-8">
            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
                Request a Quote
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#191919]">
                Tell us what you&apos;re moving
              </h2>
              <p className="text-sm sm:text-base text-[#616161] leading-relaxed">
                The more detail you give on cargo and dates, the closer the first quote
                lands to the final rate.
              </p>
            </div>

            {submittedRef ? (
              <div className="rounded-xl bg-[#F9F9F9] border border-black/10 p-8 space-y-5">
                <div className="flex items-center gap-3 text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-6 h-6 shrink-0" />
                  <span>Thank you! Your request has been received.</span>
                </div>
                <p className="text-sm text-[#616161] leading-relaxed">
                  Our dispatch desk has logged your {service.toLowerCase()} inquiry and
                  assigned reference{' '}
                  <span className="font-[family-name:var(--font-mono)] font-semibold text-[#191919]">
                    {submittedRef}
                  </span>
                  . Expect a response within one business day.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onTrackCreatedRef(submittedRef)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>View Reference in Tracker</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRef(null);
                      setName('');
                      setCompany('');
                      setEmail('');
                      setPhone('');
                      setMessage('');
                    }}
                    className="px-5 py-3 rounded-lg border border-black/15 hover:border-[#191919] text-sm font-semibold text-[#191919] transition-colors cursor-pointer"
                  >
                    Submit Another Request
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-sm font-medium text-[#191919] mb-1.5"
                    >
                      Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jordan Mercer"
                      className="w-full min-h-[46px] px-4 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                    />
                    {errors.name && (
                      <p className="text-xs text-[#C92F18] mt-1">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-company"
                      className="block text-sm font-medium text-[#191919] mb-1.5"
                    >
                      Company
                    </label>
                    <input
                      id="contact-company"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Northwind Supply Co."
                      className="w-full min-h-[46px] px-4 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-sm font-medium text-[#191919] mb-1.5"
                    >
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="jordan@company.com"
                      className="w-full min-h-[46px] px-4 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                    />
                    {errors.email && (
                      <p className="text-xs text-[#C92F18] mt-1">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-sm font-medium text-[#191919] mb-1.5"
                    >
                      Phone *
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (206) 555-0144"
                      className="w-full min-h-[46px] px-4 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                    />
                    {errors.phone && (
                      <p className="text-xs text-[#C92F18] mt-1">{errors.phone}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-service"
                    className="block text-sm font-medium text-[#191919] mb-1.5"
                  >
                    Service Needed *
                  </label>
                  <select
                    id="contact-service"
                    value={service}
                    onChange={(e) => setService(e.target.value)}
                    className="w-full min-h-[46px] px-4 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                  >
                    <option value="">Select freight service</option>
                    {SERVICE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {errors.service && (
                    <p className="text-xs text-[#C92F18] mt-1">{errors.service}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-medium text-[#191919] mb-1.5"
                  >
                    Cargo &amp; Lane Details
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Origin, destination, approximate pallet count or weight, and target pickup date."
                    className="w-full p-4 rounded-lg bg-[#F9F9F9] border border-black/15 text-sm text-[#191919] focus:outline-none focus:border-[#EF3B24]"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>Submit Quote Request</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>

          {/* Direct Dispatch & Seattle HQ */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl bg-[#191919] text-[#F9F9F9] p-7 sm:p-8 space-y-4">
              <div className="flex items-center gap-2.5 text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
                <PhoneCall className="w-4 h-4" />
                <span>Urgent Shipments</span>
              </div>
              <div className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold text-white tabular-nums">
                +1 (800) 555-0192
              </div>
              <p className="text-sm text-[#B0B0B0] leading-relaxed">
                Dispatch is staffed 24/7. Call this line for shipments already in transit
                or same-day bookings.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-black/10 p-7 space-y-5 divide-y divide-black/8">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#616161] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#EF3B24]" />
                  <span>Quotes and new business</span>
                </div>
                <div className="text-base font-bold text-[#191919]">
                  quotes@haultrex.com
                </div>
                <p className="text-xs text-[#616161]">
                  Rate requests, lane pricing and contract enquiries.
                </p>
              </div>

              <div className="pt-4 space-y-1">
                <div className="text-xs font-semibold text-[#616161]">
                  Existing shipments
                </div>
                <div className="text-base font-bold text-[#191919]">
                  support@haultrex.com
                </div>
                <p className="text-xs text-[#616161]">
                  Tracking, delivery changes and documentation.
                </p>
              </div>

              <div className="pt-4 space-y-1">
                <div className="text-xs font-semibold text-[#616161]">
                  General enquiries
                </div>
                <div className="text-base font-bold text-[#191919]">
                  info@haultrex.com
                </div>
                <p className="text-xs text-[#616161]">
                  Everything else, including press and partnerships.
                </p>
              </div>

              <div className="pt-4 space-y-1">
                <div className="text-xs font-semibold text-[#616161] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#EF3B24]" />
                  <span>Head office</span>
                </div>
                <div className="text-base font-bold text-[#191919]">
                  427 Harborview Ave, Seattle, WA 98101
                </div>
                <p className="text-xs text-[#616161]">
                  Pacific Northwest Port Terminal &amp; Operations Hub
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <CtaBanner
        buttonLabel="See What We Move"
        targetPage="services"
        onNavigate={onNavigate}
      />
    </div>
  );
}
