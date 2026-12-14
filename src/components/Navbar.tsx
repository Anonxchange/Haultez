import { useState } from 'react';
import { Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Services', href: '/service' },
  { label: 'About Us', href: '/about' },
  { label: 'Contact Us', href: '/contact' },
  { label: 'Track Shipment', href: '/tracking' },
  { label: 'Blog', href: '/blog' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-[#F9F9F9]/95 backdrop-blur-md border-b border-black/8">
      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-8">
        <a
          href="/"
          aria-label="Haultrex Home"
          className="flex items-center whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF3B24] rounded-md px-1 -ml-1"
        >
          <img
            src="/assets/webflow/media/1d4ccc47a9472f.png"
            alt="Haultrex"
            className="h-8 w-auto object-contain"
          />
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#616161]"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="py-1 whitespace-nowrap shrink-0 hover:text-[#191919] transition-colors duration-150"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <a
            href="/contact"
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#EF3B24] hover:bg-[#C92F18] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Get Quote
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-black/12 text-[#191919] hover:bg-black/5 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-black/10 bg-white px-5 py-5 space-y-1.5 shadow-xl">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="block w-full text-left px-2 py-2.5 text-base font-medium text-[#191919] hover:text-[#EF3B24] transition-colors"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-3">
            <a
              href="/contact"
              className="w-full inline-flex items-center justify-center px-4 py-3 text-base font-semibold text-white bg-[#EF3B24] hover:bg-[#C92F18] rounded-lg transition-colors"
            >
              Get Quote
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
