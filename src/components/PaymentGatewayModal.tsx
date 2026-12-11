import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Building2,
  CheckCircle2,
  Copy,
  CreditCard,
  Lock,
  MessageCircle,
  Printer,
  QrCode,
  Smartphone,
  X,
} from 'lucide-react';
import type { BookingRecord, CreateOrderResponse, StudioInfo } from '../types';
import { StudioLogo } from './StudioLogo';

interface PaymentGatewayModalProps {
  orderData: CreateOrderResponse | null;
  confirmedBooking: BookingRecord | null;
  studioInfo: StudioInfo;
  onClose: () => void;
  onPaymentVerified: (booking: BookingRecord) => void;
}

type PaymentTab = 'upi' | 'card' | 'netbanking';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export const PaymentGatewayModal: React.FC<PaymentGatewayModalProps> = ({
  orderData,
  confirmedBooking,
  studioInfo,
  onClose,
  onPaymentVerified,
}) => {
  const [activeTab, setActiveTab] = useState<PaymentTab>('upi');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [upiRef, setUpiRef] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [selectedBank, setSelectedBank] = useState('State Bank of India');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [copiedMsg, setCopiedMsg] = useState(false);

  const isOpen = Boolean(orderData || confirmedBooking);

  useEffect(() => {
    if (!orderData?.order.upiIntentUri) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(orderData.order.upiIntentUri, {
      width: 220,
      margin: 2,
      color: { dark: '#09090B', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [orderData?.order.upiIntentUri]);

  if (!isOpen) return null;

  const verifyWithServer = async (payload: {
    paymentMethod: string;
    paymentReference?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  }) => {
    if (!orderData) return;
    setError('');
    setVerifying(true);
    try {
      const resp = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: orderData.booking.id,
          orderId: orderData.order.id,
          ...payload,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Payment verification failed.');
        return;
      }
      onPaymentVerified(data.booking as BookingRecord);
    } catch {
      setError('Network error while verifying payment.');
    } finally {
      setVerifying(false);
    }
  };

  const handleRazorpayLaunch = () => {
    if (!orderData || !orderData.order.razorpayKeyId) return;
    const scriptId = 'razorpay-checkout-js';
    const launch = () => {
      if (!window.Razorpay) {
        setError('Razorpay checkout script unavailable. You can complete payment via UPI QR below.');
        return;
      }
      const rzp = new window.Razorpay({
        key: orderData.order.razorpayKeyId,
        amount: orderData.order.amountPaise,
        currency: orderData.order.currency,
        name: studioInfo.name,
        description: `${orderData.booking.packageName} (${orderData.booking.bookingCode})`,
        order_id: orderData.order.id,
        prefill: {
          name: orderData.booking.clientName,
          contact: orderData.booking.clientPhone,
          email: orderData.booking.clientEmail,
        },
        theme: { color: '#E5A93C' },
        handler: (response: {
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          void verifyWithServer({
            paymentMethod: 'Razorpay Checkout',
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
        },
      });
      rzp.open();
    };

    if (document.getElementById(scriptId)) {
      launch();
      return;
    }
    const script = document.createElement('script');
    script.id = scriptId;
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = launch;
    script.onerror = () =>
      setError('Could not load Razorpay window. Use UPI / QR below to complete payment.');
    document.body.appendChild(script);
  };

  const handleBuiltInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 12 || cardExpiry.trim().length < 4 || cardCvv.trim().length < 3) {
        setError('Please enter valid card details.');
        return;
      }
      void verifyWithServer({
        paymentMethod: `Card •••• ${digits.slice(-4)}`,
        paymentReference: `CARD-${digits.slice(-4)}-${Date.now().toString().slice(-5)}`,
      });
    } else if (activeTab === 'netbanking') {
      void verifyWithServer({
        paymentMethod: `NetBanking (${selectedBank})`,
        paymentReference: `NB-${Date.now().toString().slice(-8)}`,
      });
    } else {
      void verifyWithServer({
        paymentMethod: 'UPI Instant Pay',
        paymentReference: upiRef.trim() || `UPI-${Date.now().toString().slice(-8)}`,
      });
    }
  };

  const handleCopyWhatsappMessage = (booking: BookingRecord) => {
    const summary = `New Shoot Booking - ${studioInfo.name}\nBooking ID: ${booking.bookingCode}\nClient: ${booking.clientName} (${booking.clientPhone})\nPackage: ${booking.packageName}\nDate: ${booking.shootDate} (${booking.shootSlot})\nVenue: ${booking.venue}\nPaid: ₹${booking.amountPaidInr.toLocaleString('en-IN')} (${booking.paymentReference})`;
    navigator.clipboard.writeText(summary).then(() => {
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2500);
    });
  };

  // State 2: Confirmed Booking & Instant WhatsApp Notification Receipt
  if (confirmedBooking) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Booking Confirmed"
        className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      >
        <div className="relative w-full max-w-2xl bg-[#111114] border border-white/15 rounded-2xl p-6 sm:p-8 my-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 text-[#FAF9F6] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-start gap-4 mb-6">
            <div className="w-11 h-11 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-emerald-400 mb-1">
                Payment Verified · Slot Locked
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#FAF9F6]">
                Booking Confirmed for {confirmedBooking.clientName}
              </h3>
            </div>
          </div>

          {/* Printable Receipt */}
          <div
            id="printable-receipt"
            className="p-5 sm:p-6 rounded-2xl bg-[#09090B] border border-white/10 space-y-4 mb-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
              <StudioLogo compact />
              <div className="text-right">
                <p className="text-xs text-[#A1A1AA]">Official Booking ID</p>
                <p className="font-mono-tabular text-base font-semibold text-[#E5A93C]">
                  {confirmedBooking.bookingCode}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[#A1A1AA]">Package</dt>
                <dd className="text-sm font-medium text-[#FAF9F6] mt-0.5">
                  {confirmedBooking.packageName}
                </dd>
              </div>
              <div>
                <dt className="text-[#A1A1AA]">Shoot Date &amp; Slot</dt>
                <dd className="text-sm font-medium text-[#FAF9F6] font-mono-tabular mt-0.5">
                  {confirmedBooking.shootDate} · {confirmedBooking.shootSlot}
                </dd>
              </div>
              <div>
                <dt className="text-[#A1A1AA]">Venue / City</dt>
                <dd className="text-sm text-[#FAF9F6] mt-0.5">{confirmedBooking.venue}</dd>
              </div>
              <div>
                <dt className="text-[#A1A1AA]">Client Mobile</dt>
                <dd className="text-sm text-[#FAF9F6] font-mono-tabular mt-0.5">
                  {confirmedBooking.clientPhone}
                </dd>
              </div>
              <div>
                <dt className="text-[#A1A1AA]">Amount Paid</dt>
                <dd className="text-sm font-semibold text-emerald-400 font-mono-tabular mt-0.5">
                  ₹{confirmedBooking.amountPaidInr.toLocaleString('en-IN')} ({confirmedBooking.paymentMethod})
                </dd>
              </div>
              <div>
                <dt className="text-[#A1A1AA]">Payment Reference</dt>
                <dd className="text-sm text-[#FAF9F6] font-mono-tabular mt-0.5">
                  {confirmedBooking.paymentReference}
                </dd>
              </div>
            </dl>
          </div>

          {/* Instant WhatsApp Notification Section */}
          <div className="p-4 sm:p-5 rounded-2xl bg-emerald-950/35 border border-emerald-500/30 space-y-3 mb-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-emerald-300">
                  Instant WhatsApp Notification to {studioInfo.phone}
                </p>
                <p className="text-xs text-[#D4D4D8] mt-1">
                  {confirmedBooking.whatsappApiDispatched
                    ? 'Automated WhatsApp alert was sent to Raj Photo & Videography Studio. Tap below to also open chat with your receipt.'
                    : 'Tap the button below to send your confirmed booking receipt straight to Raj Photo & Videography Studio on WhatsApp.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={confirmedBooking.whatsappNotificationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-[#09090B] font-semibold text-xs hover:bg-emerald-400 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Send Instant Alert on WhatsApp
              </a>

              <button
                type="button"
                onClick={() => handleCopyWhatsappMessage(confirmedBooking)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-xs text-[#FAF9F6] hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedMsg ? 'Copied Summary' : 'Copy Details'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#18181D] border border-white/15 text-xs font-medium text-[#FAF9F6] hover:bg-white/10 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#E5A93C]" />
              Print / Save Receipt
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-[#E5A93C] text-[#09090B] font-semibold text-xs hover:bg-[#F0BA52] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  // State 1: Active Payment Gateway Checkout
  if (!orderData) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Payment Gateway Checkout"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="relative w-full max-w-xl bg-[#111114] border border-white/15 rounded-2xl p-6 sm:p-8 my-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close payment gateway"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 text-[#FAF9F6] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/10 mb-6 pr-8">
          <div>
            <p className="text-xs text-[#E5A93C] font-medium mb-1">
              {studioInfo.name} · Secure Checkout
            </p>
            <h3 className="font-display text-2xl font-semibold text-[#FAF9F6]">
              Pay ₹{orderData.order.amountInr.toLocaleString('en-IN')}
            </h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5 font-mono-tabular">
              {orderData.booking.bookingCode} · {orderData.booking.packageName}
            </p>
          </div>
          <Lock className="w-5 h-5 text-[#E5A93C] shrink-0" />
        </div>

        {orderData.order.provider === 'razorpay' && orderData.order.razorpayKeyId && (
          <div className="mb-6 p-4 rounded-xl bg-[#171510] border border-[#E5A93C]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#FAF9F6]">Razorpay Live Gateway Ready</p>
              <p className="text-xs text-[#A1A1AA]">Pay directly via Razorpay popup checkout</p>
            </div>
            <button
              type="button"
              onClick={handleRazorpayLaunch}
              className="px-4 py-2 rounded-lg bg-[#E5A93C] text-[#09090B] font-semibold text-xs hover:bg-[#F0BA52] whitespace-nowrap cursor-pointer"
            >
              Open Razorpay
            </button>
          </div>
        )}

        {/* Payment Method Tabs */}
        <div className="grid grid-cols-3 gap-2 p-1 bg-[#09090B] border border-white/10 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => setActiveTab('upi')}
            className={`py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'upi'
                ? 'bg-[#E5A93C] text-[#09090B]'
                : 'text-[#A1A1AA] hover:text-[#FAF9F6]'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            UPI / QR
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('card')}
            className={`py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'card'
                ? 'bg-[#E5A93C] text-[#09090B]'
                : 'text-[#A1A1AA] hover:text-[#FAF9F6]'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            Card
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('netbanking')}
            className={`py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'netbanking'
                ? 'bg-[#E5A93C] text-[#09090B]'
                : 'text-[#A1A1AA] hover:text-[#FAF9F6]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            NetBanking
          </button>
        </div>

        <form onSubmit={handleBuiltInSubmit} className="space-y-5">
          {activeTab === 'upi' && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center bg-[#09090B] border border-white/10 rounded-2xl p-5">
              <div className="sm:col-span-5 flex flex-col items-center">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="UPI Payment QR Code for Raj Photo and Videography Studio"
                    className="w-40 h-40 rounded-xl bg-white p-1.5"
                  />
                ) : (
                  <div className="w-40 h-40 rounded-xl bg-white/5 flex items-center justify-center text-xs text-[#A1A1AA]">
                    Generating QR...
                  </div>
                )}
                <a
                  href={orderData.order.upiIntentUri}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#E5A93C] hover:underline"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Open UPI App
                </a>
              </div>

              <div className="sm:col-span-7 space-y-3">
                <div>
                  <p className="text-xs text-[#A1A1AA]">Scan with PhonePe, GPay, or Paytm</p>
                  <p className="font-mono-tabular text-xs text-[#FAF9F6] mt-1">
                    UPI ID: {orderData.order.upiId}
                  </p>
                </div>
                <div>
                  <label htmlFor="upi-utr" className="block text-xs text-[#D4D4D8] mb-1">
                    UPI Transaction Ref / UTR (Optional for instant demo)
                  </label>
                  <input
                    id="upi-utr"
                    type="text"
                    value={upiRef}
                    onChange={(e) => setUpiRef(e.target.value)}
                    placeholder="e.g. 432189012345"
                    className="w-full px-3 py-2 rounded-lg bg-[#131317] border border-white/15 text-xs text-[#FAF9F6] font-mono-tabular focus:outline-none focus:border-[#E5A93C]"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'card' && (
            <div className="space-y-4 bg-[#09090B] border border-white/10 rounded-2xl p-5">
              <div>
                <label htmlFor="card-num" className="block text-xs text-[#D4D4D8] mb-1">
                  Card Number
                </label>
                <input
                  id="card-num"
                  type="text"
                  maxLength={19}
                  value={cardNumber}
                  onChange={(e) =>
                    setCardNumber(
                      e.target.value
                        .replace(/\D/g, '')
                        .replace(/(.{4})/g, '$1 ')
                        .trim()
                    )
                  }
                  placeholder="4532 8810 2231 9012"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#131317] border border-white/15 text-sm text-[#FAF9F6] font-mono-tabular focus:outline-none focus:border-[#E5A93C]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="card-exp" className="block text-xs text-[#D4D4D8] mb-1">
                    Expiry (MM/YY)
                  </label>
                  <input
                    id="card-exp"
                    type="text"
                    maxLength={5}
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="08/29"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#131317] border border-white/15 text-sm text-[#FAF9F6] font-mono-tabular focus:outline-none focus:border-[#E5A93C]"
                  />
                </div>
                <div>
                  <label htmlFor="card-cvv" className="block text-xs text-[#D4D4D8] mb-1">
                    CVV
                  </label>
                  <input
                    id="card-cvv"
                    type="password"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                    placeholder="•••"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#131317] border border-white/15 text-sm text-[#FAF9F6] font-mono-tabular focus:outline-none focus:border-[#E5A93C]"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'netbanking' && (
            <div className="space-y-3 bg-[#09090B] border border-white/10 rounded-2xl p-5">
              <label htmlFor="nb-bank" className="block text-xs text-[#D4D4D8]">
                Select Your Bank
              </label>
              <select
                id="nb-bank"
                value={selectedBank}
                onChange={(e) => setSelectedBank(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#131317] border border-white/15 text-sm text-[#FAF9F6] focus:outline-none focus:border-[#E5A93C]"
              >
                <option>State Bank of India</option>
                <option>HDFC Bank</option>
                <option>ICICI Bank</option>
                <option>Axis Bank</option>
                <option>Kotak Mahindra Bank</option>
                <option>Punjab National Bank</option>
              </select>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={verifying}
            className="w-full py-3.5 px-6 rounded-xl bg-[#E5A93C] text-[#09090B] font-semibold text-sm hover:bg-[#F0BA52] transition-colors cursor-pointer disabled:opacity-60"
          >
            {verifying
              ? 'Verifying Payment & Generating Receipt...'
              : `Verify & Complete ₹${orderData.order.amountInr.toLocaleString('en-IN')} Payment`}
          </button>
        </form>
      </div>
    </div>
  );
};
