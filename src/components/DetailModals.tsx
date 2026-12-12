import { ArrowUpRight, Check, X } from 'lucide-react';
import { ResilientImage } from './ResilientImage';
import type { BlogArticle, ServiceItem } from '../types';

interface ServiceModalProps {
  service: ServiceItem | null;
  onClose: () => void;
  onRequestQuote: (serviceTitle: string) => void;
}

export function ServiceDetailModal({
  service,
  onClose,
  onRequestQuote,
}: ServiceModalProps) {
  if (!service) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white text-[#191919] border border-black/10 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-56 sm:h-64 w-full bg-[#191919]">
          <ResilientImage
            src={service.image}
            alt={service.title}
            className="w-full h-full object-cover"
            fallbackTitle={service.title}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close service details"
            className="absolute top-4 right-4 w-10 h-10 rounded-lg bg-[#191919]/85 hover:bg-[#191919] text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="font-[family-name:var(--font-mono)] text-xs font-medium text-[#EF3B24]">
              {service.number} · {service.transitWindow}
            </div>
            <h2 id="service-modal-title" className="text-2xl sm:text-3xl font-bold">
              {service.title}
            </h2>
            <p className="text-sm sm:text-base text-[#616161] leading-relaxed">
              {service.fullDesc}
            </p>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-black/10 text-sm">
            <div>
              <dt className="text-xs text-[#616161]">Coverage</dt>
              <dd className="font-semibold text-[#191919] mt-0.5">{service.coverage}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#616161]">Ideal Cargo</dt>
              <dd className="font-semibold text-[#191919] mt-0.5">{service.idealFor}</dd>
            </div>
          </dl>

          <div className="grid grid-cols-2 gap-2.5">
            {service.capabilities.map((cap) => (
              <div key={cap} className="flex items-center gap-2 text-sm text-[#191919]">
                <Check className="w-4 h-4 text-[#EF3B24] shrink-0" />
                <span>{cap}</span>
              </div>
            ))}
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-black/15 text-sm font-medium text-[#191919] hover:border-[#191919] cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => onRequestQuote(service.title)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Request {service.title} Quote</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ArticleModalProps {
  article: BlogArticle | null;
  onClose: () => void;
  onPlanShipment: () => void;
}

export function ArticleReaderModal({
  article,
  onClose,
  onPlanShipment,
}: ArticleModalProps) {
  if (!article) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="article-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white text-[#191919] border border-black/10 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-60 sm:h-72 w-full bg-[#191919]">
          <ResilientImage
            src={article.image}
            alt={article.title}
            className="w-full h-full object-cover"
            fallbackTitle={article.title}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close article"
            className="absolute top-4 right-4 w-10 h-10 rounded-lg bg-[#191919]/85 hover:bg-[#191919] text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <article className="p-6 sm:p-10 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#616161]">
              <span className="font-semibold text-[#EF3B24]">{article.category}</span>
              <span aria-hidden="true">·</span>
              <span>{article.date}</span>
              <span aria-hidden="true">·</span>
              <span>{article.readTime}</span>
            </div>
            <h2 id="article-modal-title" className="text-2xl sm:text-3xl font-bold leading-tight">
              {article.title}
            </h2>
            <div className="text-sm text-[#616161]">
              By <span className="font-semibold text-[#191919]">{article.author}</span> ·{' '}
              {article.authorRole}
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-black/10 text-base text-[#333333] leading-relaxed">
            {article.content.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>

          <div className="pt-6 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
            <span className="text-sm text-[#616161]">
              Need help planning a corridor like this?
            </span>
            <button
              type="button"
              onClick={onPlanShipment}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#EF3B24] hover:bg-[#C92F18] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Discuss Your Shipment</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
