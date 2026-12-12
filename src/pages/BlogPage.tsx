import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CtaBanner } from '../components/CtaBanner';
import { ResilientImage } from '../components/ResilientImage';
import { BLOG_ARTICLES } from '../data/haultrexData';
import type { BlogArticle, PageRoute } from '../types';

interface BlogPageProps {
  onNavigate: (page: PageRoute) => void;
  onOpenArticle: (article: BlogArticle) => void;
}

const CATEGORIES = [
  'All',
  'Freight Handling',
  'Sustainability',
  'Warehouse Safety',
  'Global Logistics',
];

export function BlogPage({ onNavigate, onOpenArticle }: BlogPageProps) {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const featuredArticles = BLOG_ARTICLES.filter((a) => a.featured);
  const filteredArticles =
    selectedCategory === 'All'
      ? BLOG_ARTICLES
      : BLOG_ARTICLES.filter((a) => a.category === selectedCategory);

  return (
    <div>
      {/* Hero */}
      <section className="bg-[#191919] text-[#F9F9F9] py-20 lg:py-24">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-6">
          <p className="text-xs font-semibold tracking-wider text-[#EF3B24] uppercase">
            Insight Haultrex
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight leading-[1.1] max-w-3xl text-white">
            Inside The Industry
          </h1>
          <p className="text-lg sm:text-xl text-[#B0B0B0] leading-relaxed max-w-2xl">
            Practical writing on customs, capacity, warehousing and the corridors we move
            freight through.
          </p>
        </div>
      </section>

      {/* Featured Stories */}
      <section className="py-16 lg:py-20 bg-[#F9F9F9]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-8">
          <h2 className="text-2xl font-bold text-[#191919]">Featured Briefings</h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {featuredArticles.map((article) => (
              <button
                key={article.id}
                type="button"
                onClick={() => onOpenArticle(article)}
                className="group text-left rounded-2xl bg-white border border-black/10 hover:border-[#EF3B24]/60 transition-colors overflow-hidden flex flex-col cursor-pointer"
              >
                <div className="h-64 w-full overflow-hidden bg-[#E5E5E5]">
                  <ResilientImage
                    src={article.image}
                    alt={article.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    fallbackTitle={article.title}
                  />
                </div>
                <div className="p-7 sm:p-8 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#616161]">
                      <span className="font-semibold text-[#EF3B24]">
                        {article.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{article.date}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.readTime}</span>
                    </div>
                    <h3 className="text-2xl font-bold text-[#191919] leading-snug group-hover:text-[#EF3B24] transition-colors">
                      {article.title}
                    </h3>
                    <p className="text-sm sm:text-base text-[#616161] leading-relaxed">
                      {article.excerpt}
                    </p>
                  </div>
                  <div className="pt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
                    <span>Read more</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Filterable Full Library */}
      <section className="py-16 lg:py-20 bg-white border-t border-black/8">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#191919]">
              All Articles
            </h2>

            {/* Interactive Segmented Filter Controls */}
            <div
              role="tablist"
              aria-label="Filter articles by topic"
              className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F2F2F2] rounded-lg self-start"
            >
              {CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#191919] shadow-sm'
                        : 'text-[#616161] hover:text-[#191919]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredArticles.map((article) => (
              <button
                key={article.id}
                type="button"
                onClick={() => onOpenArticle(article)}
                className="group text-left rounded-2xl bg-[#F9F9F9] border border-black/10 hover:border-[#EF3B24]/50 transition-colors overflow-hidden flex flex-col cursor-pointer"
              >
                <div className="h-48 w-full overflow-hidden bg-[#E5E5E5]">
                  <ResilientImage
                    src={article.image}
                    alt={article.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    fallbackTitle={article.title}
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-[#616161]">
                      <span className="font-semibold text-[#EF3B24]">
                        {article.category}
                      </span>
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
