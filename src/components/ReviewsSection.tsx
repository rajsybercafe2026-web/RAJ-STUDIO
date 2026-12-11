import React, { useState } from 'react';
import { Star } from 'lucide-react';
import type { CustomerReview, ShootPackage } from '../types';

interface ReviewsSectionProps {
  reviews: CustomerReview[];
  packages: ShootPackage[];
  onReviewAdded: (review: CustomerReview) => void;
}

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({
  reviews,
  packages,
  onReviewAdded,
}) => {
  const [clientName, setClientName] = useState('');
  const [eventType, setEventType] = useState(packages[0]?.name || 'Wedding Photography');
  const [city, setCity] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (clientName.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (comment.trim().length < 10) {
      setError('Please write at least 10 characters about your shoot experience.');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: clientName.trim(),
          eventType,
          city: city.trim() || 'Client',
          rating,
          comment: comment.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Could not submit review.');
        return;
      }
      onReviewAdded(data.review as CustomerReview);
      setClientName('');
      setCity('');
      setComment('');
      setRating(5);
      setSuccessMsg('Thank you! Your review has been published.');
    } catch {
      setError('Network error while posting your review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="py-20 sm:py-24 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wider uppercase text-[#E5A93C] mb-2">
              Customer Reviews
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#FAF9F6] text-balance">
              Trusted by Couples, Families &amp; Brands
            </h2>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1 text-[#E5A93C]">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className="w-4 h-4 fill-[#E5A93C] text-[#E5A93C]" />
              ))}
            </div>
            <span className="font-mono-tabular font-semibold text-[#FAF9F6]">{avgRating} / 5.0</span>
            <span aria-hidden="true" className="text-[#71717A]">·</span>
            <span className="text-[#A1A1AA] font-mono-tabular">{reviews.length} Reviews</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Reviews Feed */}
          <div className="lg:col-span-7 grid grid-cols-1 gap-4">
            {reviews.map((review) => {
              const dateLabel = new Date(review.createdAt).toLocaleDateString('en-IN', {
                month: 'short',
                year: 'numeric',
              });
              return (
                <article
                  key={review.id}
                  className="p-6 rounded-2xl bg-[#131317] border border-white/10 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-[#E5A93C]" aria-label={`${review.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= review.rating
                              ? 'fill-[#E5A93C] text-[#E5A93C]'
                              : 'text-[#3F3F46]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-[#A1A1AA] font-mono-tabular">
                      {dateLabel}
                      {review.verifiedBooking ? ' · Verified Booking' : ''}
                    </span>
                  </div>

                  <p className="text-sm text-[#E4E4E7] leading-relaxed">“{review.comment}”</p>

                  <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                    <span className="font-semibold text-[#FAF9F6]">{review.clientName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{review.eventType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{review.city}</span>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Submit a Review Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 p-6 sm:p-7 rounded-2xl bg-[#131317] border border-white/10 space-y-4"
          >
            <div>
              <p className="text-xs text-[#E5A93C] font-medium mb-1">Write a Review</p>
              <h3 className="font-display text-2xl font-semibold text-[#FAF9F6]">
                Share Your Studio Experience
              </h3>
            </div>

            <div>
              <span className="block text-xs text-[#D4D4D8] mb-2">Your Rating</span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (hoverRating ?? rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(null)}
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1.5 rounded-lg hover:bg-white/5 cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 transition-colors ${
                          active ? 'fill-[#E5A93C] text-[#E5A93C]' : 'text-[#3F3F46]'
                        }`}
                      />
                    </button>
                  );
                })}
                <span className="ml-2 text-xs font-mono-tabular text-[#A1A1AA]">{rating}/5</span>
              </div>
            </div>

            <div>
              <label htmlFor="rev-name" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Your Name *
              </label>
              <input
                id="rev-name"
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Neha & Aditya"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93C]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="rev-event" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                  Shoot / Event
                </label>
                <select
                  id="rev-event"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-xs text-[#FAF9F6] focus:outline-none focus:border-[#E5A93C]"
                >
                  {packages.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                  <option value="Birthday & Family Event">Birthday &amp; Family Event</option>
                </select>
              </div>

              <div>
                <label htmlFor="rev-city" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                  City
                </label>
                <input
                  id="rev-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Your city"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-xs text-[#FAF9F6] placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93C]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="rev-comment" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Review *
              </label>
              <textarea
                id="rev-comment"
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Tell future clients about our photography, punctuality, and edits..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-sm text-[#FAF9F6] placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93C]"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-rose-400">
                {error}
              </p>
            )}
            {successMsg && (
              <p role="status" className="text-xs text-emerald-400">
                {successMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-5 rounded-xl bg-[#E5A93C] text-[#09090B] font-semibold text-sm hover:bg-[#F0BA52] transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Publishing...' : 'Submit Customer Review'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
