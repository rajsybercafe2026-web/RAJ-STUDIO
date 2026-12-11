import React, { useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  CreditCard,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type {
  BookingRecord,
  ContactInquiry,
  CreateOrderResponse,
  ShootPackage,
  StudioInfo,
} from '../types';

interface BookingSectionProps {
  packages: ShootPackage[];
  selectedPackageId: string;
  onSelectPackage: (id: string) => void;
  studioInfo: StudioInfo;
  onOrderCreated: (orderData: CreateOrderResponse) => void;
  onReceiptFound: (booking: BookingRecord) => void;
}

const TIME_SLOTS = [
  'Full Wedding Day & Night',
  'Morning Rituals (Haldi / Tilak / Matkor)',
  'Evening Baraat & Mandap Pheras',
  'Pre-Wedding / Studio Session',
];

export const BookingSection: React.FC<BookingSectionProps> = ({
  packages,
  selectedPackageId,
  onSelectPackage,
  studioInfo,
  onOrderCreated,
  onReceiptFound,
}) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const selectedPkg = packages.find((p) => p.id === selectedPackageId) || packages[0];

  const [formTab, setFormTab] = useState<'booking' | 'inquiry'>('booking');

  // Online booking + payment state
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [shootDate, setShootDate] = useState('');
  const [shootSlot, setShootSlot] = useState(TIME_SLOTS[0]);
  const [venue, setVenue] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMode, setPaymentMode] = useState<'advance' | 'full'>('advance');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Quick Contact / Callback Inquiry state
  const [inqName, setInqName] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqDate, setInqDate] = useState('');
  const [inqMessage, setInqMessage] = useState('');
  const [inqSubmitting, setInqSubmitting] = useState(false);
  const [inqError, setInqError] = useState('');
  const [submittedInquiry, setSubmittedInquiry] = useState<ContactInquiry | null>(null);

  // Receipt lookup
  const [showLookup, setShowLookup] = useState(false);
  const [lookupCode, setLookupCode] = useState('');
  const [lookupLast4, setLookupLast4] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);

  const payableAmount =
    paymentMode === 'full' ? selectedPkg.fullPriceInr : selectedPkg.advanceAmountInr;

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanDigits = clientPhone.replace(/\D/g, '');
    if (clientName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (cleanDigits.length < 10 || cleanDigits.length > 13) {
      setFormError('Please enter a valid 10-digit mobile / WhatsApp number.');
      return;
    }
    if (!shootDate) {
      setFormError('Please pick your event or shoot date.');
      return;
    }
    if (venue.trim().length < 3) {
      setFormError('Please enter your village, town, or wedding venue.');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: clientName.trim(),
          clientPhone: cleanDigits,
          clientEmail: clientEmail.trim(),
          packageId: selectedPkg.id,
          shootDate,
          shootSlot,
          venue: venue.trim(),
          notes: notes.trim(),
          paymentMode,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setFormError(data.error || 'Could not initialize booking order.');
        return;
      }
      onOrderCreated(data as CreateOrderResponse);
    } catch {
      setFormError('Network error while starting checkout. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInqError('');
    setSubmittedInquiry(null);

    const cleanDigits = inqPhone.replace(/\D/g, '');
    if (inqName.trim().length < 2) {
      setInqError('Please enter your name.');
      return;
    }
    if (cleanDigits.length < 10 || cleanDigits.length > 13) {
      setInqError('Please enter a valid 10-digit mobile / WhatsApp number.');
      return;
    }

    setInqSubmitting(true);
    try {
      const resp = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: inqName.trim(),
          phone: cleanDigits,
          eventType: `${selectedPkg.name} (₹${selectedPkg.fullPriceInr.toLocaleString('en-IN')})`,
          eventDate: inqDate || 'Flexible',
          message: inqMessage.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setInqError(data.error || 'Could not submit inquiry.');
        return;
      }
      setSubmittedInquiry(data.inquiry as ContactInquiry);
      setInqName('');
      setInqPhone('');
      setInqDate('');
      setInqMessage('');
    } catch {
      setInqError('Network error while sending inquiry.');
    } finally {
      setInqSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setLookupLoading(true);
    try {
      const resp = await fetch('/api/bookings/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingCode: lookupCode.trim(),
          phoneLast4: lookupLast4.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setLookupError(data.error || 'Booking not found.');
        return;
      }
      onReceiptFound(data.booking as BookingRecord);
    } catch {
      setLookupError('Unable to check booking right now.');
    } finally {
      setLookupLoading(false);
    }
  };

  const buildPackageWhatsappUrl = (pkg: ShootPackage) =>
    `https://wa.me/${studioInfo.whatsappDigits}?text=${encodeURIComponent(
      `Namaste ${studioInfo.name}, mujhe ${pkg.name} (₹${pkg.fullPriceInr.toLocaleString(
        'en-IN'
      )}) book karne ke liye jankari chahiye.`
    )}`;

  const directCallHref = `tel:${studioInfo.phone.replace(/\s+/g, '')}`;

  return (
    <section id="packages" className="py-20 sm:py-24 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Part 1: Budget-Friendly Packages Grid (₹15,000 – ₹45,000) */}
        <div>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-wider uppercase text-[#E5A93C] mb-2">
                Affordable Wedding Packages · ₹15,000 to ₹45,000
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#FAF9F6] text-balance">
                Photography &amp; Videography Starting at ₹15,000
              </h2>
              <p className="text-sm text-[#A1A1AA] mt-2.5">
                Choose a budget-friendly package from ₹15,000 up to ₹45,000 — book online or chat
                directly on WhatsApp &amp; Call ({studioInfo.phone}).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={directCallHref}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#131317] border border-white/15 text-xs font-medium text-[#FAF9F6] hover:border-[#E5A93C] transition-colors whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 text-[#E5A93C]" />
                Call {studioInfo.phone}
              </a>
              <button
                type="button"
                onClick={() => setShowLookup((v) => !v)}
                className="inline-flex items-center gap-2 text-xs font-medium text-[#D4D4D8] hover:text-[#FAF9F6] px-4 py-2.5 rounded-xl bg-[#131317] border border-white/10 cursor-pointer whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5 text-[#E5A93C]" />
                {showLookup ? 'Hide Receipt Lookup' : 'Check Existing Receipt'}
              </button>
            </div>
          </div>

          {showLookup && (
            <form
              onSubmit={handleLookup}
              className="mb-10 p-5 sm:p-6 rounded-2xl bg-[#131317] border border-white/10 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
            >
              <div>
                <label className="block text-xs text-[#A1A1AA] mb-1.5">Booking ID</label>
                <input
                  type="text"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value)}
                  placeholder="RP-2026-4821"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] font-mono-tabular focus:outline-none focus:border-[#E5A93C]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A1A1AA] mb-1.5">Last 4 Phone Digits</label>
                <input
                  type="text"
                  maxLength={4}
                  value={lookupLast4}
                  onChange={(e) => setLookupLast4(e.target.value.replace(/\D/g, ''))}
                  placeholder="6404"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] font-mono-tabular focus:outline-none focus:border-[#E5A93C]"
                />
              </div>
              <button
                type="submit"
                disabled={lookupLoading}
                className="px-5 py-2.5 rounded-xl bg-[#E5A93C] text-[#09090B] font-semibold text-sm hover:bg-[#F0BA52] transition-colors cursor-pointer disabled:opacity-60"
              >
                {lookupLoading ? 'Checking...' : 'Find Receipt'}
              </button>
              {lookupError && <p className="text-xs text-rose-400 sm:col-span-4">{lookupError}</p>}
            </form>
          )}

          {/* 5 Packages Responsive Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {packages.map((pkg) => {
              const isSelected = pkg.id === selectedPkg.id;
              return (
                <article
                  key={pkg.id}
                  className={`p-6 rounded-2xl border transition-all flex flex-col justify-between gap-5 ${
                    isSelected
                      ? 'bg-[#171510] border-[#E5A93C]'
                      : pkg.highlighted
                        ? 'bg-[#151412] border-[#E5A93C]/45 hover:border-[#E5A93C]'
                        : 'bg-[#131317] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs mb-2">
                      <span className="text-[#E5A93C] font-medium">
                        {pkg.highlighted ? 'Popular Choice' : pkg.durationLabel}
                      </span>
                      <span className="font-mono-tabular text-[#A1A1AA]">
                        {pkg.pricePrefix}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-3 mb-2">
                      <h3 className="font-display text-2xl font-semibold text-[#FAF9F6]">
                        {pkg.name}
                      </h3>
                      <span className="font-mono-tabular text-2xl font-semibold text-[#E5A93C]">
                        ₹{pkg.fullPriceInr.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <p className="text-xs text-[#A1A1AA] leading-relaxed mb-4">{pkg.tagline}</p>

                    <ul className="space-y-2 text-xs text-[#E4E4E7] border-t border-white/10 pt-4">
                      {pkg.deliverables.map((d) => (
                        <li key={d} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#E5A93C] shrink-0 mt-0.5" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-white/10 space-y-2.5">
                    <p className="text-xs text-[#A1A1AA] font-mono-tabular">
                      Booking Advance: ₹{pkg.advanceAmountInr.toLocaleString('en-IN')}
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPackage(pkg.id);
                          const el = document.getElementById('book');
                          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className={`py-2.5 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          isSelected
                            ? 'bg-[#E5A93C] text-[#09090B]'
                            : 'bg-white/10 text-[#FAF9F6] hover:bg-[#E5A93C] hover:text-[#09090B]'
                        }`}
                      >
                        {isSelected ? 'Selected to Book' : 'Book Package'}
                      </button>

                      <a
                        href={buildPackageWhatsappUrl(pkg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-3 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs font-medium hover:bg-emerald-600/30 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Part 2: Booking & Contact Section */}
        <div id="book" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4">
          {/* Left column: Studio Contact Details & Direct Action */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-6 sm:p-7 rounded-2xl bg-[#131317] border border-white/10 space-y-5">
              <div>
                <p className="text-xs font-medium text-[#E5A93C] mb-1">
                  Direct Studio Contact &amp; Booking Desk
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#FAF9F6]">
                  {studioInfo.name}
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-2 leading-relaxed">
                  Call or WhatsApp directly to confirm wedding dates for village, Mithila, or city
                  ceremonies. Transparent pricing from ₹15,000 to ₹45,000.
                </p>
              </div>

              <div className="space-y-4 pt-4 border-t border-white/10 text-xs">
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[#A1A1AA]">Mobile &amp; WhatsApp Number</p>
                    <a
                      href={directCallHref}
                      className="font-mono-tabular text-base font-semibold text-[#FAF9F6] hover:text-[#E5A93C]"
                    >
                      {studioInfo.phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[#A1A1AA]">Studio Email</p>
                    <a
                      href={`mailto:${studioInfo.email}`}
                      className="text-sm text-[#FAF9F6] hover:text-[#E5A93C]"
                    >
                      {studioInfo.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[#A1A1AA]">Studio Location</p>
                    <p className="text-sm font-medium text-[#FAF9F6]">{studioInfo.location}</p>
                    <p className="text-xs text-[#A1A1AA] mt-0.5">{studioInfo.city}</p>
                    {studioInfo.mapsLink && (
                      <a
                        href={studioInfo.mapsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block mt-1 text-[#E5A93C] hover:underline"
                      >
                        Open Location on Google Maps
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <a
                  href={directCallHref}
                  className="py-3 px-4 rounded-xl bg-[#E5A93C] text-[#09090B] font-semibold text-xs hover:bg-[#F0BA52] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Phone className="w-4 h-4" />
                  Call Now
                </a>

                <a
                  href={buildPackageWhatsappUrl(selectedPkg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-3 px-4 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 font-semibold text-xs hover:bg-emerald-600/30 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Now
                </a>
              </div>

              <p className="text-xs text-[#A1A1AA] pt-2 border-t border-white/10">
                {studioInfo.timings}
              </p>
            </div>
          </div>

          {/* Right column: Dual-Mode Online Booking + Quick Contact Form */}
          <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-[#131317] border border-white/10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <p className="text-xs text-[#E5A93C] font-medium">
                  {selectedPkg.name} · ₹{selectedPkg.fullPriceInr.toLocaleString('en-IN')}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#FAF9F6]">
                  Book Shoot or Request Callback
                </h3>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#09090B] border border-white/10 rounded-xl self-start">
                <button
                  type="button"
                  onClick={() => setFormTab('booking')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    formTab === 'booking'
                      ? 'bg-[#E5A93C] text-[#09090B]'
                      : 'text-[#A1A1AA] hover:text-[#FAF9F6]'
                  }`}
                >
                  Online Booking + Pay
                </button>
                <button
                  type="button"
                  onClick={() => setFormTab('inquiry')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    formTab === 'inquiry'
                      ? 'bg-[#E5A93C] text-[#09090B]'
                      : 'text-[#A1A1AA] hover:text-[#FAF9F6]'
                  }`}
                >
                  Contact / Inquiry Form
                </button>
              </div>
            </div>

            {formTab === 'booking' ? (
              <form onSubmit={handleBookingSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="booking-pkg"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Select Package *
                    </label>
                    <select
                      id="booking-pkg"
                      value={selectedPkg.id}
                      onChange={(e) => onSelectPackage(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] focus:outline-none focus:border-[#E5A93C]"
                    >
                      {packages.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — ₹{p.fullPriceInr.toLocaleString('en-IN')}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="booking-name"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Your Full Name *
                    </label>
                    <input
                      id="booking-name"
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="e.g. Rajesh Kumar"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="booking-phone"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      WhatsApp / Mobile Number *
                    </label>
                    <input
                      id="booking-phone"
                      type="tel"
                      required
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] font-mono-tabular placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="booking-date"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Wedding / Event Date *
                    </label>
                    <input
                      id="booking-date"
                      type="date"
                      required
                      min={todayStr}
                      value={shootDate}
                      onChange={(e) => setShootDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] font-mono-tabular focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="booking-slot"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Ceremony / Slot
                    </label>
                    <select
                      id="booking-slot"
                      value={shootSlot}
                      onChange={(e) => setShootSlot(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] focus:outline-none focus:border-[#E5A93C]"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="booking-venue"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Village / Town / Venue *
                    </label>
                    <input
                      id="booking-venue"
                      type="text"
                      required
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      placeholder="Village name, Banquet, or City"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="booking-email"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Email (Optional)
                    </label>
                    <input
                      id="booking-email"
                      type="email"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="booking-notes"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Rituals / Custom Notes
                    </label>
                    <input
                      id="booking-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Haldi, Mehndi, Drone, Album..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#D4D4D8] mb-2">
                    Payment Choice
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPaymentMode('advance')}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        paymentMode === 'advance'
                          ? 'bg-[#171510] border-[#E5A93C]'
                          : 'bg-[#09090B] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium text-[#FAF9F6]">Book with Advance</span>
                        <span className="font-mono-tabular text-[#E5A93C] font-semibold">
                          ₹{selectedPkg.advanceAmountInr.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <p className="text-xs text-[#A1A1AA]">
                        Lock wedding date now, pay rest on shoot day
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMode('full')}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        paymentMode === 'full'
                          ? 'bg-[#171510] border-[#E5A93C]'
                          : 'bg-[#09090B] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium text-[#FAF9F6]">Full Package Payment</span>
                        <span className="font-mono-tabular text-[#E5A93C] font-semibold">
                          ₹{selectedPkg.fullPriceInr.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <p className="text-xs text-[#A1A1AA]">Pay full package online in one step</p>
                    </button>
                  </div>
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3.5 py-2.5"
                  >
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#E5A93C] text-[#09090B] font-semibold text-sm hover:bg-[#F0BA52] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <CreditCard className="w-4 h-4" />
                  {submitting
                    ? 'Creating Payment Order...'
                    : `Pay ₹${payableAmount.toLocaleString('en-IN')} & Confirm Booking`}
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#A1A1AA]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#E5A93C]" />
                    UPI · QR · Cards · NetBanking
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#E5A93C]" />
                    Instant WhatsApp alert to {studioInfo.phone}
                  </span>
                </div>
              </form>
            ) : (
              <form onSubmit={handleInquirySubmit} className="space-y-4">
                <p className="text-xs text-[#A1A1AA]">
                  Have a question about village wedding dates or a custom ₹15,000–₹45,000 package?
                  Send your inquiry below or message us directly on WhatsApp.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="inq-name"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Your Name *
                    </label>
                    <input
                      id="inq-name"
                      type="text"
                      required
                      value={inqName}
                      onChange={(e) => setInqName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="inq-phone"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Mobile / WhatsApp Number *
                    </label>
                    <input
                      id="inq-phone"
                      type="tel"
                      required
                      value={inqPhone}
                      onChange={(e) => setInqPhone(e.target.value)}
                      placeholder="10-digit number"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] font-mono-tabular placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="inq-pkg"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Interested Package
                    </label>
                    <select
                      id="inq-pkg"
                      value={selectedPkg.id}
                      onChange={(e) => onSelectPackage(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] focus:outline-none focus:border-[#E5A93C]"
                    >
                      {packages.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — ₹{p.fullPriceInr.toLocaleString('en-IN')}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="inq-date"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Tentative Event Date
                    </label>
                    <input
                      id="inq-date"
                      type="date"
                      min={todayStr}
                      value={inqDate}
                      onChange={(e) => setInqDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] font-mono-tabular focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="inq-msg"
                    className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Message / Village &amp; Ceremony Details
                  </label>
                  <textarea
                    id="inq-msg"
                    rows={3}
                    value={inqMessage}
                    onChange={(e) => setInqMessage(e.target.value)}
                    placeholder="Write your village/city name, wedding date, and photography requirements..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93C]"
                  />
                </div>

                {inqError && (
                  <p role="alert" className="text-xs text-rose-400">
                    {inqError}
                  </p>
                )}

                {submittedInquiry && (
                  <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="w-4 h-4" />
                      Inquiry Received! We will call you back shortly on {submittedInquiry.phone}.
                    </div>
                    <a
                      href={submittedInquiry.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 text-[#09090B] font-semibold text-xs hover:bg-emerald-400"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Send This Inquiry on WhatsApp Now
                    </a>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={inqSubmitting}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#E5A93C] text-[#09090B] font-semibold text-sm hover:bg-[#F0BA52] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  {inqSubmitting ? 'Sending Inquiry...' : 'Submit Inquiry & Request Callback'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
