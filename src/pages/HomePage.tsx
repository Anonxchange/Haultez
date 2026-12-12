import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Headset,
  Leaf,
  MapPin,
  Pause,
  Play,
  Radar,
  Star,
} from 'lucide-react';
import { CtaBanner } from '../components/CtaBanner';
import { ResilientImage } from '../components/ResilientImage';
import {
  BLOG_ARTICLES,
  HERO_METRICS,
  IMAGES,
  NETWORK_HUBS,
  PRICING_PLANS,
  PROCESS_STEPS,
  SERVICES,
  TESTIMONIALS,
} from '../data/haultrexData';
import type { BlogArticle, PageRoute, ServiceItem } from '../types';

interface HomePageProps {
  onNavigate: (page: PageRoute, sectionId?: string) => void;
  onSelectServiceQuote: (serviceName: string) => void;
  onOpenArticle: (article: BlogArticle) => void;
  onOpenServiceDetail: (service: ServiceItem) => void;
}

export function HomePage({
  onNavigate,
  onSelectServiceQuote,
  onOpenArticle,
  onOpenServiceDetail,
}: HomePageProps) {
  const [activeHubIndex, setActiveHubIndex] = useState(0);
  const [hubAutoPlay, setHubAutoPlay] = useState(true);
  const [activeProcessIdx, setActiveProcessIdx] = useState(0);
  const [testimonialIdx, setTestimonialIdx] = useState(0);

  useEffect(() => {
    if (!hubAutoPlay) return;
    const timer = window.setInterval(() => {
      setActiveHubIndex((prev) => (prev + 1) % NETWORK_HUBS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [hubAutoPlay]);

  const activeHub = NETWORK_HUBS[activeHubIndex];
  const coreServices = SERVICES.slice(0, 4);
  const homeArticles = BLOG_ARTICLES.slice(0, 3);
  const activeTestimonial = TESTIMONIALS[testimonialIdx];

  return (
    <div id="top">
      {/* 1. HERO SECTION */}
      <section className="relative bg-[#191919] text-[#F9F9F9] overflow-hidden">
        <div className="relative min-h-[560px] lg:min-h-[640px] flex items-end">
          <div className="absolute inset-0">
            <ResilientImage
              src={IMAGES.heroCorridor}
              alt="International container port terminal at twilight with vermilion gantry cranes"
              className="w-full h-full object-cover"
              fallbackTitle="Global Freight Operations"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#191919] via-[#191919]/70 to-[#191919]/35"
            />
          </div>

          <div className="relative z-10 max-w-[1320px] w-full mx-auto px-5 sm:px-8 pt-24 pb-16 lg:pb-20">
            <div className="max-w-3xl space-y-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-medium text-[#F9F9F9]/80">
                <span>Operating in 70+ countries</span>
                <span aria-hidden="true">·</span>
                <span>16 years of business logistics &amp; shipment</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[4rem] font-bold tracking-tight leading-[1.06] text-white">
                Moving Freight
              </h1>

              <p className="text-lg sm:text-xl text-[#E5E5E5] leading-relaxed max-w-2xl">
                Fast and secure freight solutions connecting global markets with precision
                and reliability.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-sm sm:text-base font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Plan Your Shipment</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('tracking')}
                  className="inline-flex items-center gap-2 text-sm sm:text-base font-medium text-[#F9F9F9] hover:text-[#EF3B24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Track a Shipment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column KPI Strip */}
        <div className="border-t border-[#2B2B2B] bg-[#141414]">
          <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-8">
            {HERO_METRICS.map((metric) => (
              <div key={metric.label} className="space-y-1">
                <div className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold text-white tabular-nums">
                  {metric.value}
                </div>
                <div className="text-sm text-[#9A9A9A]">{metric.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. THE HAULTREX DIFFERENCE */}
      <section className="py-20 lg:py-24 bg-[#F9F9F9]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
              <div className="space-y-4">
                <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
                  The Haultrex Difference
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#191919] leading-[1.15]">
                  Innovative logistics solutions
                </h2>
                <p className="text-base sm:text-lg text-[#616161] leading-relaxed max-w-xl">
                  We combine human expertise with intelligent technology to make global
                  trade feel remarkably simple.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('about')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#191919] hover:bg-[#2B2B2B] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>More About Us</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="divide-y divide-black/10 border-t border-black/10">
                <div className="py-5 flex items-start gap-4">
                  <Radar className="w-5 h-5 text-[#EF3B24] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-semibold text-[#191919]">
                      Real-time telematics
                    </h3>
                    <p className="text-sm text-[#616161] mt-1 leading-relaxed">
                      24/7 visibility on every shipment, with instant routing updates when it
                      matters most.
                    </p>
                  </div>
                </div>
                <div className="py-5 flex items-start gap-4">
                  <Leaf className="w-5 h-5 text-[#EF3B24] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-semibold text-[#191919]">
                      Sustainable transport
                    </h3>
                    <p className="text-sm text-[#616161] mt-1 leading-relaxed">
                      Low-emission fleet options and carbon-neutral initiatives that move
                      progress forward.
                    </p>
                  </div>
                </div>
                <div className="pt-5 flex items-start gap-4">
                  <Headset className="w-5 h-5 text-[#EF3B24] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-semibold text-[#191919]">
                      Dedicated support
                    </h3>
                    <p className="text-sm text-[#616161] mt-1 leading-relaxed">
                      A real team of logistics experts, ready around the clock to help you
                      keep moving.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[360px] rounded-2xl overflow-hidden border border-black/8 bg-[#EFEFEF]">
                <ResilientImage
                  src={IMAGES.warehouseHub}
                  alt="High-bay Haultrex distribution warehouse with electric forklifts and neatly organized pallets"
                  className="w-full h-full object-cover"
                  fallbackTitle="Haultrex Distribution Network"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. WHAT HAULTREX DOES — ASYMMETRIC BENTO GRID */}
      <section className="py-20 lg:py-24 bg-white border-y border-black/8">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
                What Haultrex Does
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#191919] leading-[1.15]">
                Designed to move what matters
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-black/15 hover:border-[#191919] text-sm font-semibold text-[#191919] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
            >
              <span>More Services</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {coreServices.map((service, index) => {
              const isWide = index === 0 || index === 3;
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => onOpenServiceDetail(service)}
                  className={`group text-left rounded-2xl border border-black/10 bg-[#F9F9F9] hover:border-[#EF3B24]/50 transition-colors overflow-hidden flex flex-col cursor-pointer ${
                    isWide ? 'md:col-span-2' : 'md:col-span-1'
                  }`}
                >
                  <div className="h-56 sm:h-64 w-full overflow-hidden bg-[#E5E5E5]">
                    <ResilientImage
                      src={service.image}
                      alt={service.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      fallbackTitle={service.title}
                    />
                  </div>
                  <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-[family-name:var(--font-mono)] text-xs font-medium text-[#616161]">
                          {service.number} · {service.transitWindow}
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-[#616161] group-hover:text-[#EF3B24] transition-colors shrink-0" />
                      </div>
                      <h3 className="text-xl sm:text-2xl font-bold text-[#191919]">
                        {service.title}
                      </h3>
                      <p className="text-sm sm:text-base text-[#616161] leading-relaxed">
                        {service.shortDesc}
                      </p>
                    </div>
                    <div className="text-xs text-[#616161] pt-2 border-t border-black/8">
                      {service.capabilities.join(' · ')}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. GLOBAL NETWORK INTERACTIVE CORRIDOR */}
      <section className="py-20 lg:py-24 bg-[#191919] text-[#F9F9F9]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
                Global Network
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-[1.15]">
                Connected around the world
              </h2>
              <p className="text-[#B0B0B0] text-base sm:text-lg leading-relaxed">
                From local distribution to international freight, our logistics network
                connects businesses with key markets across the globe.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setHubAutoPlay((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#3A3A3A] hover:border-[#F9F9F9]/40 text-xs font-medium text-[#F9F9F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {hubAutoPlay ? (
                  <>
                    <Pause className="w-3.5 h-3.5 text-[#EF3B24]" />
                    <span>Pause Tour</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 text-[#EF3B24]" />
                    <span>Play Tour</span>
                  </>
                )}
              </button>
              <div className="text-right">
                <div className="font-[family-name:var(--font-display)] text-2xl font-bold text-white tabular-nums">
                  70+
                </div>
                <div className="text-xs text-[#9A9A9A]">Countries Covered</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Interactive Hub Map Panel */}
            <div className="lg:col-span-7 rounded-2xl bg-[#121212] border border-[#2B2B2B] p-6 sm:p-8 flex flex-col justify-between min-h-[340px]">
              <div className="relative w-full aspect-[16/9] rounded-xl bg-[#181818] border border-[#262626] overflow-hidden">
                {/* Subtle world meridian grid & continent silhouette arcs */}
                <svg
                  viewBox="0 0 100 60"
                  className="w-full h-full"
                  aria-label="Haultrex global hub corridor map"
                >
                  {/* Grid lines */}
                  {[15, 30, 45].map((y) => (
                    <line
                      key={`h-${y}`}
                      x1="0"
                      y1={y}
                      x2="100"
                      y2={y}
                      stroke="#252525"
                      strokeWidth="0.2"
                    />
                  ))}
                  {[20, 40, 60, 80].map((x) => (
                    <line
                      key={`v-${x}`}
                      x1={x}
                      y1="0"
                      x2={x}
                      y2="60"
                      stroke="#252525"
                      strokeWidth="0.2"
                    />
                  ))}

                  {/* Simplified landmass contours */}
                  <path
                    d="M10,14 L26,12 L29,22 L23,28 L14,25 Z M26,31 L36,33 L34,50 L27,48 Z M45,12 L58,11 L57,22 L46,23 Z M46,25 L59,25 L57,44 L48,43 Z M61,11 L86,14 L84,29 L65,28 Z M77,38 L89,39 L88,49 L78,48 Z"
                    fill="#222222"
                    stroke="#2E2E2E"
                    strokeWidth="0.3"
                  />

                  {/* Connecting trade lane curves to active hub */}
                  {NETWORK_HUBS.map((hub) => {
                    if (hub.id === activeHub.id) return null;
                    const x1 = (activeHub.coordinates.x / 100) * 100;
                    const y1 = (activeHub.coordinates.y / 100) * 60;
                    const x2 = (hub.coordinates.x / 100) * 100;
                    const y2 = (hub.coordinates.y / 100) * 60;
                    const mx = (x1 + x2) / 2;
                    const my = Math.min(y1, y2) - 6;
                    return (
                      <path
                        key={hub.id}
                        d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
                        fill="none"
                        stroke="#EF3B24"
                        strokeOpacity="0.35"
                        strokeWidth="0.35"
                        strokeDasharray="1 1"
                      />
                    );
                  })}
                </svg>

                {/* Interactive Hub Markers */}
                {NETWORK_HUBS.map((hub, idx) => {
                  const isActive = idx === activeHubIndex;
                  return (
                    <button
                      key={hub.id}
                      type="button"
                      onClick={() => {
                        setActiveHubIndex(idx);
                        setHubAutoPlay(false);
                      }}
                      style={{
                        left: `${hub.coordinates.x}%`,
                        top: `${hub.coordinates.y}%`,
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#EF3B24] text-white z-20 scale-105'
                          : 'bg-[#232323]/95 text-[#E5E5E5] border border-[#3A3A3A] hover:border-[#EF3B24] z-10'
                      }`}
                    >
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="whitespace-nowrap">{hub.country}</span>
                    </button>
                  );
                })}
              </div>

              <p className="text-sm text-[#9A9A9A] italic pt-5">
                &ldquo;Every shipment connects a business to an opportunity somewhere in
                the world.&rdquo;
              </p>
            </div>

            {/* Active Corridor Details + Selector List */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-6">
              <div className="rounded-2xl bg-[#202020] border border-[#2B2B2B] p-6 sm:p-8 space-y-5">
                <div className="flex items-center justify-between text-xs text-[#9A9A9A]">
                  <span>{activeHub.region}</span>
                  <span className="font-[family-name:var(--font-mono)] text-[#EF3B24]">
                    {activeHub.portCode}
                  </span>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white">{activeHub.country}</h3>
                  <p className="text-sm text-[#B0B0B0] mt-1">{activeHub.city}</p>
                </div>
                <div className="space-y-3 pt-4 border-t border-[#2E2E2E] text-sm">
                  <div>
                    <div className="text-xs text-[#9A9A9A]">Performance</div>
                    <div className="text-[#F9F9F9] mt-0.5">{activeHub.transitMetric}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#9A9A9A]">Active Corridors</div>
                    <div className="text-[#B0B0B0] mt-0.5">{activeHub.corridors}</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5">
                {NETWORK_HUBS.map((hub, idx) => (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => {
                      setActiveHubIndex(idx);
                      setHubAutoPlay(false);
                    }}
                    className={`px-3.5 py-2.5 rounded-lg text-left text-xs font-medium transition-colors cursor-pointer ${
                      idx === activeHubIndex
                        ? 'bg-[#EF3B24] text-white'
                        : 'bg-[#202020] text-[#B0B0B0] border border-[#2B2B2B] hover:text-white'
                    }`}
                  >
                    <div className="truncate">{hub.country}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. OUR PROCESS (01–04) */}
      <section className="py-20 lg:py-24 bg-[#F9F9F9]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
              Our Process
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#191919] leading-[1.15]">
              A straightforward path from quote to delivery
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {PROCESS_STEPS.map((step, idx) => {
              const selected = activeProcessIdx === idx;
              return (
                <button
                  key={step.number}
                  type="button"
                  onClick={() => setActiveProcessIdx(idx)}
                  className={`text-left rounded-2xl p-6 sm:p-7 border transition-colors flex flex-col justify-between gap-6 cursor-pointer ${
                    selected
                      ? 'bg-[#191919] text-white border-[#191919]'
                      : 'bg-white text-[#191919] border-black/10 hover:border-black/25'
                  }`}
                >
                  <div className="space-y-4">
                    <span
                      className={`font-[family-name:var(--font-mono)] text-sm font-medium ${
                        selected ? 'text-[#EF3B24]' : 'text-[#616161]'
                      }`}
                    >
                      {step.number}
                    </span>
                    <h3 className="text-xl font-bold">{step.title}</h3>
                    <p
                      className={`text-sm leading-relaxed ${
                        selected ? 'text-[#B0B0B0]' : 'text-[#616161]'
                      }`}
                    >
                      {step.summary}
                    </p>
                  </div>
                  <p
                    className={`text-xs pt-4 border-t leading-relaxed ${
                      selected
                        ? 'border-[#2E2E2E] text-[#E5E5E5]'
                        : 'border-black/8 text-[#616161]'
                    }`}
                  >
                    {step.detail}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. PRICING PLANS */}
      <section id="pricing" className="py-20 lg:py-24 bg-white border-y border-black/8">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
              Pricing
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#191919] leading-[1.15]">
              Plans built for your needs
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {PRICING_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-2xl p-8 flex flex-col justify-between gap-8 border ${
                  plan.recommended
                    ? 'bg-[#191919] text-[#F9F9F9] border-[#191919]'
                    : 'bg-[#F9F9F9] text-[#191919] border-black/10'
                }`}
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-xl font-bold">{plan.name}</h3>
                    {plan.recommended && (
                      <span className="text-xs font-semibold text-[#EF3B24]">
                        Most Popular
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="font-[family-name:var(--font-display)] text-4xl font-bold tabular-nums">
                      {plan.price}
                    </span>
                    <span
                      className={`text-sm ${
                        plan.recommended ? 'text-[#9A9A9A]' : 'text-[#616161]'
                      }`}
                    >
                      {plan.unit}
                    </span>
                  </div>

                  <p
                    className={`text-sm leading-relaxed ${
                      plan.recommended ? 'text-[#B0B0B0]' : 'text-[#616161]'
                    }`}
                  >
                    {plan.description}
                  </p>

                  <ul className="space-y-3 pt-4 border-t border-current/10">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm">
                        <Check className="w-4 h-4 text-[#EF3B24] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectServiceQuote(plan.serviceOption)}
                  className={`w-full py-3.5 px-5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    plan.recommended
                      ? 'bg-[#EF3B24] hover:bg-[#C92F18] text-white'
                      : 'bg-[#191919] hover:bg-[#2B2B2B] text-white'
                  }`}
                >
                  Get Started
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. CLIENT STORIES / TESTIMONIALS */}
      <section className="py-20 lg:py-24 bg-[#F9F9F9]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
                Our Reviews
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#191919] leading-[1.15]">
                Trusted across every mile
              </h2>
              <p className="text-[#616161] text-base leading-relaxed">
                Built on reliable service, seamless operations, and trusted partnerships
                that help businesses navigate complexity and keep their supply chains moving
                forward.
              </p>

              <div className="pt-4 border-t border-black/10 flex items-center gap-6">
                <div>
                  <div className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#191919] tabular-nums">
                    4.9 / 5
                  </div>
                  <div className="text-xs text-[#616161]">Average Client Rating</div>
                </div>
                <div className="flex items-center gap-1 text-[#EF3B24]" aria-label="5 out of 5 stars">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-current" />
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl bg-white border border-black/10 p-8 sm:p-10 space-y-8">
                <blockquote className="text-xl sm:text-2xl font-medium text-[#191919] leading-relaxed">
                  &ldquo;{activeTestimonial.quote}&rdquo;
                </blockquote>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-black/10">
                  <div>
                    <div className="text-base font-bold text-[#191919]">
                      {activeTestimonial.author}
                    </div>
                    <div className="text-sm text-[#616161]">
                      {activeTestimonial.role} · {activeTestimonial.company}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Previous testimonial"
                      onClick={() =>
                        setTestimonialIdx((prev) =>
                          prev === 0 ? TESTIMONIALS.length - 1 : prev - 1
                        )
                      }
                      className="w-10 h-10 rounded-lg border border-black/15 hover:border-[#191919] flex items-center justify-center text-[#191919] transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs text-[#616161] font-[family-name:var(--font-mono)] px-2 tabular-nums">
                      {testimonialIdx + 1} / {TESTIMONIALS.length}
                    </span>
                    <button
                      type="button"
                      aria-label="Next testimonial"
                      onClick={() =>
                        setTestimonialIdx((prev) => (prev + 1) % TESTIMONIALS.length)
                      }
                      className="w-10 h-10 rounded-lg border border-black/15 hover:border-[#191919] flex items-center justify-center text-[#191919] transition-colors cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. INSIGHTS PREVIEW */}
      <section className="py-20 lg:py-24 bg-white border-t border-black/8">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
                Insight Haultrex
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#191919]">
                News &amp; articles
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('blog')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#191919] hover:text-[#EF3B24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View all articles</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {homeArticles.map((article) => (
              <button
                key={article.id}
                type="button"
                onClick={() => onOpenArticle(article)}
                className="group text-left rounded-2xl border border-black/10 bg-[#F9F9F9] hover:border-[#EF3B24]/50 transition-colors overflow-hidden flex flex-col cursor-pointer"
              >
                <div className="h-52 w-full overflow-hidden bg-[#E5E5E5]">
                  <ResilientImage
                    src={article.image}
                    alt={article.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    fallbackTitle={article.title}
                  />
                </div>
                <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-[#616161]">
                      <span className="font-medium text-[#EF3B24]">{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.date}</span>
                    </div>
                    <h3 className="text-lg font-bold text-[#191919] leading-snug group-hover:text-[#EF3B24] transition-colors">
                      {article.title}
                    </h3>
                    <p className="text-sm text-[#616161] leading-relaxed">
                      {article.excerpt}
                    </p>
                  </div>
                  <div className="pt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#191919]">
                    <span>Read article</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner onNavigate={onNavigate} />
    </div>
  );
}
