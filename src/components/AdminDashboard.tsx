import React, { useState, useMemo } from 'react';
import {
  GamingListing,
  Order,
  OrderStatus,
  PaymentStatus,
  UserAccountProfile,
  ScamReport,
  GameType,
} from '../types/marketplace.ts';
import { MarketplaceStore, SUPER_ADMIN_EMAIL } from '../services/marketplaceStore.ts';
import { SupabaseMarketplaceService } from '../services/supabaseMarketplace.ts';
import { auth, googleProvider } from '../services/firebase.ts';
import { signInWithPopup } from 'firebase/auth';
import {
  X,
  Lock,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  AlertTriangle,
  Package,
  Users,
  Search,
  Store,
  ShieldCheck,
  Settings,
  Sparkles,
  ArrowRight,
  UserCheck,
  Layers,
  ShieldAlert,
  Clock,
  ExternalLink,
  DollarSign,
  FileCheck,
  Check,
  Ban,
  BadgeCheck,
} from 'lucide-react';

interface AdminDashboardProps {
  onClose: () => void;
  currentUser: UserAccountProfile;
  onRefreshData: () => void;
  onNotification?: (msg: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onClose,
  currentUser,
  onRefreshData,
  onNotification,
}) => {
  // Authentication & Active User
  const [activeUser, setActiveUser] = useState<UserAccountProfile>(currentUser);
  const [loginEmail, setLoginEmail] = useState('');
  const [authError, setAuthError] = useState('');

  // Active Tab
  const [activeTab, setActiveTab] = useState<
    'listings' | 'moderation' | 'scammer_wall' | 'users' | 'orders' | 'settings'
  >('listings');

  // Local data copies for instant optimistic updates
  const [listings, setListings] = useState<GamingListing[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<UserAccountProfile[]>([]);
  const [scamReports, setScamReports] = useState<ScamReport[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [gameFilter, setGameFilter] = useState<GameType | 'all'>('all');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [rejectingListingId, setRejectingListingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Listing Edit / Creation State
  const [isEditingListing, setIsEditingListing] = useState(false);
  const [editingListingId, setEditingListingId] = useState<string | null>(null);
  const [listingFormData, setListingFormData] = useState<Partial<GamingListing>>({
    game: 'bgmi',
    gameTitle: 'BGMI',
    title: '',
    price: 5000,
    originalPrice: 7000,
    description: '',
    screenshots: ['/src/assets/images/hero_bgmi_showcase_1796883008380.jpg'],
    status: 'approved',
    isFeatured: false,
    isVerified: true,
    tags: ['Verified ID'],
    linkedVia: 'Twitter only',
  });

  // Load data on mount & user switch directly from Supabase
  const loadDashboardData = async () => {
    try {
      const [allListings, allScams, allUsers, allOrders] = await Promise.all([
        SupabaseMarketplaceService.getListings(),
        SupabaseMarketplaceService.getScamReports(),
        SupabaseMarketplaceService.getAdminUsers(),
        SupabaseMarketplaceService.getAdminOrders(activeUser.email),
      ]);
      setListings(allListings);
      setScamReports(allScams);
      setUsers(allUsers);
      setOrders(allOrders);
    } catch (err: any) {
      setAdminError(err?.message || 'Failed to load admin records.');
    }
  };

  React.useEffect(() => {
    loadDashboardData();
  }, [activeUser]);

  const isSuperAdmin =
    activeUser.role === 'admin' || activeUser.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

  // Fast Login / Switch Account
  const handleEmailLogin = (e?: React.FormEvent, directEmail?: string) => {
    if (e) e.preventDefault();
    const emailToUse = directEmail || loginEmail;
    if (!emailToUse.trim() || !emailToUse.includes('@')) {
      setAuthError('Please enter a valid email address');
      return;
    }
    const logged = MarketplaceStore.loginAsEmail(emailToUse.trim());
    setActiveUser(logged);
    setLoginEmail('');
    setAuthError('');
    if (onNotification) onNotification(`Switched profile to: ${logged.email}`);
    onRefreshData();
  };

  const handleGoogleLogin = async () => {
    try {
      const res = await signInWithPopup(auth, googleProvider);
      if (res.user && res.user.email) {
        handleEmailLogin(undefined, res.user.email);
      }
    } catch {
      setAuthError('Google sign-in cancelled or unavailable.');
    }
  };

  // Listings filtered by permissions:
  // Non-super-admins only see their own listings; Super-admins see all listings.
  const visibleListings = useMemo(() => {
    let base = listings;
    if (!isSuperAdmin) {
      base = base.filter(
        (l) =>
          l.sellerId === activeUser.uid ||
          (Boolean(l.sellerEmail) && l.sellerEmail.toLowerCase() === activeUser.email.toLowerCase())
      );
    }
    if (gameFilter !== 'all') {
      base = base.filter((l) => l.game === gameFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      base = base.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.id.toLowerCase().includes(q) ||
          l.sellerName.toLowerCase().includes(q)
      );
    }
    return base;
  }, [listings, isSuperAdmin, activeUser.uid, activeUser.email, gameFilter, searchQuery]);

  // Pending listings count
  const pendingApprovalListings = useMemo(() => {
    return listings.filter((l) => l.status === 'pending_approval');
  }, [listings]);

  // Approve listing (Admin only - makes listing public in Supabase)
  const handleApproveListing = async (listingId: string) => {
    setAdminError(null);
    try {
      await SupabaseMarketplaceService.approveListing(listingId, 'Approved by GAMING STORE Moderator');
      await loadDashboardData();
      onRefreshData();
      if (onNotification) onNotification('Listing approved and published to marketplace!');
    } catch (err: any) {
      setAdminError(err?.message || 'Failed to approve listing.');
    }
  };

  // Reject listing (inline reason form)
  const handleConfirmRejectListing = async (listingId: string) => {
    setAdminError(null);
    try {
      await SupabaseMarketplaceService.rejectListing(
        listingId,
        rejectReason.trim() || 'Did not meet marketplace verification criteria'
      );
      setRejectingListingId(null);
      setRejectReason('');
      await loadDashboardData();
      onRefreshData();
      if (onNotification) onNotification('Listing marked as rejected.');
    } catch (err: any) {
      setAdminError(err?.message || 'Failed to reject listing.');
    }
  };

  // Delete listing (inline confirmation)
  const handleDeleteListing = async (id: string) => {
    setAdminError(null);
    try {
      await SupabaseMarketplaceService.deleteListing(id, activeUser.email);
      setConfirmDeleteId(null);
      await loadDashboardData();
      onRefreshData();
      if (onNotification) onNotification('Listing deleted successfully');
    } catch (err: any) {
      setAdminError(err?.message || 'Failed to delete listing.');
    }
  };

  // Toggle Featured status
  const handleToggleFeatured = async (listing: GamingListing) => {
    setAdminError(null);
    try {
      await SupabaseMarketplaceService.updateListing(
        listing.id,
        { isFeatured: !listing.isFeatured },
        activeUser.email,
        isSuperAdmin
      );
      await loadDashboardData();
      onRefreshData();
    } catch (err: any) {
      setAdminError(err?.message || 'Failed to update featured flag.');
    }
  };

  // Toggle Sold status
  const handleToggleSold = async (listing: GamingListing) => {
    setAdminError(null);
    const newStatus = listing.status === 'sold' ? 'approved' : 'sold';
    try {
      await SupabaseMarketplaceService.updateListing(
        listing.id,
        { status: newStatus },
        activeUser.email,
        isSuperAdmin
      );
      await loadDashboardData();
      onRefreshData();
    } catch (err: any) {
      setAdminError(err?.message || 'Failed to update sold status.');
    }
  };

  // Moderate Scam Report (persists to Supabase public.scam_reports)
  const handleModerateScam = async (reportId: string, status: 'verified' | 'rejected') => {
    setAdminError(null);
    try {
      await SupabaseMarketplaceService.moderateScamReport(
        reportId,
        status,
        status === 'verified' ? 'Verified and added to Scammer Wall by Admin' : 'Dismissed after review'
      );
      await loadDashboardData();
      if (onNotification) onNotification(`Scam report updated to: ${status.toUpperCase()}`);
    } catch (err: any) {
      setAdminError(err?.message || 'Failed to update scam report.');
    }
  };

  // Toggle User Verified Badge (persists to Supabase public.profiles)
  const handleToggleUserVerification = async (user: UserAccountProfile) => {
    setAdminError(null);
    try {
      await SupabaseMarketplaceService.updateUserModeration(user.uid, user.email, {
        verificationBadge: !user.verificationBadge,
      });
      await loadDashboardData();
      if (onNotification) onNotification(`Updated seller verification badge for ${user.storeName || user.name}`);
    } catch (err: any) {
      setAdminError(err?.message || 'Failed to update seller verification badge.');
    }
  };

  // Set User Status (persists to Supabase public.profiles)
  const handleSetUserStatus = async (
    user: UserAccountProfile,
    status: 'active' | 'suspended' | 'banned'
  ) => {
    setAdminError(null);
    try {
      await SupabaseMarketplaceService.updateUserModeration(user.uid, user.email, { status });
      await loadDashboardData();
      if (onNotification) onNotification(`User ${user.storeName || user.name} status set to: ${status.toUpperCase()}`);
    } catch (err: any) {
      setAdminError(err?.message || 'Failed to update user status.');
    }
  };

  // Update Order Escrow Status (persists to Supabase public.orders)
  const handleUpdateOrderStatus = async (
    orderId: string,
    status: OrderStatus,
    paymentStatus?: PaymentStatus
  ) => {
    setAdminError(null);
    try {
      await SupabaseMarketplaceService.updateOrderStatus(orderId, status, paymentStatus);
      await loadDashboardData();
      onRefreshData();
      if (onNotification) onNotification(`Order #${orderId} status updated to: ${status}`);
    } catch (err: any) {
      setAdminError(err?.message || 'Failed to update order status.');
    }
  };

  // Save / Create Listing
  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    try {
      if (editingListingId) {
        await SupabaseMarketplaceService.updateListing(
          editingListingId,
          listingFormData,
          activeUser.email,
          isSuperAdmin
        );
        if (onNotification) onNotification('Listing updated successfully!');
      } else {
        const created = await SupabaseMarketplaceService.createListing({
          game: listingFormData.game || 'bgmi',
          gameTitle: (listingFormData.game || 'bgmi').toUpperCase(),
          title: listingFormData.title || 'Gaming Account',
          price: Number(listingFormData.price) || 4999,
          originalPrice: Number(listingFormData.originalPrice) || Math.round(Number(listingFormData.price || 4999) * 1.3),
          description: listingFormData.description || 'Verified gaming account with rare collections.',
          screenshots: listingFormData.screenshots && listingFormData.screenshots.length > 0
            ? listingFormData.screenshots
            : ['/src/assets/images/hero_bgmi_showcase_1796883008380.jpg'],
          accountAge: '2+ Years',
          status: 'pending_approval',
          isFeatured: Boolean(listingFormData.isFeatured),
          isVerified: true,
          tags: listingFormData.tags || ['Verified Account'],
          linkedVia: listingFormData.linkedVia || 'Twitter only',
          sellerId: activeUser.uid,
          sellerEmail: activeUser.email,
          sellerName: activeUser.storeName || activeUser.name,
          sellerVerified: activeUser.verificationBadge,
          sellerRating: activeUser.rating,
          sellerCompletedDeals: activeUser.totalSales,
        });
        if (isSuperAdmin) {
          await SupabaseMarketplaceService.approveListing(created.id, 'Published directly by Admin');
          if (listingFormData.isFeatured) {
            await SupabaseMarketplaceService.updateListing(created.id, { isFeatured: true }, activeUser.email, true);
          }
        }
        if (onNotification) {
          onNotification(
            isSuperAdmin ? 'New listing created and approved live!' : 'New listing submitted for Admin approval!'
          );
        }
      }

      setIsEditingListing(false);
      setEditingListingId(null);
      await loadDashboardData();
      onRefreshData();
    } catch (err: any) {
      setAdminError(err?.message || 'Error saving listing');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-6xl overflow-hidden rounded-2xl border border-slate-700 bg-[#0a0c14] text-slate-100 shadow-2xl my-4 flex flex-col max-h-[95vh]">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between border-b border-slate-800 bg-[#06070a] px-5 py-3.5 gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-400">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-black text-white tracking-wide">
                  {isSuperAdmin ? 'SUPER ADMIN & PLATFORM MODERATION' : activeUser.storeName}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                    isSuperAdmin
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  }`}
                >
                  {isSuperAdmin ? 'Master Access' : 'Seller Portal'}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                Active Store: <strong className="text-slate-200">{activeUser.email}</strong>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 bg-[#090b11] px-4 overflow-x-auto">
          <button
            onClick={() => setActiveTab('listings')}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'listings'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="h-4 w-4" />
            My Store Listings ({visibleListings.length})
          </button>

          {isSuperAdmin && (
            <button
              onClick={() => setActiveTab('moderation')}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap relative ${
                activeTab === 'moderation'
                  ? 'border-amber-500 text-amber-400'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <FileCheck className="h-4 w-4" />
              Listing Approvals
              {pendingApprovalListings.length > 0 && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-black text-black">
                  {pendingApprovalListings.length}
                </span>
              )}
            </button>
          )}

          {isSuperAdmin && (
            <button
              onClick={() => setActiveTab('scammer_wall')}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'scammer_wall'
                  ? 'border-rose-500 text-rose-400'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <ShieldAlert className="h-4 w-4" />
              Scammer Wall Audits ({scamReports.filter((s) => s.status === 'pending_review').length} Pending)
            </button>
          )}

          {isSuperAdmin && (
            <button
              onClick={() => setActiveTab('users')}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'users'
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <Users className="h-4 w-4" />
              Seller Badges & Users ({users.length})
            </button>
          )}

          <button
            onClick={() => setActiveTab('orders')}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'orders'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <DollarSign className="h-4 w-4" />
            Orders & Escrow ({orders.length})
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {adminError && (
            <div className="rounded-xl border border-rose-500/50 bg-rose-950/40 p-3 text-xs text-rose-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
                <span>{adminError}</span>
              </div>
              <button onClick={() => setAdminError(null)} className="text-rose-300 hover:text-white">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* TAB 1: LISTINGS CATALOG */}
          {activeTab === 'listings' && (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Search title, ID, seller..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="rounded-lg border border-slate-800 bg-[#0e111a] pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <select
                    value={gameFilter}
                    onChange={(e) => setGameFilter(e.target.value as any)}
                    className="rounded-lg border border-slate-800 bg-[#0e111a] px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  >
                    <option value="all">All Games</option>
                    <option value="bgmi">BGMI</option>
                    <option value="freefire">Free Fire MAX</option>
                    <option value="valorant">Valorant</option>
                    <option value="clashofclans">Clash of Clans</option>
                    <option value="codm">COD Mobile</option>
                  </select>
                </div>

                <button
                  onClick={() => {
                    setEditingListingId(null);
                    setListingFormData({
                      game: 'bgmi',
                      gameTitle: 'BGMI',
                      title: '',
                      price: 4999,
                      originalPrice: 6500,
                      description: '',
                      screenshots: ['/src/assets/images/hero_bgmi_showcase_1796883008380.jpg'],
                      status: 'approved',
                      isFeatured: false,
                      isVerified: true,
                      tags: ['Verified ID'],
                      linkedVia: 'Twitter only',
                    });
                    setIsEditingListing(true);
                  }}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-black hover:bg-emerald-400 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  Add New Listing
                </button>
              </div>

              {/* Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0d0f18]">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="border-b border-slate-800 bg-[#06080e] text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="p-3">Listing Details</th>
                      <th className="p-3">Game</th>
                      <th className="p-3">Price (₹)</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Seller Store</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {visibleListings.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500 font-sans">
                          No listings found for this filter. Add your first listing using the button above.
                        </td>
                      </tr>
                    ) : (
                      visibleListings.map((listing) => (
                        <tr key={listing.id} className="hover:bg-slate-900/40 transition-colors font-sans">
                          <td className="p-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={listing.screenshots[0] || '/src/assets/images/hero_bgmi_showcase_1796883008380.jpg'}
                                alt=""
                                className="h-10 w-14 rounded-lg object-cover border border-slate-800 flex-shrink-0"
                              />
                              <div>
                                <div className="font-bold text-white line-clamp-1">{listing.title}</div>
                                <div className="text-[11px] text-slate-500 font-mono">ID: #{listing.id}</div>
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-300">
                              {listing.game}
                            </span>
                          </td>
                          <td className="p-3 font-bold text-emerald-400 font-mono">
                            ₹{listing.price.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                listing.status === 'approved'
                                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/50'
                                  : listing.status === 'pending_approval'
                                  ? 'bg-amber-950 text-amber-300 border border-amber-800/50'
                                  : listing.status === 'sold'
                                  ? 'bg-rose-950 text-rose-300 border border-rose-800/50'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {listing.status}
                            </span>
                          </td>
                          <td className="p-3 text-slate-400 text-xs">
                            <div>{listing.sellerName}</div>
                            {listing.sellerEmail && (
                              <div className="text-[10px] text-slate-600 font-mono">{listing.sellerEmail}</div>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {isSuperAdmin && (
                                <button
                                  onClick={() => handleToggleFeatured(listing)}
                                  title={listing.isFeatured ? 'Unfeature Listing' : 'Feature on Homepage'}
                                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-amber-400 cursor-pointer"
                                >
                                  <Sparkles className={`h-4 w-4 ${listing.isFeatured ? 'text-amber-400' : ''}`} />
                                </button>
                              )}
                              <button
                                onClick={() => handleToggleSold(listing)}
                                title={listing.status === 'sold' ? 'Mark Available' : 'Mark Sold'}
                                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                              >
                                <CheckCircle className={`h-4 w-4 ${listing.status === 'sold' ? 'text-rose-400' : ''}`} />
                              </button>
                              <button
                                onClick={() => {
                                  setEditingListingId(listing.id);
                                  setListingFormData(listing);
                                  setIsEditingListing(true);
                                }}
                                title="Edit Listing"
                                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              {confirmDeleteId === listing.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => handleDeleteListing(listing.id)}
                                    className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                  <button
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setConfirmDeleteId(listing.id)}
                                  title="Delete Listing"
                                  className="rounded p-1 text-slate-400 hover:bg-rose-950 hover:text-rose-400 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: PENDING APPROVAL QUEUE (SUPER ADMIN ONLY) */}
          {activeTab === 'moderation' && isSuperAdmin && (
            <div>
              <div className="mb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <FileCheck className="h-5 w-5 text-amber-400" />
                  Listings Awaiting Moderation Approval ({pendingApprovalListings.length})
                </h3>
                <p className="text-xs text-slate-400">
                  Sellers submit new account listings into this queue. Review account details, unlinks, and pricing
                  before releasing live to the public Indian marketplace.
                </p>
              </div>

              {pendingApprovalListings.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-[#0d0f18] p-8 text-center text-slate-400">
                  <CheckCircle className="mx-auto h-10 w-10 text-emerald-400 mb-2" />
                  <div className="font-bold text-white">All Clear! No Pending Approvals</div>
                  <div className="text-xs text-slate-500 mt-1">
                    Every seller submission has been audited and approved.
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingApprovalListings.map((listing) => (
                    <div
                      key={listing.id}
                      className="rounded-xl border border-amber-900/50 bg-[#0e0c16] p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between"
                    >
                      <div className="flex gap-4 items-start">
                        <img
                          src={listing.screenshots[0] || '/src/assets/images/hero_bgmi_showcase_1796883008380.jpg'}
                          alt=""
                          className="h-20 w-28 rounded-xl object-cover border border-slate-800"
                        />
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 text-[10px] font-bold uppercase">
                              {listing.game}
                            </span>
                            <span className="text-xs font-mono text-slate-500">ID: #{listing.id}</span>
                          </div>
                          <h4 className="text-base font-black text-white">{listing.title}</h4>
                          <p className="text-xs text-slate-400 line-clamp-2 mt-1">{listing.description}</p>
                          <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-300">
                            <span>
                              Price: <strong className="text-emerald-400">₹{listing.price.toLocaleString('en-IN')}</strong>
                            </span>
                            <span>·</span>
                            <span>
                              Seller: <strong>{listing.sellerName}</strong>
                            </span>
                            <span>·</span>
                            <span>
                              Links: <strong>{listing.linkedVia}</strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 w-full md:w-auto">
                        {rejectingListingId === listing.id ? (
                          <div className="flex flex-col gap-2 min-w-[240px]">
                            <input
                              type="text"
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              placeholder="Reason (e.g. invalid screenshots)"
                              className="rounded-lg border border-rose-800 bg-[#07080c] px-2.5 py-1.5 text-xs text-white focus:outline-none"
                            />
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => handleConfirmRejectListing(listing.id)}
                                className="flex-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
                              >
                                Confirm Reject
                              </button>
                              <button
                                onClick={() => {
                                  setRejectingListingId(null);
                                  setRejectReason('');
                                }}
                                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleApproveListing(listing.id)}
                              className="flex-1 md:flex-none flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                            >
                              <Check className="h-4 w-4" />
                              Approve Live
                            </button>
                            <button
                              onClick={() => {
                                setRejectingListingId(listing.id);
                                setRejectReason('');
                              }}
                              className="flex-1 md:flex-none flex items-center justify-center gap-1.5 rounded-lg bg-rose-950 border border-rose-800 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-900 cursor-pointer"
                            >
                              <Ban className="h-4 w-4" />
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SCAMMER WALL MODERATION (SUPER ADMIN ONLY) */}
          {activeTab === 'scammer_wall' && isSuperAdmin && (
            <div>
              <div className="mb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-rose-400" />
                  Community Scammer Reports Queue ({scamReports.length} Total Submissions)
                </h3>
                <p className="text-xs text-slate-400">
                  Audited reports will be immediately publicized on the Scammer Wall with blacklisted UPI, phone
                  numbers, and evidence logs.
                </p>
              </div>

              <div className="space-y-4">
                {scamReports.map((report) => (
                  <div
                    key={report.id}
                    className="rounded-xl border border-rose-900/40 bg-[#0e0c16] p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            report.status === 'verified'
                              ? 'bg-rose-950 text-rose-300 border border-rose-800'
                              : report.status === 'rejected'
                              ? 'bg-slate-800 text-slate-400'
                              : 'bg-amber-950 text-amber-300 border border-amber-800'
                          }`}
                        >
                          {report.status}
                        </span>
                        <span className="text-xs text-slate-500 font-mono">Report #{report.id}</span>
                        <span className="text-xs font-bold text-slate-400 uppercase">Game: {report.game}</span>
                      </div>

                      <div className="text-sm font-black text-white flex items-center gap-2">
                        <span>Suspect:</span>
                        <span className="text-rose-400 font-mono">{report.reportedUsername}</span>
                        <span className="text-slate-500">|</span>
                        <span className="text-slate-300 font-mono text-xs">{report.reportedContact}</span>
                      </div>

                      <div className="mt-2 text-xs text-slate-300 bg-[#08090f] p-2.5 rounded-lg border border-slate-800/80">
                        <strong>Modus Operandi:</strong> {report.description}
                      </div>

                      {report.evidenceDetails && (
                        <div className="mt-2 text-xs text-slate-400">
                          <strong>Proof:</strong> {report.evidenceDetails}
                        </div>
                      )}

                      <div className="mt-2 text-[11px] text-slate-500">
                        Submitted by: {report.reporterName} ({report.reporterEmail}) on{' '}
                        {new Date(report.createdAt).toLocaleDateString()}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {report.status !== 'verified' && (
                        <button
                          onClick={() => handleModerateScam(report.id, 'verified')}
                          className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-500"
                        >
                          <ShieldAlert className="h-4 w-4" />
                          Verify & Blacklist
                        </button>
                      )}
                      {report.status !== 'rejected' && (
                        <button
                          onClick={() => handleModerateScam(report.id, 'rejected')}
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white"
                        >
                          Dismiss Report
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: USERS & SELLER VERIFICATION */}
          {activeTab === 'users' && isSuperAdmin && (
            <div>
              <div className="mb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <BadgeCheck className="h-5 w-5 text-blue-400" />
                  User & Store Seller Directory ({users.length})
                </h3>
                <p className="text-xs text-slate-400">
                  Grant verified seller badges, suspend suspicious fraudulent accounts, or view ratings.
                </p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0d0f18]">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="border-b border-slate-800 bg-[#06080e] text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="p-3">User / Store</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Verified Badge</th>
                      <th className="p-3">Deals Done</th>
                      <th className="p-3">Account Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-sans">
                    {users.map((u) => (
                      <tr key={u.uid || u.email} className="hover:bg-slate-900/40">
                        <td className="p-3">
                          <div className="font-bold text-white">{u.storeName || u.name}</div>
                          <div className="text-[11px] font-mono text-slate-500">{u.email || u.uid}</div>
                        </td>
                        <td className="p-3 uppercase font-mono font-bold text-slate-400">{u.role}</td>
                        <td className="p-3">
                          {u.verificationBadge ? (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-950 px-2 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-800/60">
                              <ShieldCheck className="h-3 w-3 text-emerald-400" /> Verified Seller
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-500">Unverified</span>
                          )}
                        </td>
                        <td className="p-3 font-mono font-bold text-white">{u.totalSales} deals</td>
                        <td className="p-3">
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                              u.status === 'active'
                                ? 'bg-emerald-950/60 text-emerald-400'
                                : 'bg-rose-950 text-rose-300'
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleToggleUserVerification(u)}
                              className={`rounded px-2.5 py-1 text-[11px] font-bold border transition-colors ${
                                u.verificationBadge
                                  ? 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                                  : 'border-emerald-500/50 bg-emerald-950 text-emerald-300 hover:bg-emerald-900'
                              }`}
                            >
                              {u.verificationBadge ? 'Revoke Badge' : 'Grant Badge'}
                            </button>
                            <button
                              onClick={() =>
                                handleSetUserStatus(u, u.status === 'active' ? 'suspended' : 'active')
                              }
                              className={`rounded px-2.5 py-1 text-[11px] font-bold border transition-colors ${
                                u.status === 'active'
                                  ? 'border-rose-800/60 bg-rose-950 text-rose-300 hover:bg-rose-900'
                                  : 'border-emerald-800/60 bg-emerald-950 text-emerald-300'
                              }`}
                            >
                              {u.status === 'active' ? 'Suspend' : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: ORDERS & ESCROW MANAGEMENT */}
          {activeTab === 'orders' && (
            <div>
              <div className="mb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-emerald-400" />
                  Order Management & Escrow Releases ({orders.length})
                </h3>
                <p className="text-xs text-slate-400">
                  Track buyer payments, confirm UTR transactions, and coordinate safe account delivery before releasing
                  escrow funds.
                </p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0d0f18]">
                <table className="w-full text-left text-xs text-slate-300 font-sans">
                  <thead className="border-b border-slate-800 bg-[#06080e] text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="p-3">Order ID</th>
                      <th className="p-3">Account</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Payment</th>
                      <th className="p-3">Escrow Status</th>
                      <th className="p-3 text-right">Update Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {orders.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-500">
                          No orders placed for this store yet.
                        </td>
                      </tr>
                    ) : (
                      orders.map((order) => (
                        <tr key={order.id} className="hover:bg-slate-900/40">
                          <td className="p-3 font-mono font-bold text-emerald-400">#{order.id}</td>
                          <td className="p-3">
                            <div className="font-bold text-white line-clamp-1">{order.accountTitle}</div>
                            <div className="text-[10px] text-slate-500 uppercase">{order.game}</div>
                          </td>
                          <td className="p-3">
                            <div>{order.customerName}</div>
                            <div className="text-[10px] text-slate-500">{order.customerPhone}</div>
                          </td>
                          <td className="p-3 font-mono font-bold text-white">
                            ₹{order.price.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3">
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase font-mono ${
                                order.paymentStatus === 'paid'
                                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/50'
                                  : 'bg-amber-950 text-amber-300 border border-amber-800/50'
                              }`}
                            >
                              {order.paymentStatus}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-300 font-mono">
                              {order.orderStatus.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <select
                              value={order.orderStatus}
                              onChange={(e) =>
                                handleUpdateOrderStatus(order.id, e.target.value as OrderStatus, 'paid')
                              }
                              className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-white focus:outline-none"
                            >
                              <option value="verification_pending">Pending Verification</option>
                              <option value="payment_confirmed">Payment Confirmed</option>
                              <option value="transfer_in_progress">Transfer in Progress</option>
                              <option value="completed">Completed & Released</option>
                              <option value="disputed">Disputed / Hold</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Listing Add/Edit Modal */}
        {isEditingListing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <div className="relative w-full max-w-xl rounded-2xl border border-slate-700 bg-[#0e111a] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
              <button
                onClick={() => setIsEditingListing(false)}
                className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="text-lg font-black text-white uppercase mb-4">
                {editingListingId ? 'Edit Account Listing' : 'Create New Game Listing'}
              </h3>

              <form onSubmit={handleSaveListing} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Game</label>
                    <select
                      value={listingFormData.game}
                      onChange={(e) =>
                        setListingFormData({
                          ...listingFormData,
                          game: e.target.value as GameType,
                          gameTitle: e.target.value.toUpperCase(),
                        })
                      }
                      className="w-full rounded-lg border border-slate-800 bg-[#07080c] px-3 py-2 text-white"
                    >
                      <option value="bgmi">BGMI</option>
                      <option value="freefire">Free Fire MAX</option>
                      <option value="valorant">Valorant</option>
                      <option value="clashofclans">Clash of Clans</option>
                      <option value="codm">Call of Duty Mobile</option>
                      <option value="pubg">PUBG Mobile</option>
                      <option value="other">Other Game</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Price (₹ INR)</label>
                    <input
                      type="number"
                      required
                      value={listingFormData.price || ''}
                      onChange={(e) => setListingFormData({ ...listingFormData, price: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-800 bg-[#07080c] px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Listing Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Glacier M416 MAX + Blood Raven 6★"
                    value={listingFormData.title || ''}
                    onChange={(e) => setListingFormData({ ...listingFormData, title: e.target.value })}
                    className="w-full rounded-lg border border-slate-800 bg-[#07080c] px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Description & Spec Highlights</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Describe rare collections, ranks, unlinks status, and account history..."
                    value={listingFormData.description || ''}
                    onChange={(e) => setListingFormData({ ...listingFormData, description: e.target.value })}
                    className="w-full rounded-lg border border-slate-800 bg-[#07080c] px-3 py-2 text-white resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Primary Screenshot URL</label>
                    <input
                      type="text"
                      value={listingFormData.screenshots?.[0] || ''}
                      onChange={(e) =>
                        setListingFormData({
                          ...listingFormData,
                          screenshots: [e.target.value],
                        })
                      }
                      className="w-full rounded-lg border border-slate-800 bg-[#07080c] px-3 py-2 text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Linked Via</label>
                    <input
                      type="text"
                      placeholder="e.g. Single Twitter link (Changeable)"
                      value={listingFormData.linkedVia || ''}
                      onChange={(e) => setListingFormData({ ...listingFormData, linkedVia: e.target.value })}
                      className="w-full rounded-lg border border-slate-800 bg-[#07080c] px-3 py-2 text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-4 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(listingFormData.isFeatured)}
                      onChange={(e) => setListingFormData({ ...listingFormData, isFeatured: e.target.checked })}
                      className="rounded border-slate-700 bg-slate-900 text-emerald-500"
                    />
                    <span className="font-bold text-slate-300">Feature on Homepage</span>
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsEditingListing(false)}
                    className="rounded-lg px-4 py-2 font-semibold text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-500 px-5 py-2 font-bold text-black hover:bg-emerald-400"
                  >
                    Save Listing
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
