import { DEFAULT_STUDIO_INFO, SHOOT_PACKAGES } from '../data/studioData';
import type {
  BookingRecord,
  ContactInquiry,
  CreateOrderResponse,
  CustomerReview,
  StudioInfo,
} from '../types';

export const SEED_REVIEWS: CustomerReview[] = [
  {
    id: 'rev-1',
    clientName: 'Ananya & Vikram Jha',
    eventType: 'Premium Package (₹30,000)',
    city: 'Darbhanga · Village Wedding',
    rating: 5,
    comment:
      'Raj Photo & Videography Studio covered our traditional Mithila village wedding so beautifully. Drone shots over our pandal, candid Haldi photos, and our wedding album came out outstanding within our ₹30,000 budget.',
    createdAt: '2026-11-18T11:30:00.000Z',
    verifiedBooking: true,
  },
  {
    id: 'rev-2',
    clientName: 'Rohan Kumar',
    eventType: 'Standard Package (₹25,000)',
    city: 'Samastipur',
    rating: 5,
    comment:
      'Very affordable pricing and punctual team. We booked the ₹25,000 Standard Package online, paid the advance via UPI, and got instant confirmation on WhatsApp (+91 70913 26404). Highly recommended for village & town weddings.',
    createdAt: '2026-11-04T16:15:00.000Z',
    verifiedBooking: true,
  },
  {
    id: 'rev-3',
    clientName: 'Priya & Santosh Thakur',
    eventType: 'Luxury Package (₹35,000)',
    city: 'Madhubani',
    rating: 5,
    comment:
      'From Mehndi and Mandap pheras to our pre-wedding shoot and cinematic wedding film, every ritual was captured with respect and natural colors. Best budget-friendly wedding studio.',
    createdAt: '2026-10-22T09:45:00.000Z',
    verifiedBooking: true,
  },
];

