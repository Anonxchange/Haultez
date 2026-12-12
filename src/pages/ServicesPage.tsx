import { useState } from 'react';
import { ArrowUpRight, ChevronDown, Star } from 'lucide-react';
import { CtaBanner } from '../components/CtaBanner';
import { ResilientImage } from '../components/ResilientImage';
import { FAQS, PROCESS_STEPS, SERVICES, TESTIMONIALS } from '../data/haultrexData';
import type { PageRoute, ServiceItem } from '../types';

interface ServicesPageProps {
  onNavigate: (page: PageRoute) => void;
  onOpenServiceDetail: (service: ServiceItem) => void;
}

export function ServicesPage({
  onNavigate,
  onOpenServiceDetail,
}: ServicesPageProps) {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  return (
    <div>
      {/* Hero */}
      <section className="bg-[#191919] text-[#F9F9F9] py-20 lg:py-24">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-6">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
            <span>Haultrex Service</span>
            <span aria-hidden="true" className="text-[#616161]">·</span>
            <span className="text-[#B0B0B0] normal-case tracking-normal">
              Trusted by 70+ Countries
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight leading-[1.1] max-w-3xl text-white">
            Freight Moving Smarter
          </h1>
          <p className="text-lg sm:text-xl text-[#B0B0B0] leading-relaxed max-w-2xl">
            Ocean, air, land and rail transport backed by warehousing and end-to-end supply
            chain management.
          </p>
        </div>
      </section>

      {/* All 6 Services */}
      <section className="py-20 lg:py-24 bg-[#F9F9F9]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="space-y-4 max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
              What We Offer
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#191919]">
              One provider across every mode
            </h2>
            <p className="text-[#616161] text-base sm:text-lg leading-relaxed">
              Most shipments do not travel one way. A container leaves a port, moves by
              rail inland, sits in a warehouse and finishes by truck. Splitting that across
              four vendors is where visibility breaks down.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((service) => (
              <button
                key={service.id}
                type="button"
                onClick={() => onOpenServiceDetail(service)}
                className="group text-left rounded-2xl bg-white border border-black/10 hover:border-[#EF3B24]/60 transition-colors overflow-hidden flex flex-col cursor-pointer"
              >
                <div className="h-52 w-full overflow-hidden bg-[#E5E5E5]">
                  <ResilientImage
                    src={service.image}
                    alt={service.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    fallbackTitle={service.title}
                  />
                </div>
                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-[#616161]">
                      <span className="font-[family-name:var(--font-mono)] font-medium text-[#EF3B24]">
                        {service.number}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium group-hover:text-[#191919]">
                        View specifications <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-[#191919]">{service.title}</h3>
                    <p className="text-sm text-[#616161] leading-relaxed">
                      {service.shortDesc}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-black/8 text-xs text-[#616161]">
                    {service.capabilities.join(' · ')}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="py-20 lg:py-24 bg-white border-y border-black/8">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
              Our Process
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#191919]">
              A straightforward path from quote to delivery
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PROCESS_STEPS.map((step) => (
              <div
                key={step.number}
                className="rounded-2xl bg-[#F9F9F9] border border-black/10 p-6 space-y-3"
              >
                <div className="font-[family-name:var(--font-mono)] text-xs font-medium text-[#EF3B24]">
                  {step.number} · {step.shortTitle}
                </div>
                <h3 className="text-lg font-bold text-[#191919]">{step.title}</h3>
                <p className="text-sm text-[#616161] leading-relaxed">{step.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Client Stories */}
      <section className="py-20 lg:py-24 bg-[#191919] text-[#F9F9F9]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
              Client Stories
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Trusted to deliver
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {TESTIMONIALS.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-[#202020] border border-[#2B2B2B] p-7 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-1 text-[#EF3B24]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm sm:text-base text-[#E5E5E5] leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>
                <div className="pt-4 border-t border-[#2E2E2E]">
                  <div className="text-sm font-semibold text-white">{item.author}</div>
                  <div className="text-xs text-[#9A9A9A] mt-0.5">
                    {item.role} · {item.company}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="py-20 lg:py-24 bg-[#F9F9F9]">
        <div className="max-w-[960px] mx-auto px-5 sm:px-8 space-y-10">
          <div className="space-y-3 text-center">
            <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
              Read Our FAQ
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#191919]">
              Got a question about our services?
            </h2>
          </div>

          <div className="divide-y divide-black/10 border-y border-black/10">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF3B24] rounded"
                  >
                    <span className="text-base sm:text-lg font-semibold text-[#191919]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#616161] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#EF3B24]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-sm sm:text-base text-[#616161] leading-relaxed pr-8">
                      {faq.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <CtaBanner onNavigate={onNavigate} />
    </div>
  );
}
