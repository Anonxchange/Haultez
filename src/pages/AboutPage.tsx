import { useState } from 'react';
import {
  ArrowUpRight,
  ClipboardCheck,
  Globe2,
  MapPin,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import { CtaBanner } from '../components/CtaBanner';
import { ResilientImage } from '../components/ResilientImage';
import {
  COMMITMENTS,
  GLOBAL_OFFICES,
  HISTORY_MILESTONES,
  IMAGES,
} from '../data/haultrexData';
import type { CommitmentItem, PageRoute } from '../types';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

const COMMITMENT_ICONS: Record<CommitmentItem['iconKey'], typeof ShieldCheck> = {
  security: ShieldCheck,
  team: Users,
  support: MessageSquare,
  fleet: Truck,
  improve: RefreshCw,
  plan: ClipboardCheck,
};

export function AboutPage({ onNavigate }: AboutPageProps) {
  const [selectedYear, setSelectedYear] = useState(HISTORY_MILESTONES[0].year);
  const activeMilestone =
    HISTORY_MILESTONES.find((m) => m.year === selectedYear) || HISTORY_MILESTONES[0];

  return (
    <div>
      {/* Hero */}
      <section className="bg-[#191919] text-[#F9F9F9] py-20 lg:py-24">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-6">
          <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
            About Haultrex
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight leading-[1.1] max-w-3xl text-white">
            Experience That Moves
          </h1>
          <p className="text-lg sm:text-xl text-[#B0B0B0] leading-relaxed max-w-2xl">
            What began as a single regional trucking route is now a transport and logistics
            network operating across 70 countries.
          </p>
        </div>
      </section>

      {/* Who We Are */}
      <section className="py-20 lg:py-24 bg-[#F9F9F9]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
                  Who We Are
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#191919] leading-[1.15]">
                  A logistics partner, not just a carrier
                </h2>
                <p className="text-base sm:text-lg text-[#616161] leading-relaxed">
                  Haultrex was founded in 2010 to solve a problem our team had lived with
                  for years: shipments that disappeared into the system, quotes that changed
                  without explanation, and support lines that went nowhere.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-6 py-6 border-y border-black/10">
                <div>
                  <div className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#191919] tabular-nums">
                    16+
                  </div>
                  <div className="text-sm text-[#616161] mt-1">Years of Expertise</div>
                </div>
                <div>
                  <div className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#191919] tabular-nums">
                    70+
                  </div>
                  <div className="text-sm text-[#616161] mt-1">Countries Served</div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-base font-bold text-[#191919]">
                    Move what matters
                  </div>
                  <div className="text-sm text-[#616161]">
                    Explore flexible logistics solutions built to keep your business moving.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Our Services</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[340px] rounded-2xl overflow-hidden border border-black/10">
                <ResilientImage
                  src={IMAGES.warehouseHub}
                  alt="Haultrex Seattle logistics fulfillment center"
                  className="w-full h-full object-cover"
                  fallbackTitle="Haultrex Warehouse Operations"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our History Interactive Timeline */}
      <section className="py-20 lg:py-24 bg-white border-y border-black/8">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
              Our History
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#191919]">
              How we got here
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 flex lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0">
              {HISTORY_MILESTONES.map((milestone) => {
                const isSelected = milestone.year === selectedYear;
                return (
                  <button
                    key={milestone.year}
                    type="button"
                    onClick={() => setSelectedYear(milestone.year)}
                    className={`px-5 py-4 rounded-xl text-left transition-colors flex items-center justify-between gap-4 shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-[#191919] text-white'
                        : 'bg-[#F9F9F9] text-[#191919] border border-black/8 hover:border-black/25'
                    }`}
                  >
                    <span className="font-[family-name:var(--font-mono)] text-base font-medium tabular-nums">
                      {milestone.year}
                    </span>
                    <span
                      className={`text-sm font-medium truncate hidden sm:inline ${
                        isSelected ? 'text-[#B0B0B0]' : 'text-[#616161]'
                      }`}
                    >
                      {milestone.title}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 rounded-2xl bg-[#F9F9F9] border border-black/10 p-8 sm:p-12 space-y-4">
              <div className="font-[family-name:var(--font-mono)] text-sm font-medium text-[#EF3B24]">
                Milestone · {activeMilestone.year}
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-[#191919]">
                {activeMilestone.title}
              </h3>
              <p className="text-base sm:text-lg text-[#616161] leading-relaxed max-w-2xl">
                {activeMilestone.description}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Our Mission */}
      <section className="py-20 lg:py-24 bg-[#191919] text-[#F9F9F9]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
              Our Mission
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
              Make freight predictable
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-[#B0B0B0] text-base sm:text-lg leading-relaxed">
              Delays cost more than money. They disrupt production, empty shelves, and put
              customer trust at risk. We make freight more predictable, so businesses can
              plan with confidence.
            </p>
          </div>
        </div>
      </section>

      {/* Six Commitments */}
      <section className="py-20 lg:py-24 bg-[#F9F9F9]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
              What We Stand For
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#191919]">
              Six commitments we hold ourselves to
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {COMMITMENTS.map((item) => {
              const Icon = COMMITMENT_ICONS[item.iconKey];
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white border border-black/10 p-7 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <Icon className="w-5 h-5 text-[#EF3B24]" />
                    <span className="font-[family-name:var(--font-mono)] text-xs text-[#616161]">
                      {item.number}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-[#191919]">{item.title}</h3>
                  <p className="text-sm text-[#616161] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Global Reach Offices */}
      <section className="py-20 lg:py-24 bg-white border-t border-black/8">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
                Our Global Reach
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#191919]">
                Keeping global markets connected
              </h2>
              <p className="text-[#616161] text-base leading-relaxed">
                Our integrated logistics network brings transportation, warehousing, and
                distribution together to simplify operations across key global markets.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#191919] hover:text-[#EF3B24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe2 className="w-4 h-4 text-[#EF3B24]" />
              <span>Connect with a regional desk</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {GLOBAL_OFFICES.map((office) => (
              <div
                key={office.city}
                className="rounded-2xl bg-[#F9F9F9] border border-black/10 p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#EF3B24]">
                    {office.region}
                  </div>
                  <h3 className="text-lg font-bold text-[#191919]">{office.city}</h3>
                  <p className="text-sm text-[#616161] leading-relaxed flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#616161] shrink-0 mt-0.5" />
                    <span>{office.address}</span>
                  </p>
                </div>
                <div className="pt-4 border-t border-black/8 space-y-1 text-xs text-[#616161]">
                  <div className="font-medium text-[#191919] tabular-nums">
                    {office.phone}
                  </div>
                  <div>{office.hours}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner onNavigate={onNavigate} />
    </div>
  );
}
