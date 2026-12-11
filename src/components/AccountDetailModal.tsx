import React, { useState } from 'react';
import { GamingListing, GameType, UserAccountProfile } from '../types/marketplace.ts';
import { MarketplaceStore } from '../services/marketplaceStore.ts';
import { SupabaseOffersService } from '../services/supabaseOffers.ts';
import {
  X,
  ShieldCheck,
  Trophy,
  Crosshair,
  Sparkles,
  Car,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageSquare,
  DollarSign,
  Flag,
  Share2,
  Lock,
  Swords,
  Castle,
  Crown,
  Flame,
  Gamepad2,
  Star,
  Check,
} from 'lucide-react';

interface AccountDetailModalProps {
  listing: GamingListing | null;
  currentUser: UserAccountProfile;
  onClose: () => void;
  onBuyNow: (listing: GamingListing) => void;
  onOpenChat: (listing: GamingListing) => void;
  onToggleWishlist?: (listingId: string) => void;
  onNotification?: (msg: string) => void;
}

export const AccountDetailModal: React.FC<AccountDetailModalProps> = ({
  listing,
  currentUser,
  onClose,
  onBuyNow,
  onOpenChat,
  onToggleWishlist,
  onNotification,
}) => {
  if (!listing) return null;

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);
  const [offerPrice, setOfferPrice] = useState<number>(Math.round(listing.price * 0.9));
  const [offerMessage, setOfferMessage] = useState('');
  const [offerSent, setOfferSent] = useState(false);
  const [offerError, setOfferError] = useState<string | null>(null);
  const [isSubmittingOffer, setIsSubmittingOffer] = useState(false);

  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Incorrect Screenshots or Level');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);

  const [copiedLink, setCopiedLink] = useState(false);

  const isWishlisted = currentUser.wishlist?.includes(listing.id);
  const isAvailable = listing.status === 'approved' || (listing as any).status === 'available';

  const screenshots = listing.screenshots && listing.screenshots.length > 0
    ? listing.screenshots
    : ['/src/assets/images/hero_bgmi_showcase_1796883008380.jpg'];

  const discountPercent =
    listing.originalPrice && listing.originalPrice > listing.price
      ? Math.round(((listing.originalPrice - listing.price) / listing.originalPrice) * 100)
      : null;

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    if (onNotification) onNotification('Listing link copied to clipboard!');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSendOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerPrice || offerPrice <= 0 || isSubmittingOffer) return;
    setOfferError(null);
    setIsSubmittingOffer(true);

    try {
      await SupabaseOffersService.submitOffer({
        listing,
        buyer: currentUser,
        offeredPrice: Number(offerPrice),
        message: offerMessage || `I would like to offer ₹${offerPrice} for this account.`,
      });

      setOfferSent(true);
      if (onNotification) onNotification(`Offer of ₹${offerPrice.toLocaleString('en-IN')} sent to seller!`);
      setTimeout(() => {
        setOfferSent(false);
        setIsOfferModalOpen(false);
      }, 1800);
    } catch (err: any) {
      setOfferError(err?.message || 'Unable to submit offer.');
    } finally {
      setIsSubmittingOffer(false);
    }
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    MarketplaceStore.submitListingReport({
      listingId: listing.id,
      listingTitle: listing.title,
      sellerEmail: listing.sellerEmail,
      reporterEmail: currentUser.email,
      reason: reportReason,
      details: reportDetails,
    });

    setReportSubmitted(true);
    if (onNotification) onNotification('Report submitted. Fraud moderators will review this listing.');
    setTimeout(() => {
      setReportSubmitted(false);
      setIsReportModalOpen(false);
    }, 1800);
  };

  const renderGameSpecs = () => {
    switch (listing.game) {
      case 'bgmi':
      case 'pubg': {
        const bgmi = listing.bgmi;
        return (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Account Level</span>
              <span className="text-base font-bold text-white font-mono">{bgmi?.accountLevel || 75}+</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Current Rank</span>
              <span className="text-base font-bold text-emerald-400">{bgmi?.currentRank || 'Ace'}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Highest Rank</span>
              <span className="text-base font-bold text-amber-400">{bgmi?.highestRank || 'Conqueror'}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">K/D Ratio</span>
              <span className="text-base font-bold text-white font-mono">{bgmi?.kdRatio || '5.4'}</span>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3 col-span-2">
              <span className="text-slate-400 block mb-0.5">Glacier M416</span>
              <span className="text-sm font-bold text-cyan-300">
                {bgmi?.glacierM416 || 'Level 7 Max with On-Hit Effect'}
              </span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3 col-span-2">
              <span className="text-slate-400 block mb-0.5">X-Suits</span>
              <span className="text-sm font-bold text-purple-300">
                {bgmi?.xSuits || 'Blood Raven 6-Star & Poseidon'}
              </span>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Mythic Outfits</span>
              <span className="text-sm font-bold text-rose-400 font-mono">{bgmi?.mythicOutfits || 35}+</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Total Outfits</span>
              <span className="text-sm font-bold text-white font-mono">{bgmi?.totalOutfits || 140}+</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Gun Skins</span>
              <span className="text-sm font-bold text-white font-mono">{bgmi?.gunSkins || 120}+</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Vehicle Skins</span>
              <span className="text-sm font-bold text-amber-300 font-mono">{bgmi?.vehicleSkins || 8} Cars</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Character ID</span>
              <span className="text-sm font-bold text-slate-300 font-mono">{bgmi?.characterId || 'Verified'}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3 col-span-1 sm:col-span-3">
              <span className="text-slate-400 block mb-0.5">Rare Collections &amp; Sets</span>
              <span className="text-sm font-bold text-emerald-300">
                {bgmi?.popularCollections || 'Rare Gun Lab & Mythic Collection'}
              </span>
            </div>
          </div>
        );
      }
      case 'freefire': {
        const ff = listing.freefire;
        return (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Account Level</span>
              <span className="text-base font-bold text-white font-mono">{ff?.accountLevel || 78}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Rank</span>
              <span className="text-base font-bold text-amber-400">{ff?.rank || 'Grandmaster'}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Profile Likes</span>
              <span className="text-base font-bold text-rose-400 font-mono">{ff?.likesCount?.toLocaleString() || '28,000+'}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3 col-span-2">
              <span className="text-slate-400 block mb-0.5">Evo Gun Collection</span>
              <span className="text-sm font-bold text-cyan-300">{ff?.evoGuns || 'AK Blue Flame Draco Lv7 Max'}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Rare Bundles</span>
              <span className="text-sm font-bold text-purple-300">{ff?.rareBundles || 'Sakura S1 + Hip Hop'}</span>
            </div>
            {ff?.badges && (
              <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
                <span className="text-slate-400 block mb-0.5">Elite Pass Badges</span>
                <span className="text-sm font-bold text-white">{ff.badges}</span>
              </div>
            )}
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3 col-span-2">
              <span className="text-slate-400 block mb-0.5">Collections (Gloo Walls, Emotes &amp; Vault)</span>
              <span className="text-sm font-bold text-emerald-300">
                {ff?.collections || 'Rare Gloo Walls, Mythic Emotes & Collector Vault'}
              </span>
            </div>
          </div>
        );
      }
      case 'valorant': {
        const val = listing.valorant;
        return (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Competitive Rank</span>
              <span className="text-base font-bold text-rose-400">{val?.rank || 'Immortal 3'}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Account Level</span>
              <span className="text-base font-bold text-white font-mono">{val?.accountLevel || 180}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Server Region</span>
              <span className="text-base font-bold text-emerald-400">{val?.serverRegion || 'Mumbai (India)'}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3 col-span-2">
              <span className="text-slate-400 block mb-0.5">Knife &amp; Melee Skins</span>
              <span className="text-sm font-bold text-amber-300">{val?.knifeSkins || 'Champions 2023 Butterfly'}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Weapon Skins</span>
              <span className="text-sm font-bold text-cyan-300">
                {val?.vandalSkins || 'Prime, Reaver, Kuronami'}
                {val?.phantomSkins ? ` · ${val.phantomSkins}` : ''}
              </span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Radianite Points</span>
              <span className="text-sm font-bold text-white font-mono">{val?.radiaitePoints ?? 160} RP</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3 col-span-2">
              <span className="text-slate-400 block mb-0.5">Skin Collections &amp; Bundles</span>
              <span className="text-sm font-bold text-purple-300">
                {val?.collections || 'Exclusive VCT Champions & Premium Bundles'}
              </span>
            </div>
          </div>
        );
      }
      case 'clashofclans': {
        const coc = listing.clash;
        return (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Town Hall</span>
              <span className="text-base font-bold text-amber-400 font-mono">TH {coc?.townHallLevel || 16}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Builder Hall</span>
              <span className="text-base font-bold text-cyan-300 font-mono">BH {coc?.builderHallLevel || 10}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3 col-span-2">
              <span className="text-slate-400 block mb-0.5">Hero Levels (BK / AQ / GW / RC)</span>
              <span className="text-sm font-bold text-white font-mono">
                K{coc?.barbarianKingLevel || 95} · Q{coc?.archerQueenLevel || 95} · W{coc?.grandWardenLevel || 70} · RC{coc?.royalChampionLevel || 45}
              </span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Gems Stored</span>
              <span className="text-base font-bold text-emerald-400 font-mono">{coc?.gems?.toLocaleString() || '14,200'}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Name Change</span>
              <span className="text-sm font-bold text-cyan-300">
                {coc?.nameChangeAvailable ? 'Free Available' : '500 Gems'}
              </span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3 col-span-2">
              <span className="text-slate-400 block mb-0.5">Troop Levels &amp; Lab</span>
              <span className="text-sm font-bold text-purple-300">
                {coc?.troopLevels || 'Max War Troops & Lab Upgrades'}
              </span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3 col-span-2 sm:col-span-4">
              <span className="text-slate-400 block mb-0.5">Base Progress (Walls &amp; Defenses)</span>
              <span className="text-sm font-bold text-emerald-300">
                {coc?.baseProgress || 'Max Defenses, Monolith & Walls Progress'}
              </span>
            </div>
          </div>
        );
      }
      case 'codm': {
        const codm = listing.codm;
        return (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Account Level</span>
              <span className="text-base font-bold text-white font-mono">{codm?.accountLevel || 300}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Multiplayer Rank</span>
              <span className="text-base font-bold text-purple-400">{codm?.multiplayerRank || 'Legendary'}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Battle Royale Rank</span>
              <span className="text-base font-bold text-amber-400">{codm?.battleRoyaleRank || 'Legendary'}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3 col-span-2">
              <span className="text-slate-400 block mb-0.5">Mythic Weapons</span>
              <span className="text-sm font-bold text-cyan-300">{codm?.mythicWeapons || 'M13 Morningstar MAX'}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#07090f] p-3">
              <span className="text-slate-400 block mb-0.5">Legendary Guns</span>
              <span className="text-sm font-bold text-emerald-400 font-mono">{codm?.legendaryWeapons || 6}+</span>
            </div>
          </div>
        );
      }
      default: {
        return (
          <div className="rounded-xl border border-slate-800 bg-[#07090f] p-4 text-xs text-slate-300">
            <p>Full account credentials, screenshots, and single unlinked logins are inspected and verified.</p>
          </div>
        );
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-5xl rounded-2xl border border-slate-700 bg-[#0a0c14] text-slate-100 shadow-2xl my-6 max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Header Strip */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#06070a] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span
              className={`rounded-md px-2.5 py-0.5 text-xs font-bold uppercase ${
                isAvailable
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                  : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
              }`}
            >
              {isAvailable ? 'Available for Instant Delivery' : 'Sold Out'}
            </span>
            <span className="text-xs font-bold text-slate-400 uppercase bg-slate-900 border border-slate-800 rounded px-2 py-0.5">
              {listing.gameTitle || listing.game}
            </span>
            <span className="hidden sm:inline text-xs font-mono text-slate-500">ID: #{listing.id}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleWishlist?.(listing.id)}
              className={`rounded-lg p-2 transition-colors ${
                isWishlisted
                  ? 'bg-rose-600/20 text-rose-400 border border-rose-500/40'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
              title="Save to Wishlist"
            >
              <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
            </button>

            <button
              onClick={handleShare}
              className="rounded-lg bg-slate-900 p-2 text-slate-400 hover:text-white border border-slate-800 transition-colors"
              title="Share listing"
            >
              {copiedLink ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4" />}
            </button>

            <button
              onClick={() => setIsReportModalOpen(true)}
              className="rounded-lg bg-slate-900 p-2 text-slate-400 hover:text-rose-400 border border-slate-800 transition-colors"
              title="Report suspicious listing"
            >
              <Flag className="h-4 w-4" />
            </button>

            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Col: Screenshots Gallery (7 cols) */}
            <div className="lg:col-span-7 space-y-3">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-800 bg-black">
                <img
                  src={screenshots[activeImageIndex] || screenshots[0]}
                  alt={listing.title}
                  className="h-full w-full object-cover object-center"
                  onError={(e) => {
                    e.currentTarget.src = '/src/assets/images/hero_bgmi_showcase_1796883008380.jpg';
                  }}
                />

                {screenshots.length > 1 && (
                  <>
                    <button
                      onClick={() =>
                        setActiveImageIndex((prev) => (prev > 0 ? prev - 1 : screenshots.length - 1))
                      }
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black transition-colors"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() =>
                        setActiveImageIndex((prev) => (prev < screenshots.length - 1 ? prev + 1 : 0))
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black transition-colors"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}

                <div className="absolute bottom-2.5 right-2.5 rounded-md bg-black/80 px-2 py-0.5 text-[11px] font-mono text-slate-300">
                  {activeImageIndex + 1} / {screenshots.length}
                </div>
              </div>

              {/* Thumbnails */}
              {screenshots.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {screenshots.map((s, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImageIndex(idx)}
                      className={`relative h-16 w-24 flex-shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                        activeImageIndex === idx ? 'border-emerald-500 scale-95' : 'border-slate-800 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={s} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* Verified Trust Strip */}
              <div className="rounded-xl border border-emerald-950/60 bg-emerald-950/20 p-3.5 flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300">
                  <span className="font-bold text-emerald-300">GAMING STORE Escrow Protected:</span> Funds are held
                  safely in intermediate platform escrow until you test the account logins and confirm full access transfer.
                </div>
              </div>
            </div>

            {/* Right Col: Price, Title, Actions, Seller Profile (5 cols) */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-white leading-snug">{listing.title}</h1>

                {/* Price Display */}
                <div className="mt-3 flex items-baseline gap-3">
                  <span className="text-3xl font-black text-emerald-400 font-mono">
                    ₹{listing.price.toLocaleString('en-IN')}
                  </span>
                  {listing.originalPrice && listing.originalPrice > listing.price && (
                    <span className="text-base text-slate-500 line-through font-mono">
                      ₹{listing.originalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                  {discountPercent && (
                    <span className="rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 px-2 py-0.5 text-xs font-bold">
                      {discountPercent}% OFF
                    </span>
                  )}
                </div>

                {/* Account Linked Via Notice */}
                <div className="mt-3 text-xs text-slate-400 bg-[#07090f] rounded-xl p-3 border border-slate-800">
                  <div className="text-slate-500 font-medium">Link Status:</div>
                  <div className="text-slate-200 font-semibold mt-0.5">{listing.linkedVia}</div>
                </div>

                {/* Verified Seller Box */}
                <div className="mt-4 rounded-xl border border-slate-800 bg-[#0d0f18] p-3.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-white">{listing.sellerName}</span>
                        {listing.sellerVerified && (
                          <span title="Verified Seller">
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        ⭐ {listing.sellerRating} / 5.0 · {listing.sellerCompletedDeals} completed deals
                      </div>
                    </div>
                    <span className="rounded bg-emerald-950 px-2 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-800/60">
                      Verified Store
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5 pt-2">
                <button
                  disabled={!isAvailable}
                  onClick={() => onBuyNow(listing)}
                  className={`w-full flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-black uppercase tracking-wider transition-all cursor-pointer ${
                    isAvailable
                      ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-black shadow-lg shadow-emerald-500/20 hover:from-emerald-400 hover:to-emerald-500'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Lock className="h-4 w-4" />
                  {isAvailable ? 'BUY NOW VIA ESCROW' : 'ACCOUNT SOLD'}
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => onOpenChat(listing)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 py-2.5 text-xs font-bold text-slate-200 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <MessageSquare className="h-4 w-4 text-emerald-400" />
                    Chat with Seller
                  </button>

                  <button
                    onClick={() => setIsOfferModalOpen(true)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-900/60 bg-amber-950/20 py-2.5 text-xs font-bold text-amber-300 hover:bg-amber-950/40 transition-colors cursor-pointer"
                  >
                    <DollarSign className="h-4 w-4 text-amber-400" />
                    Make an Offer
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Account Specifications */}
          <div className="border-t border-slate-800 pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">
              Account Specifications & Rare Collections
            </h3>
            {renderGameSpecs()}
          </div>

          {/* Description */}
          <div className="border-t border-slate-800 pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-2">Description</h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line bg-[#07090f] p-4 rounded-xl border border-slate-800">
              {listing.description}
            </p>
          </div>
        </div>
      </div>

      {/* MAKE AN OFFER MODAL */}
      {isOfferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-amber-900/50 bg-[#0e0c16] p-6 shadow-2xl">
            <button
              onClick={() => setIsOfferModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 mb-3">
              <DollarSign className="h-5 w-5 text-amber-400" />
              <h4 className="text-base font-bold text-white uppercase">Make an Offer</h4>
            </div>

            <p className="text-xs text-slate-400 mb-4">
              Offer a price to <strong>{listing.sellerName}</strong> for &quot;{listing.title}&quot;. Asking price is ₹
              {listing.price.toLocaleString('en-IN')}.
            </p>

            {offerSent ? (
              <div className="py-6 text-center text-emerald-400">
                <Check className="mx-auto h-10 w-10 mb-2 animate-bounce" />
                <div className="font-bold text-white">Offer Dispatched!</div>
                <div className="text-xs text-slate-400 mt-1">
                  The seller will receive your proposal in their dashboard and chat.
                </div>
              </div>
            ) : (
              <form onSubmit={handleSendOffer} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Your Offered Price (₹ INR)</label>
                  <input
                    type="number"
                    required
                    min={Math.round(listing.price * 0.4)}
                    max={listing.price}
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-800 bg-[#07080c] px-3.5 py-2.5 text-base font-mono font-bold text-emerald-400 focus:outline-none focus:border-amber-500"
                  />
                  <div className="text-[11px] text-slate-500 mt-1">
                    Recommended: ₹{Math.round(listing.price * 0.85).toLocaleString('en-IN')} - ₹
                    {Math.round(listing.price * 0.95).toLocaleString('en-IN')}
                  </div>
                </div>

                {offerError && (
                  <div className="rounded-xl border border-rose-500/50 bg-rose-950/40 p-2.5 text-rose-200 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
                    <span>{offerError}</span>
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Message to Seller (Optional)</label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Ready for instant payment if you can verify on video call."
                    value={offerMessage}
                    onChange={(e) => setOfferMessage(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#07080c] px-3 py-2 text-white resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsOfferModalOpen(false)}
                    className="rounded-lg px-3 py-2 text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingOffer}
                    className="rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 font-bold text-black hover:from-amber-400 hover:to-amber-500 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingOffer ? 'Submitting...' : 'Submit Offer'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* REPORT LISTING MODAL */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-rose-900/50 bg-[#0e0c16] p-6 shadow-2xl">
            <button
              onClick={() => setIsReportModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 mb-3">
              <Flag className="h-5 w-5 text-rose-400" />
              <h4 className="text-base font-bold text-white uppercase">Report Suspicious Listing</h4>
            </div>

            {reportSubmitted ? (
              <div className="py-6 text-center text-emerald-400">
                <Check className="mx-auto h-10 w-10 mb-2" />
                <div className="font-bold text-white">Report Logged</div>
                <div className="text-xs text-slate-400 mt-1">Our moderation staff will review this item.</div>
              </div>
            ) : (
              <form onSubmit={handleSubmitReport} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Reason for Report</label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#07080c] px-3 py-2 text-white"
                  >
                    <option value="Incorrect Screenshots or Level">Incorrect Screenshots or Fake Level</option>
                    <option value="Pulled Back / Recovered Account">Pulled Back / Stolen Account</option>
                    <option value="Secondary Phone Number Still Linked">Secondary Phone Number Still Linked</option>
                    <option value="Seller Asking Direct Payment Outside App">Seller Asking Direct UPI Outside App</option>
                    <option value="Other Policy Violation">Other Policy Violation</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Details & Evidence</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Provide additional details so our team can investigate..."
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#07080c] px-3 py-2 text-white resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsReportModalOpen(false)}
                    className="rounded-lg px-3 py-2 text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-rose-600 px-4 py-2 font-bold text-white hover:bg-rose-500 cursor-pointer"
                  >
                    File Report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
