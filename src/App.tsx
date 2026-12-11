import React, { useEffect, useState } from 'react';
import { ArrowDownRight, CalendarCheck, Menu, MessageCircle, Phone, QrCode, X } from 'lucide-react';
import { BookingSection } from './components/BookingSection';
import { PaymentGatewayModal } from './components/PaymentGatewayModal';
import { PortfolioSection } from './components/PortfolioSection';
import { ReviewsSection } from './components/ReviewsSection';
import { ShareQrModal } from './components/ShareQrModal';
import { StudioDeskModal } from './components/StudioDeskModal';
import { StudioLogo } from './components/StudioLogo';
import { DEFAULT_STUDIO_INFO, PORTFOLIO_ITEMS, SHOOT_PACKAGES } from './data/studioData';
import type {
  BookingRecord,
  CreateOrderResponse,
  CustomerReview,
  ShootCategory,
  ShootPackage,
  StudioInfo,
} from './types';

const REVIEWS_CACHE_KEY = 'raj_studio_reviews_v1';
const STUDIO_CACHE_KEY = 'raj_studio_info_v1';

export default function App() {
  const [studioInfo, setStudioInfo] = useState<StudioInfo>(() => {
    try {
      const saved = localStorage.getItem(STUDIO_CACHE_KEY);
      return saved ? { ...DEFAULT_STUDIO_INFO, ...JSON.parse(saved) } : DEFAULT_STUDIO_INFO;
    } catch {
      return DEFAULT_STUDIO_INFO;
    }
  });
  const [packages, setPackages] = useState<ShootPackage[]>(SHOOT_PACKAGES);
  const [selectedPackageId, setSelectedPackageId] = useState<string>('pkg-premium');
  const [reviews, setReviews] = useState<CustomerReview[]>(() => {
    try {
      const saved = localStorage.getItem(REVIEWS_CACHE_KEY);
      return saved ? (JSON.parse(saved) as CustomerReview[]) : [];
    } catch {
      return [];
    }
  });

  const [heroImageError, setHeroImageError] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeOrder, setActiveOrder] = useState<CreateOrderResponse | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);
  const [studioDeskOpen, setStudioDeskOpen] = useState(false);
  const [shareQrOpen, setShareQrOpen] = useState(false);

  useEffect(() => {
    fetch('/api/studio')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { studioInfo?: StudioInfo; packages?: ShootPackage[] } | null) => {
        if (!data) return;
        if (data.studioInfo) {
          setStudioInfo(data.studioInfo);
          try {
            localStorage.setItem(STUDIO_CACHE_KEY, JSON.stringify(data.studioInfo));
          } catch {
            // ignore storage errors
          }
        }
        if (Array.isArray(data.packages) && data.packages.length > 0) {
          setPackages(data.packages);
        }
      })
      .catch(() => {});

    fetch('/api/reviews')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { reviews?: CustomerReview[] } | null) => {
        if (data?.reviews) {
          setReviews(data.reviews);
          try {
            localStorage.setItem(REVIEWS_CACHE_KEY, JSON.stringify(data.reviews));
          } catch {
            // ignore storage errors
          }
        }
      })
      .catch(() => {});
  }, []);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleBookCategory = (category: Exclude<ShootCategory, 'All Work'>) => {
    const match = packages.find((p) => p.category === category);
    if (match) {
      setSelectedPackageId(match.id);
    }
    scrollToSection('book');
  };

  const handleReviewAdded = (newReview: CustomerReview) => {
    setReviews((prev) => {
      const next = [newReview, ...prev];
      try {
        localStorage.setItem(REVIEWS_CACHE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleStudioInfoUpdated = (updated: StudioInfo) => {
    setStudioInfo(updated);
    try {
      localStorage.setItem(STUDIO_CACHE_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  };

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  const whatsappDirectUrl = `https://wa.me/${studioInfo.whatsappDigits}?text=${encodeURIComponent(
    `Namaste ${studioInfo.name}, mujhe wedding photography/videography package (₹15,000–₹45,000) book karne ke liye jankari chahiye.`
  )}`;

  const directCallHref = `tel:${studioInfo.phone.replace(/\s+/g, '')}`;

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F4F4F5] flex flex-col">
      {/* Top Bar Contract: 3 exact zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#09090B]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark & Logo */}
          <a
            href="#top"
            className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C] rounded-lg"
          >
            <StudioLogo compact />
          </a>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A1A1AA]"
          >
            <a
              href="#portfolio"
              className="hover:text-[#FAF9F6] hover:underline underline-offset-8 decoration-[#E5A93C] transition-colors whitespace-nowrap shrink-0"
            >
              Portfolio
            </a>
            <a
              href="#packages"
              className="hover:text-[#FAF9F6] hover:underline underline-offset-8 decoration-[#E5A93C] transition-colors whitespace-nowrap shrink-0"
            >
              Packages
            </a>
            <a
              href="#book"
              className="hover:text-[#FAF9F6] hover:underline underline-offset-8 decoration-[#E5A93C] transition-colors whitespace-nowrap shrink-0"
            >
              Book Now
            </a>
            <a
              href="#reviews"
              className="hover:text-[#FAF9F6] hover:underline underline-offset-8 decoration-[#E5A93C] transition-colors whitespace-nowrap shrink-0"
            >
              Reviews
            </a>
            <button
              type="button"
              onClick={() => setStudioDeskOpen(true)}
              className="hover:text-[#FAF9F6] hover:underline underline-offset-8 decoration-[#E5A93C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Studio Desk
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action (+ mobile menu toggle on small screens) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('book')}
              className="px-4 py-2 text-xs font-semibold text-[#09090B] bg-[#E5A93C] rounded-xl hover:bg-[#F0BA52] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Book Session
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden w-10 h-10 rounded-xl bg-[#131317] border border-white/10 flex items-center justify-center text-[#FAF9F6] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-white/10 bg-[#09090B] px-4 py-4 flex flex-col gap-3 text-sm"
          >
            <button
              type="button"
              onClick={() => scrollToSection('portfolio')}
              className="text-left py-2 text-[#D4D4D8] hover:text-[#FAF9F6]"
            >
              Portfolio
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('packages')}
              className="text-left py-2 text-[#D4D4D8] hover:text-[#FAF9F6]"
            >
              Packages
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('book')}
              className="text-left py-2 text-[#D4D4D8] hover:text-[#FAF9F6]"
            >
              Book Now
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('reviews')}
              className="text-left py-2 text-[#D4D4D8] hover:text-[#FAF9F6]"
            >
              Reviews
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setStudioDeskOpen(true);
              }}
              className="text-left py-2 text-[#E5A93C] font-medium"
            >
              Studio Desk
            </button>
          </nav>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left Column: Editorial Hierarchy */}
            <div className="lg:col-span-6 flex flex-col justify-between py-2 sm:py-4 gap-8">
              <div className="space-y-5">
                <p className="text-xs font-medium text-[#E5A93C] tracking-wider uppercase">
                  Raj Photo &amp; Videography Studio · Starting at ₹15,000
                </p>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold tracking-tight text-[#FAF9F6] leading-[1.08] text-balance">
                  Traditional Village &amp; Royal Wedding Films in Your Budget
                </h1>
                <p className="text-base sm:text-lg text-[#A1A1AA] leading-relaxed max-w-xl">
                  From authentic Mithila &amp; Village weddings, Haldi, Mehndi, and Mandap rituals
                  to 4K Drone &amp; Cinematic films. Packages start at just{' '}
                  <span className="text-[#FAF9F6] font-semibold font-mono-tabular">₹15,000</span>{' '}
                  up to{' '}
                  <span className="text-[#FAF9F6] font-semibold font-mono-tabular">₹45,000</span>.
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => scrollToSection('book')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#E5A93C] text-[#09090B] font-semibold text-sm hover:bg-[#F0BA52] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <CalendarCheck className="w-4 h-4" />
                    Book Appointment
                  </button>

                  <a
                    href={whatsappDirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-sm font-medium text-emerald-300 hover:bg-emerald-600/30 transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp Book
                  </a>

                  <a
                    href="#portfolio"
                    className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-xl bg-[#131317] border border-white/15 text-sm font-medium text-[#FAF9F6] hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
                  >
                    Portfolio
                    <ArrowDownRight className="w-4 h-4 text-[#E5A93C]" />
                  </a>
                </div>

                <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#A1A1AA]">
                  <a
                    href={directCallHref}
                    className="inline-flex items-center gap-1.5 text-[#FAF9F6] hover:text-[#E5A93C] font-mono-tabular"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#E5A93C]" />
                    Call Now: {studioInfo.phone}
                  </a>
                  <span aria-hidden="true">·</span>
                  <span>Packages: ₹15,000 – ₹45,000</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setShareQrOpen(true)}
                    className="inline-flex items-center gap-1.5 text-[#E5A93C] hover:underline cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    Share Link &amp; QR
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Matching-height Hero Showcase Frame */}
            <div className="lg:col-span-6 relative rounded-2xl overflow-hidden bg-[#131317] border border-white/10 min-h-[340px] sm:min-h-[440px]">
              {!heroImageError ? (
                <img
                  src="/src/assets/images/village_mithila_wedding_1796962792199.jpg"
                  alt="Raj Photo and Videography Studio traditional Mithila village wedding ceremony"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImageError(true)}
                  className="w-full h-full lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col justify-end p-8 bg-gradient-to-br from-[#191610] to-[#09090B]">
                  <p className="font-display text-2xl text-[#FAF9F6]">
                    Raj Photo &amp; Videography Studio
                  </p>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    Village &amp; Traditional Weddings · Starting ₹15,000
                  </p>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#D4D4D8]">Mithila &amp; Village Wedding Heritage</p>
                  <p className="font-display text-xl text-[#FAF9F6] mt-0.5">
                    Traditional Aangan &amp; Mandap Series
                  </p>
                </div>
                <p className="font-mono-tabular text-xs text-[#E5A93C]">
                  Starting ₹15,000
                </p>
              </div>
            </div>
          </div>

          {/* Full-Width 4-Column Proof Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 p-5 sm:p-6 rounded-2xl bg-[#131317] border border-white/10">
            <div>
              <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#E5A93C]">
                ₹15,000
              </p>
              <p className="text-xs text-[#A1A1AA] mt-1">Wedding Packages Starting Price</p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#FAF9F6]">
                ₹45,000
              </p>
              <p className="text-xs text-[#A1A1AA] mt-1">Full Custom Multi-Team Cap</p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#FAF9F6]">
                {avgRating} / 5.0
              </p>
              <p className="text-xs text-[#A1A1AA] mt-1">
                Verified Client Rating ({reviews.length || 3} Reviews)
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#FAF9F6]">
                4K + Drone
              </p>
              <p className="text-xs text-[#A1A1AA] mt-1">Village &amp; City Wedding Coverage</p>
            </div>
          </div>
        </section>

        {/* Subtle Editorial Marquee Ribbon */}
        <div
          aria-hidden="true"
          className="border-y border-white/10 bg-[#0D0D10] py-3.5 overflow-hidden select-none"
        >
          <div className="animate-marquee text-xs font-medium tracking-widest uppercase text-[#A1A1AA]">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-8 px-4">
                <span>Village Weddings</span>
                <span className="text-[#E5A93C]">·</span>
                <span>Mithila Rituals</span>
                <span className="text-[#E5A93C]">·</span>
                <span>Haldi &amp; Mehndi</span>
                <span className="text-[#E5A93C]">·</span>
                <span>Mandap Pheras</span>
                <span className="text-[#E5A93C]">·</span>
                <span>4K Drone Shots</span>
                <span className="text-[#E5A93C]">·</span>
                <span>Starting ₹15,000</span>
                <span className="text-[#E5A93C]">·</span>
              </div>
            ))}
          </div>
        </div>

        {/* Portfolio Bento Gallery + Lightbox */}
        <PortfolioSection items={PORTFOLIO_ITEMS} onBookCategory={handleBookCategory} />

        {/* Packages, Studio Contact & Location, and Booking Form */}
        <BookingSection
          packages={packages}
          selectedPackageId={selectedPackageId}
          onSelectPackage={setSelectedPackageId}
          studioInfo={studioInfo}
          onOrderCreated={(order) => {
            setConfirmedBooking(null);
            setActiveOrder(order);
          }}
          onReceiptFound={(booking) => {
            setActiveOrder(null);
            setConfirmedBooking(booking);
          }}
        />

        {/* Customer Reviews & Review Submission */}
        <ReviewsSection
          reviews={reviews}
          packages={packages}
          onReviewAdded={handleReviewAdded}
        />
      </main>

      {/* Editorial Footer */}
      <footer className="border-t border-white/10 bg-[#070709] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-3">
            <StudioLogo />
            <p className="text-sm text-[#D4D4D8] font-medium">{studioInfo.name}</p>
            <p className="text-xs text-[#A1A1AA]">
              {studioInfo.location} · {studioInfo.city} ·{' '}
              <a
                href={`tel:${studioInfo.phone.replace(/\s+/g, '')}`}
                className="font-mono-tabular text-[#FAF9F6] hover:text-[#E5A93C]"
              >
                {studioInfo.phone}
              </a>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#A1A1AA]">
            <a href="#portfolio" className="hover:text-[#FAF9F6]">
              Portfolio
            </a>
            <a href="#packages" className="hover:text-[#FAF9F6]">
              Packages
            </a>
            <a href="#book" className="hover:text-[#FAF9F6]">
              Book Appointment
            </a>
            <a href="#reviews" className="hover:text-[#FAF9F6]">
              Customer Reviews
            </a>
            <button
              type="button"
              onClick={() => setShareQrOpen(true)}
              className="inline-flex items-center gap-1.5 text-[#FAF9F6] hover:text-[#E5A93C] cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-[#E5A93C]" />
              Share Link &amp; QR
            </button>
            <button
              type="button"
              onClick={() => setStudioDeskOpen(true)}
              className="text-[#E5A93C] hover:underline cursor-pointer"
            >
              Studio Desk
            </button>
          </div>
        </div>
      </footer>

      {/* Payment Gateway & WhatsApp Confirmation Modal */}
      <PaymentGatewayModal
        orderData={activeOrder}
        confirmedBooking={confirmedBooking}
        studioInfo={studioInfo}
        onClose={() => {
          setActiveOrder(null);
          setConfirmedBooking(null);
        }}
        onPaymentVerified={(booking) => {
          setActiveOrder(null);
          setConfirmedBooking(booking);
        }}
      />

      {/* Studio Owner Desk Modal */}
      <StudioDeskModal
        isOpen={studioDeskOpen}
        studioInfo={studioInfo}
        onClose={() => setStudioDeskOpen(false)}
        onStudioInfoUpdated={handleStudioInfoUpdated}
      />

      {/* Share Website Link & Downloadable QR Poster Modal */}
      <ShareQrModal
        isOpen={shareQrOpen}
        studioInfo={studioInfo}
        onClose={() => setShareQrOpen(false)}
      />
    </div>
  );
}
