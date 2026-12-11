import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  GamingListing,
  UserAccountProfile,
  ListingStatus,
  Offer,
  GameType,
} from '../types/marketplace.ts';
import { SupabaseMarketplaceService } from '../services/supabaseMarketplace.ts';
import { SupabaseProfileService } from '../services/supabaseProfile.ts';
import { SupabaseOffersService } from '../services/supabaseOffers.ts';
import { SupabaseDashboardService, FullDashboardData } from '../services/supabaseDashboard.ts';
import { SupabaseChatService } from '../services/supabaseChat.ts';
import {
  Layers,
  Tag,
  Package,
  Heart,
  MessageSquare,
  Settings,
  PlusCircle,
  CheckCircle,
  Clock,
  Trash2,
  Edit2,
  Eye,
  AlertCircle,
  Store,
  ShieldCheck,
  Check,
  X,
  Bell,
  Star,
  PauseCircle,
  XCircle,
  BadgeCheck,
  History,
  ShoppingBag,
  Inbox,
  Loader2,
  Undo2,
  RefreshCw,
} from 'lucide-react';

interface UserDashboardPageProps {
  currentUser: UserAccountProfile;
  allListings: GamingListing[];
  onNavigatePage: (page: string) => void;
  onOpenChat: (convId?: string) => void;
  onViewListing: (listingId: string) => void;
  onRefreshData: () => void;
  onToggleWishlist?: (listingId: string) => void;
  onNotification?: (msg: string) => void;
  initialTab?: string;
}

type DashboardMode = 'buyer' | 'seller';

type BuyerTabId =
  | 'overview'
  | 'purchases'
  | 'offers'
  | 'wishlist'
  | 'chats'
  | 'notifications'
  | 'reviews'
  | 'settings';

type SellerTabId =
  | 'overview'
  | 'listings'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'paused'
  | 'sold'
  | 'enquiries'
  | 'chats'
  | 'offers_received'
  | 'notifications'
  | 'settings';

