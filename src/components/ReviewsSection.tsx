import React, { useState } from 'react';
import { Review } from '../types/marketplace.ts';
import { MarketplaceStore } from '../services/marketplaceStore.ts';
import { Star, ShieldCheck, CheckCircle, MessageSquarePlus, Send, User } from 'lucide-react';

interface ReviewsSectionProps {
  reviews: Review[];
  onReviewAdded: () => void;
}

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({ reviews, onReviewAdded }) => {
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [author, setAuthor] = useState('');
  const [accountBought, setAccountBought] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!author.trim() || !comment.trim()) return;

    setIsSubmitting(true);
    try {
      await MarketplaceStore.addReview({
        author: author.trim(),
        rating,
        comment: comment.trim(),
        verifiedPurchase: true,
        accountBought: accountBought.trim() || 'Verified Gaming Account',
        game: 'bgmi',
        sellerEmail: 'himashudiwanbg@gmail.com',
        sellerName: 'Himanshu Verified Store',
      });
      setAuthor('');
      setComment('');
      setAccountBought('');
      setShowReviewForm(false);
      onReviewAdded();
    } catch (err) {
      console.error('Failed to add review:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="reviews-section" className="border-t border-slate-800/80 bg-[#07080d] py-14 px-4 sm:px-6">
      <div className="mx-auto max-w-7xl">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 mb-2">
              <ShieldCheck className="h-4 w-4" />
              <span>COMMUNITY REPUTATION &amp; REVIEWS</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Trusted by 4,800+ Competitive BGMI Players
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-400">
              Real reviews from esports athletes, clan leaders, and collectors who bought verified BGMI IDs.
            </p>
          </div>

          <button
            onClick={() => setShowReviewForm(!showReviewForm)}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500 hover:text-black transition-all shrink-0"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>Write a Review</span>
          </button>
        </div>

        {/* Add Review Drawer / Form */}
        {showReviewForm && (
          <form
            onSubmit={handleSubmitReview}
            className="mb-8 rounded-2xl border border-slate-700 bg-[#0d0f17] p-5 space-y-4 animate-in fade-in"
          >
            <h3 className="text-sm font-bold text-white">Leave Verified Buyer Feedback</h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Your Name / Clan Tag *</label>
                <input
                  type="text"
                  required
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="e.g. Sahil / Soul Clan"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Account Purchased</label>
                <input
                  type="text"
                  value={accountBought}
                  onChange={(e) => setAccountBought(e.target.value)}
                  placeholder="e.g. Glacier M416 Lv7"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Rating</label>
                <div className="flex items-center gap-1.5 pt-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      className="text-amber-400 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`h-5 w-5 ${star <= rating ? 'fill-amber-400' : 'text-slate-600'}`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 font-mono text-xs text-amber-400 font-bold">{rating}/5 Stars</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 text-xs">Your Experience with Escrow Handover *</label>
              <textarea
                rows={2}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="How was the video verification, login handover speed, and account condition?"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReviewForm(false)}
                className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-400 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isSubmitting ? 'Submitting...' : 'Post Review'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0b0c13] p-4 text-xs space-y-3"
            >
              <div>
                {/* Rating & Verified badge */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                        }`}
                      />
                    ))}
                  </div>

                  {rev.verifiedPurchase && (
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-500/30">
                      <CheckCircle className="h-3 w-3" />
                      <span>Verified Buyer</span>
                    </span>
                  )}
                </div>

                <p className="text-slate-300 leading-relaxed italic">&quot;{rev.comment}&quot;</p>
              </div>

              <div className="border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
                <div className="font-bold text-white not-italic">{rev.author}</div>
                <div className="text-[10px] text-slate-500 truncate">{rev.accountBought}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
