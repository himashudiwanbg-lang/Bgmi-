import React, { useState, useMemo } from 'react';
import {
  GamingListing,
  Order,
  Offer,
  UserAccountProfile,
  ListingStatus,
} from '../types/marketplace.ts';
import { MarketplaceStore } from '../services/marketplaceStore.ts';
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
  TrendingUp,
  Store,
  DollarSign,
  ShieldCheck,
  Check,
  X,
  ArrowRight,
} from 'lucide-react';

interface UserDashboardPageProps {
  currentUser: UserAccountProfile;
  allListings: GamingListing[];
  onNavigatePage: (page: string) => void;
  onOpenChat: (convId?: string) => void;
  onViewListing: (listingId: string) => void;
  onRefreshData: () => void;
  initialTab?: string;
}

export const UserDashboardPage: React.FC<UserDashboardPageProps> = ({
  currentUser,
  allListings,
  onNavigatePage,
  onOpenChat,
  onViewListing,
  onRefreshData,
  initialTab = 'overview',
}) => {
  const [activeTab, setActiveTab] = useState(initialTab);

  // Offers state
  const offers = useMemo(() => {
    return MarketplaceStore.getOffers(currentUser.email);
  }, [currentUser, allListings]);

  // Purchases / Orders state
  const purchases = useMemo(() => {
    return MarketplaceStore.getOrders(currentUser.email);
  }, [currentUser]);

  // Listings owned by this user
  const myListings = useMemo(() => {
    const clean = currentUser.email.toLowerCase();
    return allListings.filter(
      (l) =>
        (l.sellerEmail && l.sellerEmail.toLowerCase() === clean) ||
        l.sellerId === currentUser.uid
    );
  }, [allListings, currentUser]);

  // Wishlist accounts
  const wishlistListings = useMemo(() => {
    return allListings.filter((l) => currentUser.wishlist.includes(l.id));
  }, [allListings, currentUser.wishlist]);

  // Settings form state
  const [nameInput, setNameInput] = useState(currentUser.name);
  const [storeNameInput, setStoreNameInput] = useState(currentUser.storeName);
  const [phoneInput, setPhoneInput] = useState(currentUser.phone);
  const [savedSettingsToast, setSavedSettingsToast] = useState(false);

  // Quick edit price state
  const [editingPriceListingId, setEditingPriceListingId] = useState<string | null>(null);
  const [newPriceValue, setNewPriceValue] = useState<number>(0);

  // Handle Offer accept / decline
  const handleOfferResponse = (offerId: string, status: 'accepted' | 'declined') => {
    MarketplaceStore.updateOfferStatus(offerId, status);
    onRefreshData();
  };

  // Handle Listing Status change
  const handleListingStatusChange = async (listingId: string, status: ListingStatus) => {
    await MarketplaceStore.updateListing(listingId, { status }, currentUser.email);
    onRefreshData();
  };

  // Handle Delete Listing
  const handleDeleteListing = async (listingId: string) => {
    if (window.confirm('Are you sure you want to delete this listing from your store?')) {
      await MarketplaceStore.deleteListing(listingId, currentUser.email);
      onRefreshData();
    }
  };

  // Handle Save Price
  const handleSavePrice = async (listingId: string) => {
    if (newPriceValue > 0) {
      await MarketplaceStore.updateListing(listingId, { price: newPriceValue }, currentUser.email);
      setEditingPriceListingId(null);
      onRefreshData();
    }
  };

  // Save Settings
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: UserAccountProfile = {
      ...currentUser,
      name: nameInput.trim() || currentUser.name,
      storeName: storeNameInput.trim() || currentUser.storeName,
      phone: phoneInput.trim(),
    };
    MarketplaceStore.setCurrentUser(updated);
    setSavedSettingsToast(true);
    setTimeout(() => setSavedSettingsToast(false), 2500);
    onRefreshData();
  };

  // Overview KPIs
  const activeCount = myListings.filter((l) => l.status === 'approved').length;
  const pendingCount = myListings.filter((l) => l.status === 'pending_approval').length;
  const soldCount = myListings.filter((l) => l.status === 'sold').length;

  return (
    <div className="mx-auto max-w-7xl py-10 px-4 sm:px-6 space-y-8 animate-in fade-in">
      {/* Top Banner / Store Identity */}
      <div className="rounded-2xl border border-slate-800 bg-[#0a0c14] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-purple-500/20 border border-emerald-500/40 text-emerald-400 font-black text-xl shadow-[0_0_15px_rgba(16,185,129,0.3)]">
            {currentUser.storeName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-white">{currentUser.storeName}</h1>
              {currentUser.verificationBadge && (
                <span className="flex items-center gap-1 rounded bg-emerald-950/80 text-emerald-400 text-[10px] font-bold px-2 py-0.5 border border-emerald-500/40">
                  <ShieldCheck className="h-3 w-3" />
                  <span>Verified Seller</span>
                </span>
              )}
            </div>
            <div className="text-xs text-slate-400 font-mono mt-0.5">
              <span>{currentUser.email}</span> · <span>Member since {currentUser.joinedDate}</span>
            </div>
          </div>
        </div>

        <button
          onClick={() => onNavigatePage('sell')}
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-black text-black hover:bg-emerald-400 transition-all shadow-[0_0_15px_rgba(16,185,129,0.35)] shrink-0 cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Add New Listing</span>
        </button>
      </div>

      {/* Main Tab Navigation Bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'overview', label: 'Overview', icon: Layers },
          { id: 'listings', label: `My Listings (${myListings.length})`, icon: Store },
          { id: 'offers', label: `Offers (${offers.length})`, icon: Tag },
          { id: 'purchases', label: `My Purchases (${purchases.length})`, icon: Package },
          { id: 'wishlist', label: `Wishlist (${wishlistListings.length})`, icon: Heart },
          { id: 'settings', label: 'Store Settings', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                isActive
                  ? 'bg-emerald-500 text-black shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                  : 'bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Total Listings</span>
              <span className="text-3xl font-mono font-black text-white">{myListings.length}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Active &amp; Approved</span>
              <span className="text-3xl font-mono font-black text-emerald-400">{activeCount}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Pending Review</span>
              <span className="text-3xl font-mono font-black text-amber-400">{pendingCount}</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-4">
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Sold Accounts</span>
              <span className="text-3xl font-mono font-black text-cyan-400">{soldCount}</span>
            </div>
          </div>

          {/* Quick Actions & Recent Activity Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Recent Offers on My Listings */}
            <div className="rounded-2xl border border-slate-800 bg-[#0b0d15] p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-white uppercase tracking-wider text-xs">Recent Buyer Offers</h3>
                <button onClick={() => setActiveTab('offers')} className="text-emerald-400 hover:underline">
                  View All
                </button>
              </div>

              {offers.length === 0 ? (
                <p className="text-slate-500 py-6 text-center">No offers received yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {offers.slice(0, 3).map((o) => (
                    <div key={o.id} className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-white truncate max-w-xs">{o.listingTitle}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          Offered: <strong className="text-emerald-400 font-bold">₹{o.offeredPrice.toLocaleString('en-IN')}</strong> (Listing: ₹{o.listingPrice.toLocaleString('en-IN')})
                        </div>
                      </div>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] uppercase font-bold text-slate-300">
                        {o.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Chat Shortcut */}
            <div className="rounded-2xl border border-slate-800 bg-[#0b0d15] p-5 space-y-4 text-xs flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-white uppercase tracking-wider text-xs mb-2">Live Messenger Desk</h3>
                <p className="text-slate-400 leading-relaxed text-[11px]">
                  Communicate with interested buyers in real-time, negotiate prices, and organize recorded middleman unlinking.
                </p>
              </div>
              <button
                onClick={() => onOpenChat()}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 border border-slate-700 py-3 text-xs font-bold text-white hover:border-emerald-500 hover:text-emerald-400 transition-colors cursor-pointer"
              >
                <MessageSquare className="h-4 w-4 text-emerald-400" />
                <span>Open Private Messages</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MY LISTINGS TABLE */}
      {activeTab === 'listings' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Your Listed Gaming Accounts</h2>
            <button
              onClick={() => onNavigatePage('sell')}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-black hover:bg-emerald-400"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Add Account</span>
            </button>
          </div>

          {myListings.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0d0f17] p-12 text-center text-xs space-y-3">
              <Store className="mx-auto h-10 w-10 text-slate-600" />
              <h3 className="text-base font-bold text-white">No Listings Published</h3>
              <p className="text-slate-400 max-w-sm mx-auto">
                You haven&apos;t added any gaming accounts yet. Sell your BGMI, Free Fire, Valorant, or Clash of Clans account today!
              </p>
              <button
                onClick={() => onNavigatePage('sell')}
                className="rounded-xl bg-emerald-500 px-5 py-2.5 font-bold text-black"
              >
                Sell an Account
              </button>
            </div>
          ) : (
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
                  {myListings.map((listing) => (
                    <tr key={listing.id} className="hover:bg-slate-900/40 transition-colors">
                      <td className="p-3.5">
                        <div className="font-bold text-white truncate max-w-sm">{listing.title}</div>
                        <div className="text-[10px] text-emerald-400 font-mono">
                          {listing.gameTitle} · ID: {listing.id}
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
                              className="rounded bg-emerald-500 p-1 text-black hover:bg-emerald-400"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => setEditingPriceListingId(null)}
                              className="rounded bg-slate-800 p-1 text-slate-400 hover:text-white"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm">
                              ₹{listing.price.toLocaleString('en-IN')}
                            </span>
                            <button
                              onClick={() => {
                                setEditingPriceListingId(listing.id);
                                setNewPriceValue(listing.price);
                              }}
                              className="text-slate-500 hover:text-emerald-400 text-[10px]"
                              title="Update Price"
                            >
                              <Edit2 className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="p-3.5 font-mono text-slate-400 text-[11px]">
                        <span>{listing.viewsCount} views</span> · <span>{listing.savesCount} saves</span>
                      </td>

                      <td className="p-3.5">
                        <select
                          value={listing.status}
                          onChange={(e) => handleListingStatusChange(listing.id, e.target.value as ListingStatus)}
                          className={`rounded px-2.5 py-1 text-xs font-bold uppercase ${
                            listing.status === 'approved'
                              ? 'bg-emerald-950/70 text-emerald-400 border border-emerald-500/40'
                              : listing.status === 'pending_approval'
                              ? 'bg-amber-950/70 text-amber-400 border border-amber-500/40'
                              : listing.status === 'sold'
                              ? 'bg-slate-800 text-slate-400 border border-slate-700'
                              : 'bg-rose-950/70 text-rose-400 border border-rose-500/40'
                          }`}
                        >
                          <option value="approved">Approved / Live</option>
                          <option value="pending_approval">Pending Approval</option>
                          <option value="sold">Sold</option>
                          <option value="draft">Draft / Paused</option>
                        </select>
                      </td>

                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => onViewListing(listing.id)}
                            className="rounded p-1.5 text-slate-400 hover:text-white hover:bg-slate-800"
                            title="View Public Details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteListing(listing.id)}
                            className="rounded p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-950/30"
                            title="Delete Listing"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: OFFERS DESK */}
      {activeTab === 'offers' && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white">Price Negotiation Offers</h2>

          {offers.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#0d0f17] p-10 text-center text-xs text-slate-400">
              No offers sent or received yet. Buyers can send offers on any listing page or in private chat.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0c0e16]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#07080f] text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="p-3.5">Listing</th>
                    <th className="p-3.5">Listing Price</th>
                    <th className="p-3.5">Buyer Offer</th>
                    <th className="p-3.5">Buyer Contact</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {offers.map((o) => {
                    const isMyAccount = o.sellerEmail.toLowerCase() === currentUser.email.toLowerCase();

                    return (
                      <tr key={o.id} className="hover:bg-slate-900/40 transition-colors">
                        <td className="p-3.5 font-bold text-white truncate max-w-xs">{o.listingTitle}</td>
                        <td className="p-3.5 font-mono text-slate-400">₹{o.listingPrice.toLocaleString('en-IN')}</td>
                        <td className="p-3.5 font-mono font-bold text-emerald-400 text-sm">
                          ₹{o.offeredPrice.toLocaleString('en-IN')}
                        </td>
                        <td className="p-3.5 text-slate-300">{o.buyerName}</td>
                        <td className="p-3.5">
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] uppercase font-bold ${
                              o.status === 'accepted'
                                ? 'bg-emerald-950 text-emerald-400'
                                : o.status === 'declined'
                                ? 'bg-rose-950 text-rose-400'
                                : 'bg-amber-950 text-amber-400'
                            }`}
                          >
                            {o.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          {isMyAccount && o.status === 'pending' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOfferResponse(o.id, 'accepted')}
                                className="rounded bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-black hover:bg-emerald-400"
                              >
                                Accept
                              </button>
                              <button
                                onClick={() => handleOfferResponse(o.id, 'declined')}
                                className="rounded bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-rose-400 hover:bg-slate-700"
                              >
                                Decline
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => onOpenChat()}
                              className="text-emerald-400 text-[11px] hover:underline"
                            >
                              Open Chat
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MY PURCHASES */}
      {activeTab === 'purchases' && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white">Your Orders &amp; Purchases</h2>

          {purchases.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#0d0f17] p-10 text-center text-xs text-slate-400">
              No orders placed yet. Browse accounts and select Buy Now to complete escrow-protected purchases.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0c0e16]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#07080f] text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="p-3.5">Order ID</th>
                    <th className="p-3.5">Account Title</th>
                    <th className="p-3.5">Amount Paid</th>
                    <th className="p-3.5">Payment Status</th>
                    <th className="p-3.5">Handover Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {purchases.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-900/40">
                      <td className="p-3.5 font-mono text-emerald-400 font-bold">{ord.id}</td>
                      <td className="p-3.5 font-bold text-white truncate max-w-xs">{ord.accountTitle}</td>
                      <td className="p-3.5 font-mono text-white">₹{ord.price.toLocaleString('en-IN')}</td>
                      <td className="p-3.5">
                        <span className="rounded bg-emerald-950 text-emerald-400 text-[10px] font-bold px-2 py-0.5 uppercase">
                          {ord.paymentStatus}
                        </span>
                      </td>
                      <td className="p-3.5 font-semibold text-slate-300">
                        {ord.orderStatus.replace('_', ' ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: WISHLIST */}
      {activeTab === 'wishlist' && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white">Saved Accounts (Wishlist)</h2>

          {wishlistListings.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#0d0f17] p-10 text-center text-xs text-slate-400">
              Your wishlist is empty. Tap the heart icon on any account card to save it for later.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {wishlistListings.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onViewListing(item.id)}
                  className="rounded-xl border border-slate-800 bg-[#0b0d14] p-4 text-xs space-y-3 cursor-pointer hover:border-emerald-500/50 transition-all"
                >
                  <div className="aspect-[16/10] rounded-lg overflow-hidden bg-black">
                    <img src={item.screenshots[0]} alt={item.title} className="h-full w-full object-cover" />
                  </div>
                  <div>
                    <span className="text-[10px] text-emerald-400 font-bold uppercase">{item.gameTitle}</span>
                    <h4 className="font-bold text-white text-sm truncate">{item.title}</h4>
                    <span className="font-mono text-emerald-400 font-bold text-sm block mt-1">
                      ₹{item.price.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: SETTINGS */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="max-w-xl mx-auto rounded-2xl border border-slate-800 bg-[#0b0d14] p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="font-bold text-white text-sm">Seller Store &amp; Profile Settings</h2>
            {savedSettingsToast && (
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <Check className="h-3.5 w-3.5" /> Saved!
              </span>
            )}
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Your Full Name</label>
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
            <label className="block text-slate-400 mb-1">Email (Permanent Identity)</label>
            <input
              type="text"
              disabled
              value={currentUser.email}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-slate-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1">WhatsApp Phone for Escrow Handover</label>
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
              className="rounded-xl bg-emerald-500 px-5 py-2.5 font-bold text-black hover:bg-emerald-400"
            >
              Save Profile Changes
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
