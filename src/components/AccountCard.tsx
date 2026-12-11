import React from 'react';
import { GamingListing, GameType } from '../types/marketplace.ts';
import { Trophy, Crosshair, Sparkles, ShieldCheck, ArrowRight, Eye, Heart, Flame, Swords, Castle, Crown, Lock } from 'lucide-react';

interface AccountCardProps {
  listing: GamingListing;
  onSelect: (listing: GamingListing) => void;
  onQuickBuy: (listing: GamingListing) => void;
  isWishlisted?: boolean;
  onToggleWishlist?: (listingId: string) => void;
}

export const AccountCard: React.FC<AccountCardProps> = ({
  listing,
  onSelect,
  onQuickBuy,
  isWishlisted,
  onToggleWishlist,
}) => {
  const isAvailable = listing.status === 'approved' || (listing as any).status === 'available';

  const primaryImage =
    listing.screenshots?.[0] || '/src/assets/images/hero_bgmi_showcase_1796883008380.jpg';

  const discountPercent =
    listing.originalPrice && listing.originalPrice > listing.price
      ? Math.round(((listing.originalPrice - listing.price) / listing.originalPrice) * 100)
      : null;

  // Extract key game highlight
  const getGameHighlight = () => {
    switch (listing.game) {
      case 'bgmi':
        return listing.bgmi?.glacierM416
          ? 'Glacier M416'
          : listing.bgmi?.xSuits
          ? 'Mythic X-Suit'
          : 'High K/D Ace';
      case 'freefire':
        return listing.freefire?.evoGuns
          ? 'Evo Gun Max'
          : listing.freefire?.rareBundles
          ? 'Sakura S1'
          : 'Grandmaster ID';
      case 'valorant':
        return listing.valorant?.knifeSkins
          ? 'Champions Knife'
          : listing.valorant?.rank || 'Immortal';
      case 'clashofclans':
        return `TH ${listing.clash?.townHallLevel || 16} Max`;
      case 'codm':
        return listing.codm?.mythicWeapons ? 'Mythic Weapon' : 'Legendary Rank';
      default:
        return 'Verified ID';
    }
  };

  const getGameBadgeColor = (game: GameType) => {
    switch (game) {
      case 'bgmi':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
      case 'freefire':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/40';
      case 'valorant':
        return 'bg-rose-500/20 text-rose-400 border-rose-500/40';
      case 'clashofclans':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/40';
      case 'codm':
        return 'bg-purple-500/20 text-purple-400 border-purple-500/40';
      default:
        return 'bg-blue-500/20 text-blue-400 border-blue-500/40';
    }
  };

  return (
    <div
      onClick={() => onSelect(listing)}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0d0f18] transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-500/50 hover:shadow-[0_12px_30px_-8px_rgba(16,185,129,0.2)] cursor-pointer"
    >
      {/* Visual Image Box */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950">
        <img
          src={primaryImage}
          alt={listing.title}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.src = '/src/assets/images/hero_bgmi_showcase_1796883008380.jpg';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d0f18] via-transparent to-black/40" />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-md ${getGameBadgeColor(
                listing.game
              )}`}
            >
              {listing.gameTitle || listing.game}
            </span>

            <span className="rounded-md bg-black/70 backdrop-blur border border-slate-700/80 px-2 py-0.5 text-[10px] font-bold text-slate-200">
              {getGameHighlight()}
            </span>
          </div>

          {/* Wishlist Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist?.(listing.id);
            }}
            className="pointer-events-auto rounded-full bg-black/60 backdrop-blur p-1.5 text-slate-300 hover:text-rose-400 transition-colors"
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>
        </div>

        {/* Bottom overlay inside image: Rank & Discount */}
        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1 text-xs font-semibold text-slate-200 bg-black/70 backdrop-blur px-2 py-0.5 rounded-md border border-white/10">
            <Trophy className="h-3 w-3 text-amber-400" />
            <span className="text-[11px] font-medium">
              {listing.bgmi?.currentRank ||
                listing.freefire?.rank ||
                listing.valorant?.rank ||
                `Lv. ${listing.bgmi?.accountLevel || listing.freefire?.accountLevel || 70}`}
            </span>
          </div>

          {discountPercent && (
            <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-black text-white shadow">
              {discountPercent}% OFF
            </span>
          )}
        </div>
      </div>

      {/* Content Area */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          {/* Seller Store Name */}
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
            <div className="flex items-center gap-1 text-emerald-400 font-semibold truncate">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 flex-shrink-0" />
              <span className="truncate">{listing.sellerName}</span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono">
              ⭐ {listing.sellerRating || 5.0}
            </span>
          </div>

          {/* Title */}
          <h3 className="line-clamp-2 text-sm font-bold text-white transition-colors group-hover:text-emerald-400 leading-snug">
            {listing.title}
          </h3>

          {/* Tags */}
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {listing.tags?.slice(0, 2).map((t, idx) => (
              <span
                key={idx}
                className="rounded-md bg-[#08090f] border border-slate-800 px-2 py-0.5 text-[10px] text-slate-300 font-medium"
              >
                {t}
              </span>
            ))}
            {listing.accountAge && (
              <span className="rounded-md bg-[#08090f] border border-slate-800 px-2 py-0.5 text-[10px] text-slate-400 font-mono">
                {listing.accountAge}
              </span>
            )}
          </div>
        </div>

        {/* Footer: Price & CTA */}
        <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-slate-500 uppercase font-semibold">Verified Price</div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-black text-emerald-400 font-mono">
                ₹{listing.price.toLocaleString('en-IN')}
              </span>
              {listing.originalPrice && listing.originalPrice > listing.price && (
                <span className="text-xs text-slate-500 line-through font-mono">
                  ₹{listing.originalPrice.toLocaleString('en-IN')}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onQuickBuy(listing);
              }}
              disabled={!isAvailable}
              className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                isAvailable
                  ? 'bg-emerald-500 text-black hover:bg-emerald-400 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Lock className="h-3 w-3" />
              <span>{isAvailable ? 'Buy' : 'Sold'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