export const UserDashboardPage: React.FC<UserDashboardPageProps> = ({
  currentUser,
  allListings,
  onNavigatePage,
  onOpenChat,
  onViewListing,
  onRefreshData,
  onToggleWishlist,
  onNotification,
  initialTab = 'overview',
}) => {
  const [mode, setMode] = useState<DashboardMode>(
    currentUser.role === 'seller' || currentUser.role === 'admin' ? 'seller' : 'buyer'
  );
  const [buyerTab, setBuyerTab] = useState<BuyerTabId>('overview');
  const [sellerTab, setSellerTab] = useState<SellerTabId>('overview');

  const [dashboardData, setDashboardData] = useState<FullDashboardData | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [expandedOfferHistoryId, setExpandedOfferHistoryId] = useState<string | null>(null);
  const [busyOfferId, setBusyOfferId] = useState<string | null>(null);

  // Quick edit price state
  const [editingPriceListingId, setEditingPriceListingId] = useState<string | null>(null);
  const [newPriceValue, setNewPriceValue] = useState<number>(0);

  // Settings form state
  const [nameInput, setNameInput] = useState(currentUser.name);
  const [storeNameInput, setStoreNameInput] = useState(currentUser.storeName);
  const [phoneInput, setPhoneInput] = useState(currentUser.phone);
  const [savedSettingsToast, setSavedSettingsToast] = useState(false);

  // Buyer Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [selectedReviewOrderId, setSelectedReviewOrderId] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  useEffect(() => {
    setNameInput(currentUser.name);
    setStoreNameInput(currentUser.storeName);
    setPhoneInput(currentUser.phone);
  }, [currentUser.name, currentUser.storeName, currentUser.phone]);

  // Sync deep-linked initialTab from Navbar
  useEffect(() => {
    if (initialTab === 'wishlist') {
      setMode('buyer');
      setBuyerTab('wishlist');
    } else if (initialTab === 'offers' || initialTab === 'buyer_offers') {
      setMode('buyer');
      setBuyerTab('offers');
    } else if (initialTab === 'seller_offers') {
      setMode('seller');
      setSellerTab('offers_received');
    } else if (initialTab === 'notifications') {
      setBuyerTab('notifications');
      setSellerTab('notifications');
    } else if (initialTab === 'purchases') {
      setMode('buyer');
      setBuyerTab('purchases');
    } else if (initialTab === 'listings') {
      setMode('seller');
      setSellerTab('listings');
    }
  }, [initialTab]);

  // Load real database dashboard records & stats
  const loadDashboard = useCallback(async () => {
    try {
      const data = await SupabaseDashboardService.loadFullDashboard(currentUser, allListings);
      setDashboardData(data);
    } catch (err: any) {
      setActionError(err?.message || 'Unable to load dashboard records.');
    } finally {
      setLoadingDashboard(false);
    }
  }, [currentUser, allListings]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Real-time subscriptions for notifications and conversations
  useEffect(() => {
    const unsubNotifs = SupabaseDashboardService.subscribeToNotifications(currentUser.uid, () => {
      loadDashboard();
    });
    const unsubConvs = SupabaseChatService.subscribeToUserConversations(currentUser.uid, () => {
      loadDashboard();
    });
    return () => {
      unsubNotifs();
      unsubConvs();
    };
  }, [currentUser.uid, loadDashboard]);

  // Wishlist accounts from live listings
  const wishlistListings = useMemo(() => {
    return allListings.filter((l) => currentUser.wishlist.includes(l.id));
  }, [allListings, currentUser.wishlist]);

  // Offer status transition via server-side SQL RPC
  const handleOfferTransition = async (
    offer: Offer,
    newStatus: 'accepted' | 'declined' | 'withdrawn'
  ) => {
    setActionError(null);
    setBusyOfferId(offer.id);
    try {
      await SupabaseOffersService.transitionOfferStatus({
        offer,
        newStatus,
        actor: currentUser,
      });
      await loadDashboard();
      onRefreshData();
      onNotification?.(
        newStatus === 'accepted'
          ? `Offer of ₹${offer.offeredPrice.toLocaleString('en-IN')} accepted!`
          : newStatus === 'declined'
          ? 'Offer declined.'
          : 'Offer withdrawn successfully.'
      );
    } catch (err: any) {
      setActionError(err?.message || 'Unable to update offer status.');
    } finally {
      setBusyOfferId(null);
    }
  };

  // Seller listing safe status transitions (never self-approve)
  const handleListingStatusChange = async (listingId: string, status: ListingStatus) => {
    setActionError(null);
    const isAdmin = currentUser.role === 'admin';
    if (!isAdmin && status === 'approved') {
      setActionError('Sellers cannot approve their own listings. Wait for Admin moderation.');
      return;
    }
    try {
      await SupabaseMarketplaceService.updateListing(listingId, { status }, currentUser.email, isAdmin);
      onRefreshData();
      await loadDashboard();
    } catch (err: any) {
      setActionError(err?.message || 'Unable to update listing status.');
    }
  };

  const handleDeleteListing = async (listingId: string) => {
    setActionError(null);
    try {
      await SupabaseMarketplaceService.deleteListing(listingId, currentUser.email);
      setConfirmDeleteId(null);
      onRefreshData();
      await loadDashboard();
      onNotification?.('Listing removed from your store.');
    } catch (err: any) {
      setActionError(err?.message || 'Unable to delete listing.');
    }
  };

  const handleSavePrice = async (listingId: string) => {
    setActionError(null);
    if (newPriceValue < 100) {
      setActionError('Asking price must be at least ₹100.');
      return;
    }
    try {
      await SupabaseMarketplaceService.updateListing(
        listingId,
        { price: newPriceValue },
        currentUser.email,
        currentUser.role === 'admin'
      );
      setEditingPriceListingId(null);
      onRefreshData();
      await loadDashboard();
      onNotification?.('Listing price updated.');
    } catch (err: any) {
      setActionError(err?.message || 'Unable to update price.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    try {
      await SupabaseProfileService.updateProfile(currentUser.uid, {
        fullName: nameInput.trim() || currentUser.name,
        storeName: storeNameInput.trim() || currentUser.storeName,
        phone: phoneInput.trim(),
      });
      setSavedSettingsToast(true);
      setTimeout(() => setSavedSettingsToast(false), 2500);
      onRefreshData();
      onNotification?.('Profile settings saved.');
    } catch (err: any) {
      setActionError(err?.message || 'Unable to save profile settings.');
    }
  };

  const handleMarkNotificationRead = async (notifId: string) => {
    await SupabaseDashboardService.markNotificationRead(notifId, currentUser.uid);
    await loadDashboard();
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!dashboardData) return;
    await SupabaseDashboardService.markAllNotificationsRead(
      currentUser.uid,
      dashboardData.notifications
    );
    await loadDashboard();
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dashboardData) return;
    setActionError(null);
    setIsSubmittingReview(true);
    try {
      const matchedOrder = dashboardData.buyerOrders.find((o) => o.id === selectedReviewOrderId);
      await SupabaseDashboardService.submitBuyerReview({
        user: currentUser,
        order: matchedOrder,
        rating: reviewRating,
        comment: reviewComment,
        game: (matchedOrder?.game || 'bgmi') as GameType,
        accountBought: matchedOrder?.accountTitle || 'Verified Gaming Account',
        sellerName: matchedOrder?.sellerName || 'Verified Store',
      });
      setReviewComment('');
      setReviewRating(5);
      await loadDashboard();
      onRefreshData();
      onNotification?.('Thank you! Your review has been published.');
    } catch (err: any) {
      setActionError(err?.message || 'Unable to submit review.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const buyerStats = dashboardData?.buyerStats || {
    totalPurchases: 0,
    totalSpent: 0,
    activeOffers: 0,
    acceptedOffers: 0,
    wishlistCount: currentUser.wishlist.length,
    unreadChats: 0,
    unreadNotifications: 0,
    reviewsCount: 0,
  };

  const sellerStats = dashboardData?.sellerStats || {
    totalListings: 0,
    pendingListings: 0,
    approvedListings: 0,
    rejectedListings: 0,
    pausedListings: 0,
    soldListings: 0,
    buyerEnquiries: 0,
    offersReceived: 0,
    pendingOffers: 0,
    unreadChats: 0,
    unreadNotifications: 0,
    totalRevenue: 0,
  };

  const sellerListings = dashboardData?.sellerListings || [];
  const filteredSellerListingsByTab = useMemo(() => {
    switch (sellerTab) {
      case 'pending':
        return sellerListings.filter((l) => l.status === 'pending_approval');
      case 'approved':
        return sellerListings.filter((l) => l.status === 'approved');
      case 'rejected':
        return sellerListings.filter((l) => l.status === 'rejected');
      case 'paused':
        return sellerListings.filter((l) => l.status === 'draft' || l.status === 'suspended');
      case 'sold':
        return sellerListings.filter((l) => l.status === 'sold');
      default:
        return sellerListings;
    }
  }, [sellerListings, sellerTab]);

  // Reusable Offer Table with History & Secure RPC Actions
  const renderOffersSection = (offersList: Offer[], perspective: 'buyer' | 'seller') => {
    if (offersList.length === 0) {
      return (
        <div className="rounded-xl border border-slate-800 bg-[#0d0f17] p-10 text-center text-xs text-slate-400">
          {perspective === 'buyer'
            ? 'You have not submitted any price offers yet. Open any verified account and click "Make an Offer".'
            : 'No buyer offers received yet on your listings.'}
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {offersList.map((offer) => {
          const isHistoryOpen = expandedOfferHistoryId === offer.id;
          const isPending = offer.status === 'pending' || offer.status === 'countered';
          const isBusy = busyOfferId === offer.id;

          return (
            <div
              key={offer.id}
              className="rounded-2xl border border-slate-800 bg-[#0c0e16] p-4 text-xs space-y-3 hover:border-slate-700 transition-colors"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-400">
                      {offer.game}
                    </span>
                    <button
                      onClick={() => onViewListing(offer.listingId)}
                      className="font-bold text-white text-sm hover:text-emerald-400 truncate text-left cursor-pointer"
                    >
                      {offer.listingTitle}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    <span>
                      {perspective === 'buyer' ? 'Seller:' : 'Buyer:'}{' '}
                      <strong className="text-slate-200">
                        {perspective === 'buyer' ? offer.sellerName : offer.buyerName}
                      </strong>
                    </span>
                    <span>·</span>
                    <span>
                      Listed:{' '}
                      <span className="font-mono text-slate-300">
                        ₹{offer.listingPrice.toLocaleString('en-IN')}
                      </span>
                    </span>
                    <span>·</span>
                    <span>
                      Offer:{' '}
                      <strong className="font-mono text-emerald-400 text-sm">
                        ₹{offer.offeredPrice.toLocaleString('en-IN')}
                      </strong>
                    </span>
                    <span>·</span>
                    <span className="font-mono text-slate-500">
                      {new Date(offer.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  {offer.message && (
                    <p className="text-[11px] text-slate-400 italic">&ldquo;{offer.message}&rdquo;</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span
                    className={`rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase border ${
                      offer.status === 'accepted'
                        ? 'bg-emerald-950/70 text-emerald-400 border-emerald-500/40'
                        : offer.status === 'declined'
                        ? 'bg-rose-950/70 text-rose-400 border-rose-500/40'
                        : offer.status === 'withdrawn'
                        ? 'bg-slate-900 text-slate-400 border-slate-700'
                        : 'bg-amber-950/70 text-amber-300 border-amber-500/40'
                    }`}
                  >
                    {offer.status}
                  </span>

                  {/* Seller Server-Enforced Accept / Reject */}
                  {perspective === 'seller' && isPending && (
                    <>
                      <button
                        disabled={isBusy}
                        onClick={() => handleOfferTransition(offer, 'accepted')}
                        className="flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-black hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Accept
                      </button>
                      <button
                        disabled={isBusy}
                        onClick={() => handleOfferTransition(offer, 'declined')}
                        className="flex items-center gap-1 rounded-lg border border-rose-800 bg-rose-950/50 px-3 py-1.5 font-bold text-rose-300 hover:bg-rose-900 disabled:opacity-50 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </>
                  )}

                  {/* Buyer Server-Enforced Withdraw (Pending Offers Only) */}
                  {perspective === 'buyer' && offer.status === 'pending' && (
                    <button
                      disabled={isBusy}
                      onClick={() => handleOfferTransition(offer, 'withdrawn')}
                      className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-bold text-slate-300 hover:border-amber-500/50 hover:text-amber-300 disabled:opacity-50 cursor-pointer"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      Withdraw Offer
                    </button>
                  )}

                  <button
                    onClick={() => setExpandedOfferHistoryId(isHistoryOpen ? null : offer.id)}
                    className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <History className="h-3.5 w-3.5 text-cyan-400" />
                    <span>History ({offer.history?.length || 1})</span>
                  </button>
                </div>
              </div>

              {/* Immutable Offer History Timeline */}
              {isHistoryOpen && (
                <div className="border-t border-slate-800/80 pt-3 mt-2 space-y-2">
                  <div className="text-[10px] font-mono uppercase text-slate-500">
                    Offer Audit History (Locked Amount &amp; Participants)
                  </div>
                  <div className="space-y-1.5">
                    {(offer.history || []).map((evt) => (
                      <div
                        key={evt.id}
                        className="flex items-center justify-between rounded-lg bg-[#080a10] border border-slate-800/80 px-3 py-2 text-[11px]"
                      >
                        <div>
                          <span className="font-bold text-white">{evt.actorName}</span>{' '}
                          <span className="text-slate-400">→</span>{' '}
                          <span className="font-bold uppercase text-emerald-400">{evt.newStatus}</span>
                          {evt.note && <span className="text-slate-400"> · {evt.note}</span>}
                        </div>
                        <span className="font-mono text-[10px] text-slate-500">
                          {new Date(evt.createdAt).toLocaleString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // Reusable Listings Table for Seller Dashboard status tabs
  const renderSellerListingsTable = (items: GamingListing[], emptyTitle: string) => {
    if (items.length === 0) {
      return (
        <div className="rounded-2xl border border-slate-800 bg-[#0d0f17] p-10 text-center text-xs space-y-3">
          <Store className="mx-auto h-10 w-10 text-slate-600" />
          <h3 className="text-base font-bold text-white">{emptyTitle}</h3>
          <p className="text-slate-400 max-w-sm mx-auto">
            No listings currently match this status in your seller inventory.
          </p>
          <button
            onClick={() => onNavigatePage('sell')}
            className="rounded-xl bg-emerald-500 px-5 py-2.5 font-bold text-black hover:bg-emerald-400 cursor-pointer"
          >
            Add New Account
          </button>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0c0e16]">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#07080f] text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
            <tr>
              <th className="p-3.5">Game &amp; Title</th>
              <th className="p-3.5">Price</th>
              <th className="p-3.5">Views &amp; Saves</th>
              <th className="p-3.5">Moderation Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {items.map((listing) => (
              <tr key={listing.id} className="hover:bg-slate-900/40 transition-colors">
                <td className="p-3.5">
                  <div className="font-bold text-white truncate max-w-sm">{listing.title}</div>
                  <div className="text-[10px] text-emerald-400 font-mono">
                    {listing.gameTitle} · ID: {listing.id.slice(0, 12)}
                  </div>
                </td>

                <td className="p-3.5 font-mono">
                  {editingPriceListingId === listing.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        value={newPriceValue}
                        onChange={(e) => setNewPriceValue(Number(e.target.value))}
                        className="w-24 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-white text-xs font-mono"
                      />
                      <button
                        onClick={() => handleSavePrice(listing.id)}
                        className="rounded bg-emerald-500 p-1 text-black hover:bg-emerald-400 cursor-pointer"
                      >
                        <Check className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => setEditingPriceListingId(null)}
                        className="rounded bg-slate-800 p-1 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">
                        ₹{listing.price.toLocaleString('en-IN')}
                      </span>
                      {listing.status !== 'sold' && (
                        <button
                          onClick={() => {
                            setEditingPriceListingId(listing.id);
                            setNewPriceValue(listing.price);
                          }}
                          className="text-slate-500 hover:text-emerald-400 cursor-pointer"
                          title="Update Price"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  )}
                </td>

                <td className="p-3.5 font-mono text-slate-400 text-[11px]">
                  <span>{listing.viewsCount} views</span> · <span>{listing.savesCount} saves</span>
                </td>

                <td className="p-3.5">
                  <div className="flex flex-col gap-1.5 items-start">
                    <span
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[10px] font-bold uppercase ${
                        listing.status === 'approved'
                          ? 'bg-emerald-950/70 text-emerald-400 border border-emerald-500/40'
                          : listing.status === 'pending_approval'
                          ? 'bg-amber-950/70 text-amber-400 border border-amber-500/40'
                          : listing.status === 'sold'
                          ? 'bg-cyan-950/70 text-cyan-300 border border-cyan-500/40'
                          : listing.status === 'draft'
                          ? 'bg-slate-900 text-slate-400 border border-slate-700'
                          : 'bg-rose-950/70 text-rose-400 border border-rose-500/40'
                      }`}
                    >
                      {listing.status === 'approved'
                        ? 'Approved · Live'
                        : listing.status === 'pending_approval'
                        ? 'Pending Approval'
                        : listing.status === 'sold'
                        ? 'Sold'
                        : listing.status === 'draft'
                        ? 'Paused'
                        : 'Rejected'}
                    </span>

                    <div className="flex flex-wrap gap-1.5">
                      {listing.status === 'approved' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleListingStatusChange(listing.id, 'sold')}
                            className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300 hover:border-emerald-500 hover:text-white cursor-pointer"
                          >
                            Mark Sold
                          </button>
                          <button
                            type="button"
                            onClick={() => handleListingStatusChange(listing.id, 'draft')}
                            className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-400 hover:text-white cursor-pointer"
                          >
                            Pause
                          </button>
                        </>
                      )}
                      {(listing.status === 'draft' || listing.status === 'rejected') && (
                        <button
                          type="button"
                          onClick={() => handleListingStatusChange(listing.id, 'pending_approval')}
                          className="rounded border border-amber-500/40 bg-amber-950/30 px-2 py-0.5 text-[10px] font-semibold text-amber-300 hover:bg-amber-950/60 cursor-pointer"
                        >
                          Resubmit for Review
                        </button>
                      )}
                    </div>

                    {listing.approvalNotes && listing.status === 'rejected' && (
                      <span className="text-[10px] text-rose-300 max-w-xs">
                        Moderator Note: {listing.approvalNotes}
                      </span>
                    )}
                  </div>
                </td>

                <td className="p-3.5 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => onViewListing(listing.id)}
                      className="rounded p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                      title="View Listing"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    {confirmDeleteId === listing.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleDeleteListing(listing.id)}
                          className="rounded bg-rose-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded bg-slate-800 px-2 py-1 text-[10px] text-slate-300 hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(listing.id)}
                        className="rounded p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 cursor-pointer"
                        title="Delete Listing"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // Reusable Conversations / Enquiries List
  const renderConversationsList = (
    convs: FullDashboardData['conversations'],
    perspective: 'buyer' | 'seller' | 'all'
  ) => {
    const filtered = convs.filter((c) => {
      const isSeller =
        c.sellerId === currentUser.uid ||
        (Boolean(c.sellerEmail) && c.sellerEmail.toLowerCase() === currentUser.email.toLowerCase());
      if (perspective === 'seller') return isSeller;
      if (perspective === 'buyer') return !isSeller;
      return true;
    });

    if (filtered.length === 0) {
      return (
        <div className="rounded-xl border border-slate-800 bg-[#0d0f17] p-10 text-center text-xs text-slate-400">
          No conversations found here yet.
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        {filtered.map((conv) => {
          const isSeller =
            conv.sellerId === currentUser.uid ||
            (Boolean(conv.sellerEmail) &&
              conv.sellerEmail.toLowerCase() === currentUser.email.toLowerCase());
          const otherName = isSeller ? conv.buyerName : conv.sellerName;
          const unread = isSeller ? conv.sellerUnread : conv.buyerUnread;

          return (
            <div
              key={conv.id}
              className="rounded-xl border border-slate-800 bg-[#0c0e16] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-emerald-500/40 transition-colors text-xs"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">{otherName}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 uppercase">
                    {isSeller ? 'Buyer Enquiry' : 'Seller Store'}
                  </span>
                  {unread > 0 && (
                    <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-black">
                      {unread} new
                    </span>
                  )}
                  {conv.status === 'blocked' && (
                    <span className="rounded bg-rose-950 text-rose-400 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                      Blocked
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-mono text-emerald-400 truncate">
                  {conv.listingTitle} · ₹{conv.listingPrice.toLocaleString('en-IN')}
                </div>
                <div className="text-slate-400 truncate">{conv.lastMessage}</div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-[10px] text-slate-500">
                  {new Date(conv.lastMessageTimestamp).toLocaleString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <button
                  onClick={() => onOpenChat(conv.id)}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-black hover:bg-emerald-400 cursor-pointer"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Open Live Chat</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Reusable Notifications List
  const renderNotificationsPanel = () => {
    const notifications = dashboardData?.notifications || [];
    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Notifications Center</h2>
            <p className="text-xs text-slate-400">Real-time updates for offers, messages, and listings.</p>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllNotificationsRead}
              className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-3 py-1.5 text-xs font-bold text-emerald-400 hover:bg-emerald-950/60 cursor-pointer"
            >
              Mark All Read ({unreadCount})
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#0d0f17] p-10 text-center text-xs text-slate-400">
            You&apos;re all caught up! No notifications right now.
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-4 text-xs flex items-start justify-between gap-3 transition-colors ${
                  n.isRead
                    ? 'border-slate-800/80 bg-[#0a0c13] text-slate-400'
                    : 'border-emerald-500/40 bg-emerald-950/15 text-slate-200'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-emerald-400" />}
                    <span className="font-bold text-white">{n.title}</span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase font-mono text-slate-400">
                      {n.type}
                    </span>
                  </div>
                  <p className="text-slate-300">{n.message}</p>
                  <span className="text-[10px] font-mono text-slate-500 block">
                    {new Date(n.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>

                {!n.isRead && (
                  <button
                    onClick={() => handleMarkNotificationRead(n.id)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white shrink-0 cursor-pointer"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Reusable Settings Form
  const renderSettingsPanel = (heading: string) => (
    <form
      onSubmit={handleSaveSettings}
      className="max-w-xl mx-auto rounded-2xl border border-slate-800 bg-[#0b0d14] p-6 space-y-4 text-xs"
    >
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <h2 className="font-bold text-white text-sm">{heading}</h2>
        {savedSettingsToast && (
          <span className="text-emerald-400 font-bold flex items-center gap-1">
            <Check className="h-3.5 w-3.5" /> Saved to Supabase!
          </span>
        )}
      </div>

      <div>
        <label className="block text-slate-400 mb-1">Full Name (Public Display Name)</label>
        <input
          type="text"
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-bold"
        />
      </div>

      <div>
        <label className="block text-slate-400 mb-1">Store / Public Trader Name</label>
        <input
          type="text"
          value={storeNameInput}
          onChange={(e) => setStoreNameInput(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-bold"
        />
      </div>

      <div>
        <label className="block text-slate-400 mb-1">Private Account Email (Never Shown Publicly)</label>
        <input
          type="text"
          disabled
          value={currentUser.email}
          className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-slate-500 font-mono"
        />
      </div>

      <div>
        <label className="block text-slate-400 mb-1">Private Escrow Contact Phone (Admin/Escrow Only)</label>
        <input
          type="tel"
          value={phoneInput}
          onChange={(e) => setPhoneInput(e.target.value)}
          placeholder="e.g. +91 98201 44829"
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
        />
      </div>

      <div className="pt-2 flex justify-end">
        <button
          type="submit"
          className="rounded-xl bg-emerald-500 px-5 py-2.5 font-bold text-black hover:bg-emerald-400 cursor-pointer"
        >
          Save Profile Changes
        </button>
      </div>
    </form>
  );

  const buyerTabs: { id: BuyerTabId; label: string; icon: any; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: Layers },
    { id: 'purchases', label: 'My Purchases', icon: Package, badge: buyerStats.totalPurchases },
    { id: 'offers', label: 'My Offers', icon: Tag, badge: dashboardData?.buyerOffers.length || 0 },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, badge: wishlistListings.length },
    { id: 'chats', label: 'My Chats', icon: MessageSquare, badge: buyerStats.unreadChats },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: buyerStats.unreadNotifications },
    { id: 'reviews', label: 'My Reviews', icon: Star, badge: buyerStats.reviewsCount },
    { id: 'settings', label: 'Account Settings', icon: Settings },
  ];

  const sellerTabs: { id: SellerTabId; label: string; icon: any; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: Layers },
    { id: 'listings', label: 'My Listings', icon: Store, badge: sellerStats.totalListings },
    { id: 'pending', label: 'Pending Listings', icon: Clock, badge: sellerStats.pendingListings },
    { id: 'approved', label: 'Approved Listings', icon: CheckCircle, badge: sellerStats.approvedListings },
    { id: 'rejected', label: 'Rejected Listings', icon: XCircle, badge: sellerStats.rejectedListings },
    { id: 'paused', label: 'Paused Listings', icon: PauseCircle, badge: sellerStats.pausedListings },
    { id: 'sold', label: 'Sold Listings', icon: BadgeCheck, badge: sellerStats.soldListings },
    { id: 'enquiries', label: 'Buyer Enquiries', icon: Inbox, badge: sellerStats.buyerEnquiries },
    { id: 'chats', label: 'My Chats', icon: MessageSquare, badge: sellerStats.unreadChats },
    { id: 'offers_received', label: 'Offers Received', icon: Tag, badge: sellerStats.pendingOffers || sellerStats.offersReceived },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: sellerStats.unreadNotifications },
    { id: 'settings', label: 'Profile Settings', icon: Settings },
  ];

  return (
    <div className="mx-auto max-w-7xl py-8 px-4 sm:px-6 space-y-6 animate-in fade-in">
      {/* Top Identity & Mode Switcher */}
      <div className="rounded-2xl border border-slate-800 bg-[#0a0c14] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-purple-500/20 border border-emerald-500/40 text-emerald-400 font-black text-xl shadow-[0_0_15px_rgba(16,185,129,0.25)]">
            {(currentUser.storeName || currentUser.name).charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-white">{currentUser.storeName || currentUser.name}</h1>
              {currentUser.verificationBadge && (
                <span className="flex items-center gap-1 rounded bg-emerald-950/80 text-emerald-400 text-[10px] font-bold px-2 py-0.5 border border-emerald-500/40">
                  <ShieldCheck className="h-3 w-3" />
                  <span>Verified Trader</span>
                </span>
              )}
            </div>
            <div className="text-xs text-slate-400 font-mono mt-0.5">
              Signed in as <span className="text-slate-200">{currentUser.name}</span> · Member since{' '}
              {currentUser.joinedDate}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Buyer / Seller Workspace Toggle */}
          <div className="flex rounded-xl border border-slate-800 bg-[#06070c] p-1">
            <button
              onClick={() => setMode('buyer')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-black transition-all cursor-pointer ${
                mode === 'buyer'
                  ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Buyer Dashboard</span>
            </button>
            <button
              onClick={() => setMode('seller')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-black transition-all cursor-pointer ${
                mode === 'seller'
                  ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              <span>Seller Dashboard</span>
            </button>
          </div>

          <button
            onClick={() => onNavigatePage('sell')}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-400 hover:bg-emerald-500 hover:text-black transition-all cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Add New Account</span>
          </button>

          <button
            onClick={loadDashboard}
            className="rounded-xl border border-slate-800 bg-slate-900 p-2.5 text-slate-400 hover:text-emerald-400 cursor-pointer"
            title="Refresh live database stats"
          >
            <RefreshCw className={`h-4 w-4 ${loadingDashboard ? 'animate-spin text-emerald-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Inline Action Error Banner */}
      {actionError && (
        <div className="rounded-xl border border-rose-500/50 bg-rose-950/40 p-3.5 text-xs text-rose-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError(null)} className="text-rose-300 hover:text-white cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Workspace Split: Responsive Sidebar + Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Navigation Column */}
        <aside className="lg:col-span-3">
          <div className="rounded-2xl border border-slate-800 bg-[#0b0d14] p-3 space-y-1">
            <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-500">
              {mode === 'buyer' ? 'Buyer Controls' : 'Seller Studio'}
            </div>

            {mode === 'buyer' ? (
              buyerTabs.map((tab) => {
                const Icon = tab.icon;
                const active = buyerTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setBuyerTab(tab.id)}
                    className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      <span>{tab.label}</span>
                    </span>
                    {typeof tab.badge === 'number' && tab.badge > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-black ${
                          active ? 'bg-black/20 text-black' : 'bg-slate-800 text-emerald-400'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })
            ) : (
              <>
                {sellerTabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = sellerTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setSellerTab(tab.id)}
                      className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                          : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4" />
                        <span>{tab.label}</span>
                      </span>
                      {typeof tab.badge === 'number' && tab.badge > 0 && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-black ${
                            active ? 'bg-black/20 text-black' : 'bg-slate-800 text-emerald-400'
                          }`}
                        >
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
                <button
                  onClick={() => onNavigatePage('sell')}
                  className="w-full mt-2 flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/20 px-3 py-2.5 text-xs font-black text-emerald-400 hover:bg-emerald-500 hover:text-black transition-all cursor-pointer"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Add New Account</span>
                </button>
              </>
            )}
          </div>
        </aside>

        {/* Right Main Content Area */}
        <section className="lg:col-span-9 space-y-6">
          {loadingDashboard && !dashboardData ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0b0d14] p-16 text-center text-xs text-slate-400 flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
              <span>Loading real-time dashboard statistics from database...</span>
            </div>
          ) : mode === 'buyer' ? (
            <>
              {/* BUYER TAB 1: OVERVIEW */}
              {buyerTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">My Purchases</span>
                      <span className="text-3xl font-mono font-black text-white">{buyerStats.totalPurchases}</span>
                      <span className="block text-[10px] text-emerald-400 font-mono mt-1">
                        ₹{buyerStats.totalSpent.toLocaleString('en-IN')} total
                      </span>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">Active Offers</span>
                      <span className="text-3xl font-mono font-black text-amber-400">{buyerStats.activeOffers}</span>
                      <span className="block text-[10px] text-slate-400 mt-1">
                        {buyerStats.acceptedOffers} accepted
                      </span>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">Wishlist Saved</span>
                      <span className="text-3xl font-mono font-black text-pink-400">{buyerStats.wishlistCount}</span>
                      <span className="block text-[10px] text-slate-400 mt-1">Tracked accounts</span>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">Unread Messages</span>
                      <span className="text-3xl font-mono font-black text-emerald-400">{buyerStats.unreadChats}</span>
                      <span className="block text-[10px] text-slate-400 mt-1">
                        {buyerStats.unreadNotifications} alerts unread
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="rounded-2xl border border-slate-800 bg-[#0b0d15] p-5 space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-white uppercase tracking-wider">Recent Offers Sent</h3>
                        <button onClick={() => setBuyerTab('offers')} className="text-emerald-400 hover:underline cursor-pointer">
                          Manage All
                        </button>
                      </div>
                      {(dashboardData?.buyerOffers || []).length === 0 ? (
                        <p className="text-slate-500 py-4 text-center">No active offers submitted yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {(dashboardData?.buyerOffers || []).slice(0, 3).map((o) => (
                            <div
                              key={o.id}
                              className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-white truncate">{o.listingTitle}</div>
                                <div className="text-[11px] font-mono text-emerald-400">
                                  ₹{o.offeredPrice.toLocaleString('en-IN')}
                                </div>
                              </div>
                              <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-300">
                                {o.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-[#0b0d15] p-5 space-y-3 text-xs flex flex-col justify-between">
                      <div>
                        <h3 className="font-bold text-white uppercase tracking-wider mb-1">Realtime Live Chat</h3>
                        <p className="text-slate-400 leading-relaxed">
                          Negotiate directly with verified sellers inside private, participant-only chats with zero phone/email exposure.
                        </p>
                      </div>
                      <button
                        onClick={() => onOpenChat()}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 font-black text-black hover:bg-emerald-400 cursor-pointer"
                      >
                        <MessageSquare className="h-4 w-4" />
                        <span>Open Live Messenger</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* BUYER TAB 2: MY PURCHASES */}
              {buyerTab === 'purchases' && (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-white">My Escrow Purchases</h2>
                  {(dashboardData?.buyerOrders || []).length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f17] p-10 text-center text-xs text-slate-400 space-y-3">
                      <Package className="mx-auto h-10 w-10 text-slate-600" />
                      <p>You haven&apos;t purchased any gaming accounts yet.</p>
                      <button
                        onClick={() => onNavigatePage('browse')}
                        className="rounded-xl bg-emerald-500 px-5 py-2 font-bold text-black hover:bg-emerald-400 cursor-pointer"
                      >
                        Explore Marketplace
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0c0e16]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#07080f] text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                          <tr>
                            <th className="p-3.5">Order ID</th>
                            <th className="p-3.5">Account</th>
                            <th className="p-3.5">Amount</th>
                            <th className="p-3.5">Payment</th>
                            <th className="p-3.5">Escrow Status</th>
                            <th className="p-3.5 text-right">Review</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60">
                          {(dashboardData?.buyerOrders || []).map((ord) => (
                            <tr key={ord.id} className="hover:bg-slate-900/40">
                              <td className="p-3.5 font-mono text-emerald-400 font-bold">{ord.id}</td>
                              <td className="p-3.5">
                                <div className="font-bold text-white truncate max-w-xs">{ord.accountTitle}</div>
                                <div className="text-[10px] text-slate-500">{ord.sellerName || 'Verified Store'}</div>
                              </td>
                              <td className="p-3.5 font-mono text-white">₹{ord.price.toLocaleString('en-IN')}</td>
                              <td className="p-3.5">
                                <span className="rounded bg-emerald-950 text-emerald-400 text-[10px] font-bold px-2 py-0.5 uppercase">
                                  {ord.paymentStatus}
                                </span>
                              </td>
                              <td className="p-3.5 font-semibold text-slate-300 uppercase text-[11px]">
                                {ord.orderStatus.replace(/_/g, ' ')}
                              </td>
                              <td className="p-3.5 text-right">
                                <button
                                  onClick={() => {
                                    setSelectedReviewOrderId(ord.id);
                                    setBuyerTab('reviews');
                                  }}
                                  className="rounded-lg border border-amber-500/40 bg-amber-950/20 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-950/50 cursor-pointer"
                                >
                                  Write Review
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* BUYER TAB 3: MY OFFERS */}
              {buyerTab === 'offers' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">My Submitted Offers</h2>
                    <p className="text-xs text-slate-400">
                      Track real-time offer status, review immutable offer history, or withdraw pending offers.
                    </p>
                  </div>
                  {renderOffersSection(dashboardData?.buyerOffers || [], 'buyer')}
                </div>
              )}

              {/* BUYER TAB 4: WISHLIST */}
              {buyerTab === 'wishlist' && (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-white">Saved Accounts (Wishlist)</h2>
                  {wishlistListings.length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f17] p-10 text-center text-xs text-slate-400">
                      Your wishlist is empty. Tap the heart icon on any account card to track it here.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {wishlistListings.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-slate-800 bg-[#0b0d14] p-4 text-xs space-y-3 hover:border-emerald-500/50 transition-all"
                        >
                          <div
                            onClick={() => onViewListing(item.id)}
                            className="aspect-[16/10] rounded-lg overflow-hidden bg-black cursor-pointer"
                          >
                            <img src={item.screenshots[0]} alt={item.title} className="h-full w-full object-cover" />
                          </div>
                          <div>
                            <span className="text-[10px] text-emerald-400 font-bold uppercase">{item.gameTitle}</span>
                            <h4
                              onClick={() => onViewListing(item.id)}
                              className="font-bold text-white text-sm truncate cursor-pointer hover:text-emerald-400"
                            >
                              {item.title}
                            </h4>
                            <div className="flex items-center justify-between mt-2">
                              <span className="font-mono text-emerald-400 font-bold text-sm">
                                ₹{item.price.toLocaleString('en-IN')}
                              </span>
                              {onToggleWishlist && (
                                <button
                                  onClick={() => onToggleWishlist(item.id)}
                                  className="text-rose-400 hover:text-rose-300 text-[11px] font-semibold cursor-pointer"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* BUYER TAB 5: MY CHATS */}
              {buyerTab === 'chats' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-bold text-white">My Buyer Chats</h2>
                      <p className="text-xs text-slate-400">Live Supabase Realtime private chats with sellers.</p>
                    </div>
                    <button
                      onClick={() => onOpenChat()}
                      className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-400 cursor-pointer"
                    >
                      Open Live Messenger
                    </button>
                  </div>
                  {renderConversationsList(dashboardData?.conversations || [], 'buyer')}
                </div>
              )}

              {/* BUYER TAB 6: NOTIFICATIONS */}
              {buyerTab === 'notifications' && renderNotificationsPanel()}

              {/* BUYER TAB 7: MY REVIEWS */}
              {buyerTab === 'reviews' && (
                <div className="space-y-6">
                  <h2 className="text-lg font-bold text-white">My Reviews</h2>

                  {/* Submit New Review Form */}
                  <form
                    onSubmit={handleSubmitReview}
                    className="rounded-2xl border border-slate-800 bg-[#0b0d14] p-5 space-y-4 text-xs"
                  >
                    <h3 className="font-bold text-white uppercase tracking-wider">Leave a Verified Buyer Review</h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">Select Purchase (Optional in Preview)</label>
                        <select
                          value={selectedReviewOrderId}
                          onChange={(e) => setSelectedReviewOrderId(e.target.value)}
                          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                        >
                          <option value="">General Verified Experience</option>
                          {(dashboardData?.buyerOrders || []).map((ord) => (
                            <option key={ord.id} value={ord.id}>
                              {ord.accountTitle} ({ord.id})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-400 mb-1">Star Rating</label>
                        <div className="flex items-center gap-1.5 pt-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setReviewRating(star)}
                              className="p-1 cursor-pointer"
                            >
                              <Star
                                className={`h-5 w-5 ${
                                  star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">Your Review</label>
                      <textarea
                        rows={3}
                        required
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Share how smooth the account verification and handover process was..."
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white resize-none"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={isSubmittingReview}
                        className="rounded-xl bg-emerald-500 px-5 py-2 font-bold text-black hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                      >
                        {isSubmittingReview ? 'Submitting...' : 'Publish Review'}
                      </button>
                    </div>
                  </form>

                  {/* Submitted Reviews List */}
                  {(dashboardData?.myReviews || []).length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f17] p-8 text-center text-xs text-slate-400">
                      You have not submitted any reviews yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {(dashboardData?.myReviews || []).map((rev) => (
                        <div key={rev.id} className="rounded-xl border border-slate-800 bg-[#0c0e16] p-4 text-xs space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white">{rev.accountBought}</span>
                              <span className="text-amber-400 font-mono font-bold">
                                {'★'.repeat(rev.rating)}
                              </span>
                            </div>
                            <span className="text-[10px] font-mono text-slate-500">{rev.date}</span>
                          </div>
                          <p className="text-slate-300">{rev.comment}</p>
                          <div className="text-[10px] text-slate-500">Seller: {rev.sellerName}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* BUYER TAB 8: ACCOUNT SETTINGS */}
              {buyerTab === 'settings' && renderSettingsPanel('Buyer Account Settings')}
            </>
          ) : (
            <>
              {/* SELLER TAB 1: OVERVIEW */}
              {sellerTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 text-xs">
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">Total Listings</span>
                      <span className="text-3xl font-mono font-black text-white">{sellerStats.totalListings}</span>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">Approved Live</span>
                      <span className="text-3xl font-mono font-black text-emerald-400">{sellerStats.approvedListings}</span>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">Pending Review</span>
                      <span className="text-3xl font-mono font-black text-amber-400">{sellerStats.pendingListings}</span>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">Sold Accounts</span>
                      <span className="text-3xl font-mono font-black text-cyan-400">{sellerStats.soldListings}</span>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">Rejected / Paused</span>
                      <span className="text-2xl font-mono font-black text-rose-400">
                        {sellerStats.rejectedListings} / {sellerStats.pausedListings}
                      </span>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">Buyer Enquiries</span>
                      <span className="text-2xl font-mono font-black text-white">{sellerStats.buyerEnquiries}</span>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">Offers Received</span>
                      <span className="text-2xl font-mono font-black text-amber-300">
                        {sellerStats.offersReceived}
                      </span>
                      <span className="block text-[10px] text-slate-400">{sellerStats.pendingOffers} pending</span>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
                      <span className="text-slate-500 block text-[10px] uppercase font-semibold">Completed Revenue</span>
                      <span className="text-2xl font-mono font-black text-emerald-400">
                        ₹{sellerStats.totalRevenue.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="rounded-2xl border border-slate-800 bg-[#0b0d15] p-5 space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-white uppercase tracking-wider">Latest Offers Received</h3>
                        <button
                          onClick={() => setSellerTab('offers_received')}
                          className="text-emerald-400 hover:underline cursor-pointer"
                        >
                          Respond
                        </button>
                      </div>
                      {(dashboardData?.sellerOffers || []).length === 0 ? (
                        <p className="text-slate-500 py-4 text-center">No offers received yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {(dashboardData?.sellerOffers || []).slice(0, 3).map((o) => (
                            <div
                              key={o.id}
                              className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-white truncate">{o.listingTitle}</div>
                                <div className="text-[11px] font-mono text-emerald-400">
                                  ₹{o.offeredPrice.toLocaleString('en-IN')} from {o.buyerName}
                                </div>
                              </div>
                              <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-300">
                                {o.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-[#0b0d15] p-5 space-y-3 text-xs flex flex-col justify-between">
                      <div>
                        <h3 className="font-bold text-white uppercase tracking-wider mb-1">Buyer Enquiries Desk</h3>
                        <p className="text-slate-400 leading-relaxed">
                          You have <strong className="text-emerald-400">{sellerStats.unreadChats}</strong> unread buyer
                          messages across <strong className="text-white">{sellerStats.buyerEnquiries}</strong> enquiries.
                        </p>
                      </div>
                      <button
                        onClick={() => onOpenChat()}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 font-black text-black hover:bg-emerald-400 cursor-pointer"
                      >
                        <MessageSquare className="h-4 w-4" />
                        <span>Reply in Live Chat</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* SELLER LISTING STATUS TABS */}
              {['listings', 'pending', 'approved', 'rejected', 'paused', 'sold'].includes(sellerTab) && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-white">
                      {sellerTab === 'listings'
                        ? `All My Listings (${sellerListings.length})`
                        : sellerTab === 'pending'
                        ? `Pending Approval Listings (${sellerStats.pendingListings})`
                        : sellerTab === 'approved'
                        ? `Approved & Live Listings (${sellerStats.approvedListings})`
                        : sellerTab === 'rejected'
                        ? `Rejected Listings (${sellerStats.rejectedListings})`
                        : sellerTab === 'paused'
                        ? `Paused / Draft Listings (${sellerStats.pausedListings})`
                        : `Sold Listings Archive (${sellerStats.soldListings})`}
                    </h2>
                    <button
                      onClick={() => onNavigatePage('sell')}
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-black hover:bg-emerald-400 cursor-pointer"
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      <span>Add New Account</span>
                    </button>
                  </div>
                  {renderSellerListingsTable(
                    filteredSellerListingsByTab,
                    sellerTab === 'listings' ? 'No Listings Published Yet' : `No ${sellerTab} listings`
                  )}
                </div>
              )}

              {/* SELLER TAB: BUYER ENQUIRIES */}
              {sellerTab === 'enquiries' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">Buyer Enquiries</h2>
                    <p className="text-xs text-slate-400">
                      Interested buyers who initiated private enquiries on your gaming accounts.
                    </p>
                  </div>
                  {renderConversationsList(dashboardData?.sellerEnquiries || [], 'seller')}
                </div>
              )}

              {/* SELLER TAB: MY CHATS */}
              {sellerTab === 'chats' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-bold text-white">Seller Live Chats</h2>
                      <p className="text-xs text-slate-400">Real-time conversations with prospective buyers.</p>
                    </div>
                    <button
                      onClick={() => onOpenChat()}
                      className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-400 cursor-pointer"
                    >
                      Open Live Messenger
                    </button>
                  </div>
                  {renderConversationsList(dashboardData?.conversations || [], 'seller')}
                </div>
              )}

              {/* SELLER TAB: OFFERS RECEIVED */}
              {sellerTab === 'offers_received' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">Offers Received</h2>
                    <p className="text-xs text-slate-400">
                      Accept or reject buyer price offers securely through server-verified status transitions.
                    </p>
                  </div>
                  {renderOffersSection(dashboardData?.sellerOffers || [], 'seller')}
                </div>
              )}

              {/* SELLER TAB: NOTIFICATIONS */}
              {sellerTab === 'notifications' && renderNotificationsPanel()}

              {/* SELLER TAB: PROFILE SETTINGS */}
              {sellerTab === 'settings' && renderSettingsPanel('Seller Store & Profile Settings')}
            </>
          )}
        </section>
      </div>
    </div>
  );
};
