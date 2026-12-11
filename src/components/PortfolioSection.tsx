import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, Film, Maximize2, X } from 'lucide-react';
import type { PortfolioItem, ShootCategory } from '../types';

interface PortfolioSectionProps {
  items: PortfolioItem[];
  onBookCategory: (category: Exclude<ShootCategory, 'All Work'>) => void;
}

const CATEGORIES: ShootCategory[] = [
  'All Work',
  'Village & Mithila',
  'Rituals & Haldi',
  'Bride & Couple',
  'Drone & Cinema',
  'Family & Albums',
];

export const PortfolioSection: React.FC<PortfolioSectionProps> = ({ items, onBookCategory }) => {
  const [activeCategory, setActiveCategory] = useState<ShootCategory>('All Work');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filteredItems =
    activeCategory === 'All Work'
      ? items
      : items.filter((item) => item.category === activeCategory);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredItems.length
        );
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, filteredItems.length]);

  const activeItem = lightboxIndex !== null ? filteredItems[lightboxIndex] : null;

  return (
    <section id="portfolio" className="py-20 sm:py-24 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wider uppercase text-[#E5A93C] mb-2">
              Village &amp; Traditional Portfolio
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#FAF9F6] text-balance">
              Mithila Weddings, Village Rituals, Drone &amp; Candid Cinema
            </h2>
            <p className="text-sm text-[#A1A1AA] mt-2.5 max-w-xl">
              From authentic rural courtyard pheras, Haldi, Mehndi, and family group portraits to
              4K aerial drone coverage and printed wedding albums.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter portfolio by category"
            className="flex items-center gap-1.5 p-1 bg-[#131317] border border-white/10 rounded-xl overflow-x-auto max-w-full"
          >
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveCategory(category);
                    setLightboxIndex(null);
                  }}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#E5A93C] text-[#09090B]'
                      : 'text-[#A1A1AA] hover:text-[#FAF9F6]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 auto-rows-[250px] gap-5">
          {filteredItems.map((item, idx) => {
            const hasWorkingImage = Boolean(item.imageUrl && !failedImages[item.id]);
            const spanClass =
              activeCategory === 'All Work'
                ? item.aspectClass
                : 'md:col-span-1 md:row-span-1';

            return (
              <article
                key={item.id}
                className={`group relative rounded-2xl overflow-hidden bg-[#131317] border border-white/10 ${spanClass}`}
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`Inspect ${item.title}`}
                  className="w-full h-full text-left relative block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C]"
                >
                  {hasWorkingImage ? (
                    <img
                      src={item.imageUrl}
                      alt={`${item.title} — ${item.subtitle} by Raj Photo and Videography Studio`}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((prev) => ({ ...prev, [item.id]: true }))}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full p-6 flex flex-col justify-between bg-gradient-to-br from-[#191714] via-[#121216] to-[#1D160D]">
                      <div className="flex items-center justify-between text-[#E5A93C]">
                        {item.filmDuration ? <Film className="w-6 h-6" /> : <Camera className="w-6 h-6" />}
                        {item.filmDuration && (
                          <span className="font-mono-tabular text-xs text-[#E5A93C]">
                            {item.filmDuration}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-[#A1A1AA] mb-1">
                          {item.subtitle} · {item.location}
                        </p>
                        <h3 className="font-display text-xl font-semibold text-[#FAF9F6]">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#A1A1AA] mt-2 line-clamp-3">{item.story}</p>
                      </div>
                    </div>
                  )}

                  {hasWorkingImage && (
                    <>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent opacity-90 transition-opacity" />
                      <div className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/55 border border-white/15 flex items-center justify-center text-[#FAF9F6] opacity-0 group-hover:opacity-100 transition-opacity">
                        <Maximize2 className="w-4 h-4" />
                      </div>
                      <div className="absolute bottom-0 inset-x-0 p-5">
                        <div className="flex items-center gap-2 text-xs text-[#D4D4D8] mb-1.5">
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{item.subtitle}</span>
                        </div>
                        <h3 className="font-display text-xl font-semibold text-[#FAF9F6] leading-snug">
                          {item.title}
                        </h3>
                      </div>
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      </div>

      {activeItem && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
        >
          <div className="relative w-full max-w-5xl bg-[#111114] border border-white/15 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close lightbox"
              className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-black/70 border border-white/20 text-[#FAF9F6] flex items-center justify-center hover:bg-black cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="lg:col-span-7 bg-[#09090B] flex items-center justify-center min-h-[280px] sm:min-h-[420px]">
              {activeItem.imageUrl && !failedImages[activeItem.id] ? (
                <img
                  src={activeItem.imageUrl}
                  alt={activeItem.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full max-h-[75vh] object-cover"
                />
              ) : (
                <div className="p-10 text-center space-y-3">
                  <Film className="w-10 h-10 text-[#E5A93C] mx-auto" />
                  <p className="font-display text-2xl text-[#FAF9F6]">{activeItem.title}</p>
                  <p className="text-sm text-[#A1A1AA]">{activeItem.cameraSpec}</p>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#E5A93C] mb-2">
                  <span>{activeItem.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeItem.year}</span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#FAF9F6] mb-3">
                  {activeItem.title}
                </h3>
                <p className="text-sm text-[#D4D4D8] leading-relaxed mb-6">{activeItem.story}</p>

                <dl className="space-y-3 border-t border-white/10 pt-4 text-xs">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#A1A1AA]">Camera &amp; Optics</dt>
                    <dd className="font-mono-tabular text-[#FAF9F6] text-right">
                      {activeItem.cameraSpec}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#A1A1AA]">Setting</dt>
                    <dd className="text-[#FAF9F6] text-right">{activeItem.location}</dd>
                  </div>
                  {activeItem.filmDuration && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#A1A1AA]">Film Runtime</dt>
                      <dd className="font-mono-tabular text-[#FAF9F6] text-right">
                        {activeItem.filmDuration}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    const cat = activeItem.category;
                    setLightboxIndex(null);
                    onBookCategory(cat);
                  }}
                  className="w-full py-3 px-5 rounded-xl bg-[#E5A93C] text-[#09090B] font-semibold text-sm hover:bg-[#F0BA52] transition-colors cursor-pointer"
                >
                  Book Similar {activeItem.category} Shoot
                </button>

                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + filteredItems.length) % filteredItems.length
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-[#FAF9F6] py-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Previous
                  </button>
                  <span className="font-mono-tabular text-xs text-[#A1A1AA]">
                    {lightboxIndex + 1} / {filteredItems.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex((lightboxIndex + 1) % filteredItems.length)}
                    className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-[#FAF9F6] py-1.5 cursor-pointer"
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
