import React, { useEffect, useState } from 'react';
import { Lock, LogOut, MapPin, MessageCircle, Save, X } from 'lucide-react';
import type { BookingRecord, BookingWorkflowStatus, StudioInfo } from '../types';

interface StudioDeskModalProps {
  isOpen: boolean;
  studioInfo: StudioInfo;
  onClose: () => void;
  onStudioInfoUpdated: (info: StudioInfo) => void;
}

export const StudioDeskModal: React.FC<StudioDeskModalProps> = ({
  isOpen,
  studioInfo,
  onClose,
  onStudioInfoUpdated,
}) => {
  // Keep admin token strictly in React memory (never persisted in localStorage)
  const [adminToken, setAdminToken] = useState<string>('');
  const [configured, setConfigured] = useState<boolean>(true);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [inquiries, setInquiries] = useState<Array<{ id: string; name: string; phone: string; eventType: string; eventDate: string; message: string; whatsappUrl: string; createdAt: string }>>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);

  const [locationInput, setLocationInput] = useState(studioInfo.location);
  const [cityInput, setCityInput] = useState(studioInfo.city);
  const [timingsInput, setTimingsInput] = useState(studioInfo.timings);
  const [upiInput, setUpiInput] = useState(studioInfo.upiId);
  const [mapsLinkInput, setMapsLinkInput] = useState(studioInfo.mapsLink);
  const [settingsSaved, setSettingsSaved] = useState('');
  const [settingsError, setSettingsError] = useState('');

  useEffect(() => {
    setLocationInput(studioInfo.location);
    setCityInput(studioInfo.city);
    setTimingsInput(studioInfo.timings);
    setUpiInput(studioInfo.upiId);
    setMapsLinkInput(studioInfo.mapsLink);
  }, [studioInfo]);

  const [staticMode, setStaticMode] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    fetch('./api/admin/status')
      .then(async (r) => {
        const ct = r.headers.get('content-type') || '';
        if (!ct.includes('application/json')) {
          setStaticMode(true);
          return;
        }
        const d = (await r.json()) as { configured: boolean };
        setStaticMode(false);
        setConfigured(d.configured);
      })
      .catch(() => setStaticMode(true));
  }, [isOpen]);

  const fetchBookings = async (token: string) => {
    setLoadingBookings(true);
    try {
      const resp = await fetch('./api/admin/bookings', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.status === 401) {
        setAdminToken('');
        return;
      }
      const data = await resp.json();
      setBookings(data.bookings || []);
      setInquiries(data.inquiries || []);
    } finally {
      setLoadingBookings(false);
    }
  };

  if (!isOpen) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const endpoint = configured ? './api/admin/login' : './api/admin/claim';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const ct = resp.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        setStaticMode(true);
        return;
      }
      const data = await resp.json();
      if (!resp.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setAdminToken(data.token);
      setConfigured(true);
      setPasscode('');
      await fetchBookings(data.token);
    } catch {
      setAuthError('Network error during sign in.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleStatusChange = async (id: string, workflowStatus: BookingWorkflowStatus) => {
    const resp = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ workflowStatus }),
    });
    if (resp.ok) {
      const data = await resp.json();
      setBookings((prev) => prev.map((b) => (b.id === id ? data.booking : b)));
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSaved('');
    setSettingsError('');
    const resp = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        location: locationInput,
        city: cityInput,
        timings: timingsInput,
        upiId: upiInput,
        mapsLink: mapsLinkInput,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      setSettingsError(data.error || 'Could not update studio details.');
      return;
    }
    onStudioInfoUpdated(data.studioInfo as StudioInfo);
    setSettingsSaved('Studio location & UPI settings updated.');
  };

  const buildClientReplyWhatsapp = (b: BookingRecord) => {
    const digits = b.clientPhone.replace(/\D/g, '');
    const normalized = digits.length === 10 ? `91${digits}` : digits;
    const text = `Namaste ${b.clientName}, your booking ${b.bookingCode} with ${studioInfo.name} for ${b.packageName} on ${b.shootDate} (${b.shootSlot}) is ${b.workflowStatus}. Call us anytime at ${studioInfo.phone}.`;
    return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Studio Owner Desk"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="relative w-full max-w-4xl bg-[#111114] border border-white/15 rounded-2xl p-6 sm:p-8 my-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Studio Desk"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 text-[#FAF9F6] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {staticMode ? (
          <div className="max-w-lg mx-auto py-8 space-y-4 text-center">
            <div className="w-11 h-11 rounded-xl bg-[#E5A93C]/15 border border-[#E5A93C]/40 flex items-center justify-center text-[#E5A93C] mx-auto">
              <MessageCircle className="w-5 h-5" />
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#FAF9F6]">
              Static Hosting Mode Active
            </h3>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              This site is currently running on static hosting (such as GitHub Pages). Customer
              bookings, UPI QR payments, inquiries, and reviews work locally in the visitor&apos;s
              browser and send instant notifications directly to your WhatsApp ({studioInfo.phone}).
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-[#E5A93C] text-[#09090B] font-semibold text-xs hover:bg-[#F0BA52] cursor-pointer"
            >
              Close
            </button>
          </div>
        ) : !adminToken ? (
          <form onSubmit={handleAuthSubmit} className="max-w-md mx-auto py-6 space-y-5">
            <div className="w-11 h-11 rounded-xl bg-[#E5A93C]/15 border border-[#E5A93C]/40 flex items-center justify-center text-[#E5A93C]">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#FAF9F6]">
                {configured ? 'Studio Owner Desk' : 'Set Your Studio Desk Passcode'}
              </h3>
              <p className="text-xs text-[#A1A1AA] mt-1">
                {configured
                  ? 'Sign in to view bookings, manage payment statuses, and update your studio address.'
                  : 'First-run setup: create a secure owner passcode (6+ characters) to protect your bookings & studio address settings.'}
              </p>
            </div>

            <div>
              <label htmlFor="admin-passcode" className="block text-xs text-[#D4D4D8] mb-1.5">
                Owner Passcode
              </label>
              <input
                id="admin-passcode"
                type="password"
                required
                minLength={6}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter passcode"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] focus:outline-none focus:border-[#E5A93C]"
              />
            </div>

            {authError && <p className="text-xs text-rose-400">{authError}</p>}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl bg-[#E5A93C] text-[#09090B] font-semibold text-sm hover:bg-[#F0BA52] cursor-pointer"
            >
              {authLoading ? 'Verifying...' : configured ? 'Unlock Studio Desk' : 'Save Passcode & Enter'}
            </button>
          </form>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10 pr-10">
              <div>
                <p className="text-xs text-[#E5A93C] font-medium">Owner Control Panel</p>
                <h3 className="font-display text-2xl font-semibold text-[#FAF9F6]">
                  Bookings, Location &amp; UPI Settings
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAdminToken('')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/5 border border-white/15 text-xs text-[#D4D4D8] hover:text-[#FAF9F6] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Lock Desk
              </button>
            </div>

            {/* Studio Location & UPI Form */}
            <form
              onSubmit={handleSaveSettings}
              className="p-5 rounded-2xl bg-[#09090B] border border-white/10 space-y-4"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#FAF9F6]">
                <MapPin className="w-4 h-4 text-[#E5A93C]" />
                Update Studio Location, Hours &amp; UPI ID
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Street / Market Address</label>
                  <input
                    type="text"
                    value={locationInput}
                    onChange={(e) => setLocationInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#131317] border border-white/15 text-xs text-[#FAF9F6]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">City, State &amp; PIN</label>
                  <input
                    type="text"
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#131317] border border-white/15 text-xs text-[#FAF9F6]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">UPI ID for Payments</label>
                  <input
                    type="text"
                    value={upiInput}
                    onChange={(e) => setUpiInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#131317] border border-white/15 text-xs text-[#FAF9F6] font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">Google Maps Link (https://...)</label>
                  <input
                    type="url"
                    value={mapsLinkInput}
                    onChange={(e) => setMapsLinkInput(e.target.value)}
                    placeholder="https://maps.google.com/..."
                    className="w-full px-3 py-2 rounded-lg bg-[#131317] border border-white/15 text-xs text-[#FAF9F6]"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E5A93C] text-[#09090B] font-semibold text-xs hover:bg-[#F0BA52] cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Studio Details
                </button>
                {settingsSaved && <span className="text-xs text-emerald-400">{settingsSaved}</span>}
                {settingsError && <span className="text-xs text-rose-400">{settingsError}</span>}
              </div>
            </form>

            {/* Bookings Table / List */}
            <div>
              <h4 className="text-sm font-semibold text-[#FAF9F6] mb-3">
                Client Shoot Bookings ({bookings.length})
              </h4>
              {loadingBookings ? (
                <p className="text-xs text-[#A1A1AA]">Loading bookings...</p>
              ) : bookings.length === 0 ? (
                <p className="text-xs text-[#A1A1AA] p-5 rounded-xl bg-[#09090B] border border-white/10">
                  No bookings yet. New customer bookings and payment receipts will appear here immediately.
                </p>
              ) : (
                <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                  {bookings.map((b) => (
                    <div
                      key={b.id}
                      className="p-4 rounded-xl bg-[#09090B] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-tabular font-semibold text-[#E5A93C]">
                            {b.bookingCode}
                          </span>
                          <span className="text-[#FAF9F6] font-semibold">{b.clientName}</span>
                          <span className="text-[#A1A1AA] font-mono-tabular">{b.clientPhone}</span>
                        </div>
                        <p className="text-[#D4D4D8]">
                          {b.packageName} · {b.shootDate} · {b.venue}
                        </p>
                        <p className="text-[#A1A1AA] font-mono-tabular">
                          Paid: ₹{b.amountPaidInr.toLocaleString('en-IN')} / ₹
                          {b.totalPackageInr.toLocaleString('en-IN')} ({b.paymentMethod || 'Pending'})
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          aria-label={`Status for ${b.bookingCode}`}
                          value={b.workflowStatus}
                          onChange={(e) =>
                            void handleStatusChange(
                              b.id,
                              e.target.value as BookingWorkflowStatus
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-[#131317] border border-white/15 text-xs text-[#FAF9F6]"
                        >
                          <option value="Confirmed">Confirmed</option>
                          <option value="Pending Payment">Pending Payment</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>

                        <a
                          href={buildClientReplyWhatsapp(b)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs hover:bg-emerald-500/25"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Reply
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Contact & Callback Inquiries */}
            <div>
              <h4 className="text-sm font-semibold text-[#FAF9F6] mb-3">
                Contact &amp; Callback Inquiries ({inquiries.length})
              </h4>
              {inquiries.length === 0 ? (
                <p className="text-xs text-[#A1A1AA] p-4 rounded-xl bg-[#09090B] border border-white/10">
                  No callback inquiries yet. Requests submitted via the Contact / Inquiry tab appear here.
                </p>
              ) : (
                <div className="space-y-3 max-h-[240px] overflow-y-auto pr-1">
                  {inquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="p-4 rounded-xl bg-[#09090B] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[#FAF9F6] font-semibold">{inq.name}</span>
                          <span className="text-[#E5A93C] font-mono-tabular">{inq.phone}</span>
                        </div>
                        <p className="text-[#D4D4D8]">
                          {inq.eventType} · Date: {inq.eventDate}
                        </p>
                        {inq.message && <p className="text-[#A1A1AA]">{inq.message}</p>}
                      </div>

                      <a
                        href={`https://wa.me/${inq.phone.replace(/\D/g, '').length === 10 ? `91${inq.phone.replace(/\D/g, '')}` : inq.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Namaste ${inq.name}, thank you for contacting ${studioInfo.name} regarding ${inq.eventType}.`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs hover:bg-emerald-500/25 shrink-0"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp Reply
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
