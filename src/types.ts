export type ShootCategory =
  | 'All Work'
  | 'Village & Mithila'
  | 'Rituals & Haldi'
  | 'Bride & Couple'
  | 'Drone & Cinema'
  | 'Family & Albums';

export interface PortfolioItem {
  id: string;
  title: string;
  category: Exclude<ShootCategory, 'All Work'>;
  subtitle: string;
  cameraSpec: string;
  location: string;
  year: string;
  aspectClass: string;
  imageUrl?: string;
  filmDuration?: string;
  isFeatured?: boolean;
  story: string;
}

export interface ShootPackage {
  id: string;
  name: string;
  tagline: string;
  category: Exclude<ShootCategory, 'All Work'>;
  pricePrefix: 'Starting at' | 'Up to';
  fullPriceInr: number;
  advanceAmountInr: number;
  durationLabel: string;
  deliverables: string[];
  highlighted?: boolean;
}

export interface StudioInfo {
  name: string;
  phone: string;
  whatsappDigits: string;
  email: string;
  location: string;
  city: string;
  timings: string;
  upiId: string;
  mapsLink: string;
}

export interface CustomerReview {
  id: string;
  clientName: string;
  eventType: string;
  city: string;
  rating: number;
  comment: string;
  createdAt: string;
  verifiedBooking: boolean;
}

export type BookingPaymentStatus = 'pending' | 'paid';
export type BookingWorkflowStatus = 'Confirmed' | 'Pending Payment' | 'Completed' | 'Cancelled';

export interface BookingRecord {
  id: string;
  bookingCode: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  packageId: string;
  packageName: string;
  shootDate: string;
  shootSlot: string;
  venue: string;
  notes: string;
  paymentMode: 'advance' | 'full';
  totalPackageInr: number;
  amountDueInr: number;
  amountPaidInr: number;
  paymentStatus: BookingPaymentStatus;
  paymentMethod: string;
  paymentReference: string;
  orderId: string;
  gatewayProvider: 'razorpay' | 'studio-upi';
  workflowStatus: BookingWorkflowStatus;
  whatsappApiDispatched: boolean;
  whatsappNotificationUrl: string;
  createdAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  phone: string;
  eventType: string;
  eventDate: string;
  message: string;
  whatsappUrl: string;
  createdAt: string;
}

export interface CreateOrderResponse {
  booking: BookingRecord;
  order: {
    id: string;
    amountPaise: number;
    amountInr: number;
    currency: string;
    provider: 'razorpay' | 'studio-upi';
    razorpayKeyId?: string;
    upiIntentUri: string;
    upiId: string;
    merchantName: string;
  };
}