const LOCAL_BOOKINGS_KEY = 'raj_studio_local_bookings_v1';
const LOCAL_REVIEWS_KEY = 'raj_studio_reviews_v1';
const LOCAL_INQUIRIES_KEY = 'raj_studio_inquiries_v1';
const LOCAL_STUDIO_KEY = 'raj_studio_info_v1';

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function buildClientWhatsAppUrl(studio: StudioInfo, booking: BookingRecord): string {
  const paidLabel =
    booking.paymentStatus === 'paid'
      ? `PAID ₹${booking.amountPaidInr.toLocaleString('en-IN')} (${booking.paymentMethod} · Ref: ${booking.paymentReference})`
      : `Pending ₹${booking.amountDueInr.toLocaleString('en-IN')}`;
  const msg = [
    `*New Shoot Booking — ${studio.name}*`,
    `Booking ID: ${booking.bookingCode}`,
    `Client: ${booking.clientName}`,
    `Phone: ${booking.clientPhone}`,
    `Package: ${booking.packageName}`,
    `Date & Slot: ${booking.shootDate} (${booking.shootSlot})`,
    `Venue: ${booking.venue}`,
    `Payment: ${paidLabel}`,
    booking.notes ? `Notes: ${booking.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  const digits = (studio.whatsappDigits || '917091326404').replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

async function tryApiJson<T>(url: string, options?: RequestInit): Promise<{ ok: true; data: T } | { ok: false; status: number; error?: string; networkOrStatic: boolean }> {
  try {
    const resp = await fetch(url, options);
    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false, status: resp.status, networkOrStatic: true };
    }
    const data = (await resp.json()) as T & { error?: string };
    if (!resp.ok) {
      return { ok: false, status: resp.status, error: data.error, networkOrStatic: false };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, status: 0, networkOrStatic: true };
  }
}

export async function fetchStudioAndReviews(): Promise<{
  studioInfo: StudioInfo;
  packages: typeof SHOOT_PACKAGES;
  reviews: CustomerReview[];
}> {
  const cachedStudio = readJsonStorage<StudioInfo>(LOCAL_STUDIO_KEY, DEFAULT_STUDIO_INFO);
  const cachedReviews = readJsonStorage<CustomerReview[]>(LOCAL_REVIEWS_KEY, SEED_REVIEWS);

  const [studioRes, reviewsRes] = await Promise.all([
    tryApiJson<{ studioInfo?: StudioInfo; packages?: typeof SHOOT_PACKAGES }>('./api/studio'),
    tryApiJson<{ reviews?: CustomerReview[] }>('./api/reviews'),
  ]);

  const studioInfo =
    studioRes.ok && studioRes.data.studioInfo
      ? studioRes.data.studioInfo
      : cachedStudio;
  const packages =
    studioRes.ok && Array.isArray(studioRes.data.packages) && studioRes.data.packages.length > 0
      ? studioRes.data.packages
      : SHOOT_PACKAGES;
  const reviews =
    reviewsRes.ok && Array.isArray(reviewsRes.data.reviews) && reviewsRes.data.reviews.length > 0
      ? reviewsRes.data.reviews
      : cachedReviews.length > 0
        ? cachedReviews
        : SEED_REVIEWS;

  writeJsonStorage(LOCAL_STUDIO_KEY, studioInfo);
  writeJsonStorage(LOCAL_REVIEWS_KEY, reviews);

  return { studioInfo, packages, reviews };
}

export async function createBookingOrderApi(payload: {
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  packageId: string;
  shootDate: string;
  shootSlot: string;
  venue: string;
  notes: string;
  paymentMode: 'advance' | 'full';
}): Promise<CreateOrderResponse> {
  const apiRes = await tryApiJson<CreateOrderResponse>('./api/payments/create-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (apiRes.ok) {
    return apiRes.data;
  }
  if (!apiRes.networkOrStatic) {
    throw new Error(apiRes.error || 'Could not initialize booking order.');
  }

  // Static-host fallback (GitHub Pages)
  const pkg = SHOOT_PACKAGES.find((p) => p.id === payload.packageId);
  if (!pkg) throw new Error('Selected shoot package is invalid.');

  const studio = readJsonStorage<StudioInfo>(LOCAL_STUDIO_KEY, DEFAULT_STUDIO_INFO);
  const amountInr = payload.paymentMode === 'full' ? pkg.fullPriceInr : pkg.advanceAmountInr;
  const bookingCode = `RP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const orderId = `order_raj_${Math.random().toString(36).slice(2, 12)}`;
  const formattedPhone =
    payload.clientPhone.length === 10 ? `+91 ${payload.clientPhone}` : `+${payload.clientPhone}`;

  const booking: BookingRecord = {
    id: `bkg-${Date.now().toString(36)}`,
    bookingCode,
    clientName: payload.clientName,
    clientPhone: formattedPhone,
    clientEmail: payload.clientEmail,
    packageId: pkg.id,
    packageName: pkg.name,
    shootDate: payload.shootDate,
    shootSlot: payload.shootSlot,
    venue: payload.venue,
    notes: payload.notes,
    paymentMode: payload.paymentMode,
    totalPackageInr: pkg.fullPriceInr,
    amountDueInr: amountInr,
    amountPaidInr: 0,
    paymentStatus: 'pending',
    paymentMethod: '',
    paymentReference: '',
    orderId,
    gatewayProvider: 'studio-upi',
    workflowStatus: 'Pending Payment',
    whatsappApiDispatched: false,
    whatsappNotificationUrl: '',
    createdAt: new Date().toISOString(),
  };
  booking.whatsappNotificationUrl = buildClientWhatsAppUrl(studio, booking);

  const existing = readJsonStorage<BookingRecord[]>(LOCAL_BOOKINGS_KEY, []);
  writeJsonStorage(LOCAL_BOOKINGS_KEY, [booking, ...existing].slice(0, 50));

  const upiId = studio.upiId || '7091326404@upi';
  const upiIntentUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    studio.name
  )}&am=${amountInr}&cu=INR&tn=${encodeURIComponent(`Booking ${bookingCode} - ${pkg.name}`)}`;

  return {
    booking,
    order: {
      id: orderId,
      amountPaise: amountInr * 100,
      amountInr,
      currency: 'INR',
      provider: 'studio-upi',
      upiIntentUri,
      upiId,
      merchantName: studio.name,
    },
  };
}

export async function verifyBookingPaymentApi(payload: {
  bookingId: string;
  orderId: string;
  paymentMethod: string;
  paymentReference?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}): Promise<BookingRecord> {
  const apiRes = await tryApiJson<{ booking: BookingRecord }>('./api/payments/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (apiRes.ok) {
    return apiRes.data.booking;
  }
  if (!apiRes.networkOrStatic) {
    throw new Error(apiRes.error || 'Payment verification failed.');
  }

  // Static-host fallback (GitHub Pages)
  const studio = readJsonStorage<StudioInfo>(LOCAL_STUDIO_KEY, DEFAULT_STUDIO_INFO);
  const existing = readJsonStorage<BookingRecord[]>(LOCAL_BOOKINGS_KEY, []);
  const idx = existing.findIndex(
    (b) => b.id === payload.bookingId && b.orderId === payload.orderId
  );
  if (idx === -1) throw new Error('Booking order not found.');

  const booking = { ...existing[idx] };
  booking.paymentReference =
    payload.paymentReference && payload.paymentReference.length >= 6
      ? payload.paymentReference
      : `TXN${Math.floor(10000000 + Math.random() * 89999999)}`;
  booking.paymentMethod = payload.paymentMethod || 'UPI Instant Pay';
  booking.paymentStatus = 'paid';
  booking.amountPaidInr = booking.amountDueInr;
  booking.workflowStatus = 'Confirmed';
  booking.whatsappNotificationUrl = buildClientWhatsAppUrl(studio, booking);

  existing[idx] = booking;
  writeJsonStorage(LOCAL_BOOKINGS_KEY, existing);
  return booking;
}

export async function lookupBookingApi(
  bookingCode: string,
  phoneLast4: string
): Promise<BookingRecord> {
  const apiRes = await tryApiJson<{ booking: BookingRecord }>('./api/bookings/lookup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bookingCode, phoneLast4 }),
  });

  if (apiRes.ok) {
    return apiRes.data.booking;
  }
  if (!apiRes.networkOrStatic) {
    throw new Error(apiRes.error || 'Booking not found.');
  }

  const existing = readJsonStorage<BookingRecord[]>(LOCAL_BOOKINGS_KEY, []);
  const match = existing.find(
    (b) =>
      b.bookingCode.toUpperCase() === bookingCode.toUpperCase() &&
      b.clientPhone.replace(/\D/g, '').endsWith(phoneLast4)
  );
  if (!match) {
    throw new Error('No booking found matching that Booking ID and phone digits.');
  }
  return match;
}

export async function submitInquiryApi(payload: {
  name: string;
  phone: string;
  eventType: string;
  eventDate: string;
  message: string;
}): Promise<ContactInquiry> {
  const apiRes = await tryApiJson<{ inquiry: ContactInquiry }>('./api/inquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (apiRes.ok) {
    return apiRes.data.inquiry;
  }
  if (!apiRes.networkOrStatic) {
    throw new Error(apiRes.error || 'Could not submit inquiry.');
  }

  const studio = readJsonStorage<StudioInfo>(LOCAL_STUDIO_KEY, DEFAULT_STUDIO_INFO);
  const formattedPhone =
    payload.phone.length === 10 ? `+91 ${payload.phone}` : `+${payload.phone}`;
  const digits = (studio.whatsappDigits || '917091326404').replace(/\D/g, '');
  const waText = [
    `*Shoot Inquiry — ${studio.name}*`,
    `Name: ${payload.name}`,
    `Phone: ${formattedPhone}`,
    `Package/Interest: ${payload.eventType}`,
    `Event Date: ${payload.eventDate}`,
    payload.message ? `Details: ${payload.message}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const inquiry: ContactInquiry = {
    id: `inq-${Date.now().toString(36)}`,
    name: payload.name,
    phone: formattedPhone,
    eventType: payload.eventType,
    eventDate: payload.eventDate,
    message: payload.message,
    whatsappUrl: `https://wa.me/${digits}?text=${encodeURIComponent(waText)}`,
    createdAt: new Date().toISOString(),
  };

  const existing = readJsonStorage<ContactInquiry[]>(LOCAL_INQUIRIES_KEY, []);
  writeJsonStorage(LOCAL_INQUIRIES_KEY, [inquiry, ...existing].slice(0, 50));
  return inquiry;
}

export async function submitReviewApi(payload: {
  clientName: string;
  eventType: string;
  city: string;
  rating: number;
  comment: string;
}): Promise<CustomerReview> {
  const apiRes = await tryApiJson<{ review: CustomerReview }>('./api/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (apiRes.ok) {
    return apiRes.data.review;
  }
  if (!apiRes.networkOrStatic) {
    throw new Error(apiRes.error || 'Could not submit review.');
  }

  const newReview: CustomerReview = {
    id: `rev-${Date.now().toString(36)}`,
    clientName: payload.clientName,
    eventType: payload.eventType,
    city: payload.city || 'Verified Client',
    rating: payload.rating,
    comment: payload.comment,
    createdAt: new Date().toISOString(),
    verifiedBooking: false,
  };

  const existing = readJsonStorage<CustomerReview[]>(LOCAL_REVIEWS_KEY, SEED_REVIEWS);
  writeJsonStorage(LOCAL_REVIEWS_KEY, [newReview, ...existing].slice(0, 100));
  return newReview;
}
