import { ArrowUpRight } from 'lucide-react';
import type { PageRoute } from '../types';

interface CtaBannerProps {
  buttonLabel?: string;
  targetPage?: PageRoute;
  onNavigate: (page: PageRoute) => void;
}

export function CtaBanner({
  buttonLabel = 'Discuss Your Shipment',
  targetPage = 'contact',
  onNavigate,
}: CtaBannerProps) {
  return (
    <section className="bg-[#F9F9F9] py-20 lg:py-24 border-t border-black/8">
      <div className="max-w-[1320px] mx-auto px-5 sm:px-8">
        <div className="rounded-2xl bg-[#191919] text-[#F9F9F9] p-8 sm:p-12 lg:p-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
              Let&apos;s Talk Together
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-[1.12] text-[#F9F9F9]">
              Moving forward with confidence.
            </h2>
            <p className="text-[#B0B0B0] text-base sm:text-lg leading-relaxed max-w-2xl">
              Reliable expertise, intelligent solutions, and global connections come
              together to deliver seamless, dependable transportation for every shipment,
              journey, and destination.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate(targetPage)}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{buttonLabel}</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 gap-4 sm:gap-6 pt-6 lg:pt-0 border-t lg:border-t-0 lg:border-l border-[#2B2B2B] lg:pl-10">
            <div>
              <div className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold text-white tabular-nums">
                96.4%
              </div>
              <div className="text-xs sm:text-sm text-[#9A9A9A] mt-1">
                On-Time Delivery
              </div>
            </div>
            <div>
              <div className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold text-white tabular-nums">
                70+
              </div>
              <div className="text-xs sm:text-sm text-[#9A9A9A] mt-1">
                Countries Covered
              </div>
            </div>
            <div>
              <div className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold text-white tabular-nums">
                417K+
              </div>
              <div className="text-xs sm:text-sm text-[#9A9A9A] mt-1">
                Tons Handled
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
