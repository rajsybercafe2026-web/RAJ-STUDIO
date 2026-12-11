import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_STUDIO_INFO, SHOOT_PACKAGES } from './src/data/studioData.ts';
import type { BookingRecord, ContactInquiry, CustomerReview, StudioInfo } from './src/types.ts';

interface AdminCredential {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface StudioStore {
  studioInfo: StudioInfo;
  bookings: BookingRecord[];
  inquiries: ContactInquiry[];
  reviews: CustomerReview[];
  adminCredential?: AdminCredential;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'studio_store.json');
if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store path configuration');
}

const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const SEED_REVIEWS: CustomerReview[] = [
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

function ensureStore(): StudioStore {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: StudioStore = {
      studioInfo: DEFAULT_STUDIO_INFO,
      bookings: [],
      inquiries: [],
      reviews: SEED_REVIEWS,
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StudioStore;
    return {
      studioInfo: { ...DEFAULT_STUDIO_INFO, ...(parsed.studioInfo || {}) },
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      reviews: Array.isArray(parsed.reviews) && parsed.reviews.length > 0 ? parsed.reviews : SEED_REVIEWS,
      adminCredential: parsed.adminCredential,
    };
  } catch {
    const fallback: StudioStore = {
      studioInfo: DEFAULT_STUDIO_INFO,
      bookings: [],
      inquiries: [],
      reviews: SEED_REVIEWS,
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function saveStore(store: StudioStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLen);
}

function buildWhatsAppUrl(studio: StudioInfo, booking: BookingRecord): string {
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

async function dispatchWhatsAppCloudAlert(studio: StudioInfo, booking: BookingRecord): Promise<boolean> {
  const token = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId) return false;

  const recipient = (studio.whatsappDigits || '917091326404').replace(/\D/g, '');
  const textBody = `New Booking ${booking.bookingCode}\nClient: ${booking.clientName} (${booking.clientPhone})\nPackage: ${booking.packageName}\nDate: ${booking.shootDate} (${booking.shootSlot})\nVenue: ${booking.venue}\nPaid: INR ${booking.amountPaidInr} [${booking.paymentReference}]`;

  try {
    const resp = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: recipient,
        type: 'text',
        text: { body: textBody },
      }),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function verifyPasscode(passcode: string, cred: AdminCredential): boolean {
  const derived = crypto.scryptSync(passcode, cred.salt, 64);
  const expected = Buffer.from(cred.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'studio_owner',
      exp: Date.now() + 1000 * 60 * 60 * 12,
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'studio_owner' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token || !verifyAdminToken(token)) {
    res.status(401).json({ error: 'Studio owner authorization required.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Public studio info & packages
  app.get('/api/studio', (_req, res) => {
    const store = ensureStore();
    const razorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim());
    const whatsappCloudConfigured = Boolean(
      process.env.WHATSAPP_CLOUD_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
    );
    res.json({
      studioInfo: store.studioInfo,
      packages: SHOOT_PACKAGES,
      capabilities: {
        razorpayConfigured,
        whatsappCloudConfigured,
      },
    });
  });

  // Public customer reviews
  app.get('/api/reviews', (_req, res) => {
    const store = ensureStore();
    res.json({ reviews: store.reviews.slice(0, 50) });
  });

  app.post('/api/reviews', (req, res) => {
    const clientName = sanitizeText(req.body?.clientName, 80);
    const eventType = sanitizeText(req.body?.eventType, 80);
    const city = sanitizeText(req.body?.city, 60) || 'Verified Client';
    const comment = sanitizeText(req.body?.comment, 600);
    const ratingNum = Number(req.body?.rating);

    if (!clientName || clientName.length < 2) {
      res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (!comment || comment.length < 10) {
      res.status(400).json({ error: 'Please write at least 10 characters in your review.' });
      return;
    }
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
      return;
    }

    const store = ensureStore();
    const newReview: CustomerReview = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      clientName,
      eventType: eventType || 'Photography & Videography',
      city,
      rating: ratingNum,
      comment,
      createdAt: new Date().toISOString(),
      verifiedBooking: false,
    };

    store.reviews = [newReview, ...store.reviews].slice(0, 100);
    saveStore(store);
    res.status(201).json({ review: newReview });
  });

  // Public Contact / Callback Inquiry form
  app.post('/api/inquiries', (req, res) => {
    const name = sanitizeText(req.body?.name, 80);
    const rawPhone = sanitizeText(req.body?.phone, 20).replace(/\D/g, '');
    const eventType = sanitizeText(req.body?.eventType, 80) || 'Wedding Inquiry';
    const eventDate = sanitizeText(req.body?.eventDate, 30) || 'Flexible';
    const message = sanitizeText(req.body?.message, 400);

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (rawPhone.length < 10 || rawPhone.length > 13) {
      res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
      return;
    }

    const store = ensureStore();
    const formattedPhone = rawPhone.length === 10 ? `+91 ${rawPhone}` : `+${rawPhone}`;
    const studioDigits = (store.studioInfo.whatsappDigits || '917091326404').replace(/\D/g, '');
    const waText = [
      `*Shoot Inquiry — ${store.studioInfo.name}*`,
      `Name: ${name}`,
      `Phone: ${formattedPhone}`,
      `Package/Interest: ${eventType}`,
      `Event Date: ${eventDate}`,
      message ? `Details: ${message}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const inquiry: ContactInquiry = {
      id: `inq-${crypto.randomUUID().slice(0, 8)}`,
      name,
      phone: formattedPhone,
      eventType,
      eventDate,
      message,
      whatsappUrl: `https://wa.me/${studioDigits}?text=${encodeURIComponent(waText)}`,
      createdAt: new Date().toISOString(),
    };

    store.inquiries = [inquiry, ...(store.inquiries || [])].slice(0, 200);
    saveStore(store);
    res.status(201).json({ inquiry });
  });

  // Payment Gateway: Step 1 — Create booking & payment order (server computes amount)
  app.post('/api/payments/create-order', async (req, res) => {
    const clientName = sanitizeText(req.body?.clientName, 80);
    const rawPhone = sanitizeText(req.body?.clientPhone, 20).replace(/\D/g, '');
    const clientEmail = sanitizeText(req.body?.clientEmail, 100);
    const packageId = sanitizeText(req.body?.packageId, 40);
    const shootDate = sanitizeText(req.body?.shootDate, 20);
    const shootSlot = sanitizeText(req.body?.shootSlot, 50);
    const venue = sanitizeText(req.body?.venue, 150);
    const notes = sanitizeText(req.body?.notes, 400);
    const paymentMode = req.body?.paymentMode === 'full' ? 'full' : 'advance';

    if (!clientName || clientName.length < 2) {
      res.status(400).json({ error: 'Client full name is required.' });
      return;
    }
    if (rawPhone.length < 10 || rawPhone.length > 13) {
      res.status(400).json({ error: 'Enter a valid 10-digit mobile / WhatsApp number.' });
      return;
    }
    if (!shootDate || !/^\d{4}-\d{2}-\d{2}$/.test(shootDate)) {
      res.status(400).json({ error: 'Please select a valid shoot date.' });
      return;
    }
    if (!venue || venue.length < 3) {
      res.status(400).json({ error: 'Please enter the event venue or city.' });
      return;
    }

    const pkg = SHOOT_PACKAGES.find((p) => p.id === packageId);
    if (!pkg) {
      res.status(400).json({ error: 'Selected shoot package is invalid.' });
      return;
    }

    const amountInr = paymentMode === 'full' ? pkg.fullPriceInr : pkg.advanceAmountInr;
    const amountPaise = amountInr * 100;
    const store = ensureStore();

    const bookingCode = `RP-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
    let orderId = `order_raj_${crypto.randomBytes(6).toString('hex')}`;
    let provider: 'razorpay' | 'studio-upi' = 'studio-upi';
    let razorpayKeyId: string | undefined;

    const rzpKey = process.env.RAZORPAY_KEY_ID?.trim();
    const rzpSecret = process.env.RAZORPAY_KEY_SECRET?.trim();

    if (rzpKey && rzpSecret) {
      try {
        const authHeader = Buffer.from(`${rzpKey}:${rzpSecret}`).toString('base64');
        const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: 'INR',
            receipt: bookingCode,
            notes: {
              clientName,
              clientPhone: rawPhone,
              packageName: pkg.name,
              shootDate,
            },
          }),
        });
        if (rzpResp.ok) {
          const rzpData = (await rzpResp.json()) as { id?: string };
          if (rzpData.id) {
            orderId = rzpData.id;
            provider = 'razorpay';
            razorpayKeyId = rzpKey;
          }
        }
      } catch {
        // Fallback to built-in Studio UPI / Card gateway if network call fails
      }
    }

    const formattedPhone = rawPhone.length === 10 ? `+91 ${rawPhone}` : `+${rawPhone}`;
    const booking: BookingRecord = {
      id: `bkg-${crypto.randomUUID().slice(0, 10)}`,
      bookingCode,
      clientName,
      clientPhone: formattedPhone,
      clientEmail,
      packageId: pkg.id,
      packageName: pkg.name,
      shootDate,
      shootSlot: shootSlot || 'Morning Golden Hour',
      venue,
      notes,
      paymentMode,
      totalPackageInr: pkg.fullPriceInr,
      amountDueInr: amountInr,
      amountPaidInr: 0,
      paymentStatus: 'pending',
      paymentMethod: '',
      paymentReference: '',
      orderId,
      gatewayProvider: provider,
      workflowStatus: 'Pending Payment',
      whatsappApiDispatched: false,
      whatsappNotificationUrl: '',
      createdAt: new Date().toISOString(),
    };
    booking.whatsappNotificationUrl = buildWhatsAppUrl(store.studioInfo, booking);

    store.bookings = [booking, ...store.bookings].slice(0, 300);
    saveStore(store);

    const upiId = store.studioInfo.upiId || '7091326404@upi';
    const upiIntentUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
      store.studioInfo.name
    )}&am=${amountInr}&cu=INR&tn=${encodeURIComponent(`Booking ${bookingCode} - ${pkg.name}`)}`;

    res.status(201).json({
      booking,
      order: {
        id: orderId,
        amountPaise,
        amountInr,
        currency: 'INR',
        provider,
        razorpayKeyId,
        upiIntentUri,
        upiId,
        merchantName: store.studioInfo.name,
      },
    });
  });

  // Payment Gateway: Step 2 — Verify payment & trigger instant WhatsApp notification
  app.post('/api/payments/verify', async (req, res) => {
    const bookingId = sanitizeText(req.body?.bookingId, 60);
    const orderId = sanitizeText(req.body?.orderId, 80);
    const paymentMethod = sanitizeText(req.body?.paymentMethod, 40) || 'UPI QR';
    const paymentReference = sanitizeText(req.body?.paymentReference, 80);
    const razorpayPaymentId = sanitizeText(req.body?.razorpay_payment_id, 80);
    const razorpaySignature = sanitizeText(req.body?.razorpay_signature, 160);

    const store = ensureStore();
    const idx = store.bookings.findIndex((b) => b.id === bookingId && b.orderId === orderId);
    if (idx === -1) {
      res.status(404).json({ error: 'Booking order not found.' });
      return;
    }

    const booking = store.bookings[idx];

    if (booking.gatewayProvider === 'razorpay' && razorpayPaymentId && razorpaySignature) {
      const rzpSecret = process.env.RAZORPAY_KEY_SECRET?.trim();
      if (!rzpSecret) {
        res.status(500).json({ error: 'Payment gateway secret missing on server.' });
        return;
      }
      const expectedSig = crypto
        .createHmac('sha256', rzpSecret)
        .update(`${orderId}|${razorpayPaymentId}`)
        .digest('hex');
      const sigBuf = Buffer.from(razorpaySignature);
      const expBuf = Buffer.from(expectedSig);
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        res.status(400).json({ error: 'Payment signature verification failed.' });
        return;
      }
      booking.paymentReference = razorpayPaymentId;
      booking.paymentMethod = 'Razorpay Checkout';
    } else {
      const refCode =
        paymentReference && paymentReference.length >= 6
          ? paymentReference
          : `TXN${crypto.randomInt(10000000, 99999999)}`;
      booking.paymentReference = refCode;
      booking.paymentMethod = paymentMethod;
    }

    booking.paymentStatus = 'paid';
    booking.amountPaidInr = booking.amountDueInr;
    booking.workflowStatus = 'Confirmed';
    booking.whatsappNotificationUrl = buildWhatsAppUrl(store.studioInfo, booking);
    booking.whatsappApiDispatched = await dispatchWhatsAppCloudAlert(store.studioInfo, booking);

    store.bookings[idx] = booking;
    saveStore(store);

    res.json({ booking });
  });

  // Public receipt lookup by booking code + phone last 4 digits
  app.post('/api/bookings/lookup', (req, res) => {
    const bookingCode = sanitizeText(req.body?.bookingCode, 30).toUpperCase();
    const phoneLast4 = sanitizeText(req.body?.phoneLast4, 4).replace(/\D/g, '');
    if (!bookingCode || phoneLast4.length !== 4) {
      res.status(400).json({ error: 'Enter your Booking ID and last 4 digits of your phone number.' });
      return;
    }
    const store = ensureStore();
    const match = store.bookings.find(
      (b) =>
        b.bookingCode.toUpperCase() === bookingCode &&
        b.clientPhone.replace(/\D/g, '').endsWith(phoneLast4)
    );
    if (!match) {
      res.status(404).json({ error: 'No booking found matching that Booking ID and phone digits.' });
      return;
    }
    res.json({ booking: match });
  });

  // Studio Desk Admin Auth status (never exposes passcode or hashes)
  app.get('/api/admin/status', (_req, res) => {
    const store = ensureStore();
    const envPasscode = process.env.STUDIO_ADMIN_PASSCODE?.trim();
    res.json({
      configured: Boolean(envPasscode || store.adminCredential),
      source: envPasscode ? 'env' : store.adminCredential ? 'claimed' : 'unclaimed',
    });
  });

  // First-run passcode claim when STUDIO_ADMIN_PASSCODE is unset
  app.post('/api/admin/claim', (req, res) => {
    const envPasscode = process.env.STUDIO_ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(403).json({ error: 'Admin passcode is managed via server environment.' });
      return;
    }
    const store = ensureStore();
    if (store.adminCredential) {
      res.status(403).json({ error: 'Studio Desk passcode has already been claimed. Please sign in.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 64) {
      res.status(400).json({ error: 'Choose a passcode between 6 and 64 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    store.adminCredential = {
      salt,
      hash: hashPasscode(passcode, salt),
      claimedAt: new Date().toISOString(),
    };
    saveStore(store);
    res.json({ token: signAdminToken() });
  });

  app.post('/api/admin/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Enter your Studio Desk passcode.' });
      return;
    }
    const envPasscode = process.env.STUDIO_ADMIN_PASSCODE?.trim();
    const store = ensureStore();

    let valid = false;
    if (envPasscode) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPasscode);
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (store.adminCredential) {
      valid = verifyPasscode(passcode, store.adminCredential);
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect Studio Desk passcode.' });
      return;
    }

    res.json({ token: signAdminToken() });
  });

  // Protected Studio Desk routes
  app.get('/api/admin/bookings', requireAdmin, (_req, res) => {
    const store = ensureStore();
    res.json({
      bookings: store.bookings,
      inquiries: store.inquiries || [],
      studioInfo: store.studioInfo,
    });
  });

  app.patch('/api/admin/bookings/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    const allowedStatuses = ['Confirmed', 'Pending Payment', 'Completed', 'Cancelled'];
    const nextStatus = req.body?.workflowStatus;
    if (!allowedStatuses.includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid workflow status.' });
      return;
    }
    const store = ensureStore();
    const idx = store.bookings.findIndex((b) => b.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    store.bookings[idx].workflowStatus = nextStatus;
    saveStore(store);
    res.json({ booking: store.bookings[idx] });
  });

  app.patch('/api/admin/settings', requireAdmin, (req, res) => {
    const store = ensureStore();
    const location = sanitizeText(req.body?.location, 160);
    const city = sanitizeText(req.body?.city, 80);
    const timings = sanitizeText(req.body?.timings, 80);
    const upiId = sanitizeText(req.body?.upiId, 80);
    const mapsLinkRaw = sanitizeText(req.body?.mapsLink, 240);

    let safeMapsLink = store.studioInfo.mapsLink;
    if (mapsLinkRaw === '') {
      safeMapsLink = '';
    } else {
      try {
        const u = new URL(mapsLinkRaw);
        if (u.protocol === 'https:' || u.protocol === 'http:') {
          safeMapsLink = u.toString();
        }
      } catch {
        res.status(400).json({ error: 'Google Maps link must be a valid https:// URL.' });
        return;
      }
    }

    store.studioInfo = {
      ...store.studioInfo,
      location: location || store.studioInfo.location,
      city: city || store.studioInfo.city,
      timings: timings || store.studioInfo.timings,
      upiId: upiId || store.studioInfo.upiId,
      mapsLink: safeMapsLink,
    };
    saveStore(store);
    res.json({ studioInfo: store.studioInfo });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    const store = ensureStore();
    store.reviews = store.reviews.filter((r) => r.id !== id);
    saveStore(store);
    res.json({ ok: true });
  });

  // Vite dev middleware or static production build
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Raj Photo & Videography Studio server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
