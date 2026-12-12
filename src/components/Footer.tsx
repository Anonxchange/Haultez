import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import type { PageRoute } from '../types';

interface FooterProps {
  onNavigate: (page: PageRoute, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'success'>('idle');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatus('error');
      return;
    }
    setStatus('success');
    setEmail('');
  };

  return (
    <footer className="bg-[#191919] text-[#F9F9F9] border-t border-[#2B2B2B]">
      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 pb-14 border-b border-[#2B2B2B]">
          {/* Brand + Newsletter */}
          <div className="lg:col-span-5 space-y-6">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF3B24] rounded"
            >
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <rect width="24" height="24" rx="5" fill="#EF3B24" />
                <path
                  d="M6.5 7.5H11.5L14 12L11.5 16.5H6.5L9 12L6.5 7.5Z"
                  fill="#191919"
                />
                <path
                  d="M13 7.5H16.5L19 12L16.5 16.5H13L15.5 12L13 7.5Z"
                  fill="#F9F9F9"
                />
              </svg>
              <span className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[#F9F9F9]">
                Haultrex
              </span>
            </button>

            <p className="text-[#B0B0B0] text-base leading-relaxed max-w-md">
              Reliable freight, warehousing and delivery for businesses that cannot
              afford delays.
            </p>

            <div className="pt-2">
              <p className="text-sm font-medium text-[#F9F9F9] mb-3">
                Stay up to date with our newsletter
              </p>
              {status === 'success' ? (
                <div className="flex items-center gap-2.5 rounded-lg bg-[#232323] border border-[#3A3A3A] px-4 py-3 text-sm text-[#F9F9F9]">
                  <CheckCircle2 className="w-4 h-4 text-[#EF3B24] shrink-0" />
                  <span>Thank you! Your subscription has been received.</span>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2.5 max-w-md">
                    <label htmlFor="footer-newsletter" className="sr-only">
                      Email address
                    </label>
                    <input
                      id="footer-newsletter"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (status === 'error') setStatus('idle');
                      }}
                      placeholder="Enter your business email"
                      className="flex-1 min-h-[44px] rounded-lg bg-[#222222] border border-[#3A3A3A] px-4 text-sm text-[#F9F9F9] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#EF3B24]"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Subscribe</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  {status === 'error' && (
                    <p className="text-xs text-[#FF8A7A]">
                      Please enter a valid email address.
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 lg:col-start-7">
            <h3 className="text-sm font-semibold text-[#F9F9F9] mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm text-[#B0B0B0]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  About
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'pricing')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Pricing
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('tracking')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Track Shipment
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('blog')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Blog
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Contact
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Operations Admin
                </button>
              </li>
            </ul>
          </div>

          {/* Freight Modes */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-[#F9F9F9] mb-4">
              Freight Modes
            </h3>
            <ul className="space-y-2.5 text-sm text-[#B0B0B0]">
              {['Land Freight', 'Air Freight', 'Ocean Freight', 'Warehousing', 'Rail Freight', 'Supply Chain'].map(
                (mode) => (
                  <li key={mode}>
                    <button
                      type="button"
                      onClick={() => onNavigate('services')}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {mode}
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* Direct Dispatch & HQ */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-sm font-semibold text-[#F9F9F9]">
              Head Office &amp; Dispatch
            </h3>
            <div className="space-y-2 text-sm text-[#B0B0B0]">
              <p>427 Harborview Ave, Seattle, WA 98101</p>
              <p className="tabular-nums text-[#F9F9F9] font-medium">
                +1 (800) 555-0192 · 24/7 Urgent Dispatch
              </p>
              <p>quotes@haultrex.com</p>
              <p>support@haultrex.com</p>
            </div>
            <div className="pt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#9A9A9A]">
              {['LinkedIn', 'Instagram', 'YouTube', 'X'].map((social) => (
                <a
                  key={social}
                  href={`#${social.toLowerCase()}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('contact');
                  }}
                  className="hover:text-[#F9F9F9] transition-colors"
                >
                  {social}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#9A9A9A]">
          <p>© {new Date().getFullYear()} Haultrex Logistics Inc. All rights reserved.</p>
          <p>
            License · USDOT <span className="text-[#F9F9F9] font-medium">3948215</span> · MC{' '}
            <span className="text-[#F9F9F9] font-medium">1498322</span> · FMC{' '}
            <span className="text-[#F9F9F9] font-medium">029481NF</span> ·{' '}
            <span className="text-[#F9F9F9] font-medium">IATA</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
