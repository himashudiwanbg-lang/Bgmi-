import React, { useState, useEffect, useMemo } from 'react';
import {
  GamingListing,
  Order,
  Review,
  MultiGameFilterState,
  GameType,
  UserAccountProfile,
} from './types/marketplace.ts';
import { MarketplaceStore } from './services/marketplaceStore.ts';

// Navigation & Layout Components
import { Navbar } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { AccountCard } from './components/AccountCard.tsx';
import { AccountFilters } from './components/AccountFilters.tsx';
import { AccountDetailModal } from './components/AccountDetailModal.tsx';
import { CheckoutModal } from './components/CheckoutModal.tsx';
import { OrderTrackingModal } from './components/OrderTrackingModal.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { ReviewsSection } from './components/ReviewsSection.tsx';
import { Footer } from './components/Footer.tsx';

// Dedicated Full-Page Components
import { SellAccountPage } from './components/SellAccountPage.tsx';
import { ScammerWallPage } from './components/ScammerWallPage.tsx';
import { UserDashboardPage } from './components/UserDashboardPage.tsx';
import { ChatSystemModal } from './components/ChatSystemModal.tsx';
import { PolicyPages } from './components/PolicyPages.tsx';

// Supabase Integration Components & Hooks
import { useAuth } from './hooks/useAuth.ts';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
import { SupabaseAuthModal } from './components/SupabaseAuthModal.tsx';
import { SupabaseMarketplaceService } from './services/supabaseMarketplace.ts';
import { SupabaseChatService } from './services/supabaseChat.ts';
import { SupabaseDashboardService } from './services/supabaseDashboard.ts';

import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  Headphones,
  Sparkles,
  ArrowRight,
  Flame,
  AlertTriangle,
  X,
  User,
  Mail,
  Store,
  Layers,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export default function App() {
  // Supabase Auth Integration
  const {
    user: authUser,
    logout: supabaseLogout,
    refreshProfile,
    passwordRecoveryRequested,
    clearPasswordRecovery,
  } = useAuth();

  // Global Marketplace State
  const [listings, setListings] = useState<GamingListing[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [localUser, setLocalUser] = useState<UserAccountProfile>(() => MarketplaceStore.getCurrentUser());
  const baseUser: UserAccountProfile = authUser || localUser;
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => baseUser.wishlist || []);
  const currentUser: UserAccountProfile = useMemo(
    () => ({ ...baseUser, wishlist: wishlistIds }),
    [baseUser, wishlistIds]
  );
  const [loading, setLoading] = useState(true);

  // Page Routing: 'home' | 'browse' | 'sell' | 'dashboard' | 'scammer_wall' | 'how_it_works' | 'safety' | 'about' | 'contact' | 'terms' | 'privacy' | 'refund'
  const [currentPage, setCurrentPage] = useState<string>('home');
  const [dashboardInitialTab, setDashboardInitialTab] = useState<string>('overview');
  const [activeGame, setActiveGame] = useState<GameType | 'all'>('all');

  // Modals State
  const [selectedListing, setSelectedListing] = useState<GamingListing | null>(null);
  const [checkoutListing, setCheckoutListing] = useState<GamingListing | null>(null);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatConvId, setActiveChatConvId] = useState<string | undefined>(undefined);
  const [isTrackOrderOpen, setIsTrackOrderOpen] = useState(false);
  const [trackingOrderId, setTrackingOrderId] = useState('');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalInitialTab, setAuthModalInitialTab] = useState<'signin' | 'signup' | 'forgot' | 'reset' | 'config'>('signin');
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  // Auto-open password reset tab when user arrives from Supabase recovery link
  useEffect(() => {
    if (passwordRecoveryRequested) {
      setAuthModalInitialTab('reset');
      setIsAuthModalOpen(true);
    }
  }, [passwordRecoveryRequested]);


  // Notification Toast Banner
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setBannerNotice(msg);
    setTimeout(() => {
      setBannerNotice(null);
    }, 4000);
  };

  // Multi-Game Filters State
  const [filters, setFilters] = useState<MultiGameFilterState>({
    search: '',
    game: 'all',
    minPrice: 0,
    maxPrice: 60000,
    minLevel: 0,
    rank: 'All',
    verifiedOnly: false,
    status: 'approved',
    sortBy: 'recent',
    sellerFilter: 'all',
    rareSkin: 'all',
  });

  // Pagination State (6 items per page for responsive grid)
  const [currentPageIndex, setCurrentPageIndex] = useState(1);
  const ITEMS_PER_PAGE = 6;

  // Reset page index on filter change
  useEffect(() => {
    setCurrentPageIndex(1);
  }, [filters]);

  // Load initial data from Supabase PostgreSQL (with cache fallback)
  const loadData = async () => {
    try {
      await MarketplaceStore.initializeDatabase();
      const [allListings, allReviews, savedWishlist] = await Promise.all([
        SupabaseMarketplaceService.getListings(),
        Promise.resolve(MarketplaceStore.getReviews()),
        SupabaseMarketplaceService.getUserWishlist(baseUser.uid),
      ]);
      setListings(allListings);
      setReviews(allReviews);
      setWishlistIds(savedWishlist);
      setOrders(MarketplaceStore.getOrders(baseUser.email));
    } catch (err) {
      console.warn('Initial load warning:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [baseUser.uid, baseUser.email]);

  // Sync activeGame with filters
  const handleSelectGame = (game: GameType | 'all') => {
    setActiveGame(game);
    setFilters((prev) => ({ ...prev, game }));
    setCurrentPageIndex(1);
  };

  // Navigation Handler
  const handleNavigatePage = (page: string) => {
    if (page === 'admin') {
      setIsAdminOpen(true);
      return;
    }
    if (page === 'dashboard_chats') {
      setIsChatOpen(true);
      return;
    }
    if (page === 'dashboard_offers') {
      setDashboardInitialTab('offers');
      setCurrentPage('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (page === 'wishlist') {
      setDashboardInitialTab('wishlist');
      setCurrentPage('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (page === 'notifications') {
      setDashboardInitialTab('notifications');
      setCurrentPage('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (page === 'dashboard') {
      setDashboardInitialTab('overview');
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Filtered & Sorted Accounts
  const filteredListings = useMemo(() => {
    return listings
      .filter((listing) => {
        // Game Category Filter
        if (filters.game !== 'all' && listing.game !== filters.game) {
          return false;
        }

        // Search query (title, game, seller, character ID, tags)
        if (filters.search.trim()) {
          const q = filters.search.toLowerCase();
          const matchTitle = listing.title.toLowerCase().includes(q);
          const matchId = listing.id.toLowerCase().includes(q);
          const matchGame = listing.game.toLowerCase().includes(q);
          const matchSeller = listing.sellerName.toLowerCase().includes(q);
          const matchTags = listing.tags?.some((t) => t.toLowerCase().includes(q));
          const matchBgmiChar = listing.bgmi?.characterId?.includes(q);
          const matchGlacier = listing.bgmi?.glacierM416?.toLowerCase().includes(q);
          const matchXSuit = listing.bgmi?.xSuits?.toLowerCase().includes(q);
          const matchRank =
            listing.bgmi?.currentRank?.toLowerCase().includes(q) ||
            listing.freefire?.rank?.toLowerCase().includes(q) ||
            listing.valorant?.rank?.toLowerCase().includes(q);

          if (
            !matchTitle &&
            !matchId &&
            !matchGame &&
            !matchSeller &&
            !matchTags &&
            !matchBgmiChar &&
            !matchGlacier &&
            !matchXSuit &&
            !matchRank
          ) {
            return false;
          }
        }

        // Min & Max Price Ceiling
        if (filters.minPrice > 0 && listing.price < filters.minPrice) {
          return false;
        }
        if (listing.price > filters.maxPrice) {
          return false;
        }

        // Min Level Filter
        const accountLevel =
          listing.bgmi?.accountLevel ||
          listing.freefire?.accountLevel ||
          listing.valorant?.accountLevel ||
          listing.codm?.accountLevel ||
          listing.clash?.townHallLevel ||
          0;
        if (filters.minLevel > 0 && accountLevel < filters.minLevel) {
          return false;
        }

        // Rank Filter
        if (filters.rank && filters.rank !== 'All') {
          const r = filters.rank.toLowerCase();
          const bgmiRank = listing.bgmi?.currentRank?.toLowerCase() || '';
          const ffRank = listing.freefire?.rank?.toLowerCase() || '';
          const valRank = listing.valorant?.rank?.toLowerCase() || '';
          const codmRank = listing.codm?.multiplayerRank?.toLowerCase() || '';
          const cocTh = listing.clash?.townHallLevel ? `th${listing.clash.townHallLevel}` : '';

          const rankMatch =
            bgmiRank.includes(r) ||
            ffRank.includes(r) ||
            valRank.includes(r) ||
            codmRank.includes(r) ||
            cocTh.includes(r);

          if (!rankMatch) return false;
        }

        // Rare Skin & Collection Filter
        if (filters.rareSkin && filters.rareSkin !== 'all') {
          const skinQ = filters.rareSkin.toLowerCase();
          const titleMatch = listing.title.toLowerCase().includes(skinQ);
          const descMatch = listing.description.toLowerCase().includes(skinQ);
          const tagsMatch = listing.tags?.some((t) => t.toLowerCase().includes(skinQ));
          const bgmiGlacier = listing.bgmi?.glacierM416?.toLowerCase().includes(skinQ);
          const bgmiXSuit = listing.bgmi?.xSuits?.toLowerCase().includes(skinQ);
          const ffEvo = listing.freefire?.evoGuns?.toLowerCase().includes(skinQ);
          const ffBundle = listing.freefire?.rareBundles?.toLowerCase().includes(skinQ);
          const valVandal = listing.valorant?.vandalSkins?.toLowerCase().includes(skinQ);
          const valKnife = listing.valorant?.knifeSkins?.toLowerCase().includes(skinQ);
          const valCol = listing.valorant?.collections?.toLowerCase().includes(skinQ);
          const clashMatch =
            listing.clash?.troopLevels?.toLowerCase().includes(skinQ) ||
            listing.clash?.baseProgress?.toLowerCase().includes(skinQ);

          if (
            !titleMatch &&
            !descMatch &&
            !tagsMatch &&
            !bgmiGlacier &&
            !bgmiXSuit &&
            !ffEvo &&
            !ffBundle &&
            !valVandal &&
            !valKnife &&
            !valCol &&
            !clashMatch
          ) {
            return false;
          }
        }

        // Verified seller only
        if (filters.verifiedOnly && !listing.sellerVerified) {
          return false;
        }

        // Store / Seller Filter (matches by sellerId without exposing private email)
        if (filters.sellerFilter && filters.sellerFilter !== 'all') {
          if (listing.sellerId !== filters.sellerFilter) {
            return false;
          }
        }

        // Public marketplace display rule:
        // Only show approved and sold listings. Pending approval items appear in seller's dashboard only.
        if (listing.status !== 'approved' && listing.status !== 'sold') {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        switch (filters.sortBy) {
          case 'price-asc':
            return a.price - b.price;
          case 'price-desc':
            return b.price - a.price;
          case 'level-desc': {
            const levelA = a.bgmi?.accountLevel || a.freefire?.accountLevel || a.valorant?.accountLevel || 0;
            const levelB = b.bgmi?.accountLevel || b.freefire?.accountLevel || b.valorant?.accountLevel || 0;
            return levelB - levelA;
          }
          case 'recent':
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          case 'featured':
          default:
            return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
        }
      });
  }, [listings, filters]);

  // Paginated Listings Slice
  const totalPages = Math.ceil(filteredListings.length / ITEMS_PER_PAGE) || 1;
  const paginatedListings = useMemo(() => {
    const start = (currentPageIndex - 1) * ITEMS_PER_PAGE;
    return filteredListings.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredListings, currentPageIndex]);

  // Featured Accounts for homepage section
  const featuredListings = useMemo(() => {
    return listings.filter((l) => l.isFeatured && (l.status === 'approved' || (l as any).status === 'available'));
  }, [listings]);

  // Live unread chat & notification counts backed by Supabase Realtime
  useEffect(() => {
    let active = true;
    const refreshBadges = async () => {
      try {
        const [convs, notifs] = await Promise.all([
          SupabaseChatService.getConversations(currentUser),
          SupabaseDashboardService.getNotifications(currentUser),
        ]);
        if (!active) return;
        const chatTotal = convs.reduce((sum, c) => {
          const isBuyer =
            (c.buyerId && currentUser.uid && c.buyerId === currentUser.uid) ||
            (c.buyerEmail && c.buyerEmail.toLowerCase() === currentUser.email.toLowerCase());
          return sum + (isBuyer ? c.buyerUnread : c.sellerUnread);
        }, 0);
        setUnreadChatCount(chatTotal);
        setUnreadNotificationCount(notifs.filter((n) => !n.isRead).length);
      } catch {
        // Keep previous counts on transient network error
      }
    };

    refreshBadges();

    const unsubConv = SupabaseChatService.subscribeToUserConversations(currentUser.uid, () => {
      refreshBadges();
    });
    const unsubNotif = SupabaseDashboardService.subscribeToNotifications(currentUser.uid, () => {
      refreshBadges();
    });

    return () => {
      active = false;
      unsubConv();
      unsubNotif();
    };
  }, [currentUser.uid, currentUser.email, isChatOpen, currentPage]);

  // Unique sellers list for dropdown (public store name + ID only, never private email)
  const availableSellers = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    listings.forEach((l) => {
      if ((l.status === 'approved' || l.status === 'sold') && l.sellerId && l.sellerName) {
        map.set(l.sellerId, { id: l.sellerId, name: l.sellerName });
      }
    });
    return Array.from(map.values());
  }, [listings]);

  // Auth Handlers
  const handleSetCurrentUser = (profile: UserAccountProfile) => {
    MarketplaceStore.setCurrentUser(profile);
    setLocalUser(profile);
  };

  const handleLoginAs = (email: string) => {
    const logged = MarketplaceStore.loginAsEmail(email);
    handleSetCurrentUser(logged);
    setIsAuthModalOpen(false);
    refreshProfile();
    showNotification(`Logged in as: ${logged.email} (${logged.storeName})`);
  };

  const handleLogout = async () => {
    try {
      await supabaseLogout();
    } catch {
      // offline fallback
    }
    const guest = MarketplaceStore.loginAsEmail('gamer.buyer@gmail.com', 'Gamer Guest');
    handleSetCurrentUser(guest);
    showNotification('Logged out. Switched to guest browsing profile.');
  };

  // Open Chat from anywhere (listing details, card, dashboard) via secure Supabase service
  const handleOpenChatWithSeller = async (listing: GamingListing) => {
    try {
      const conv = await SupabaseChatService.getOrCreateConversation(listing, currentUser);
      setActiveChatConvId(conv.id);
      setIsChatOpen(true);
    } catch (err: any) {
      showNotification(err?.message || 'Unable to start conversation.');
    }
  };

  const handleOpenChatByConvId = (convId?: string) => {
    setActiveChatConvId(convId);
    setIsChatOpen(true);
  };

  // Wishlist toggle (persists to Supabase public.wishlists when connected)
  const handleToggleWishlist = async (listingId: string) => {
    const wasSaved = wishlistIds.includes(listingId);
    try {
      const updatedWishlist = await SupabaseMarketplaceService.toggleWishlist(listingId, wishlistIds);
      setWishlistIds(updatedWishlist);
      showNotification(wasSaved ? 'Removed account from your wishlist' : 'Saved account to your wishlist');
    } catch (err: any) {
      showNotification(err?.message || 'Unable to update wishlist right now.');
    }
  };

  // Shared Pagination Controls Renderer
  const renderPagination = () => {
    if (filteredListings.length <= ITEMS_PER_PAGE) return null;
    const startItem = (currentPageIndex - 1) * ITEMS_PER_PAGE + 1;
    const endItem = Math.min(currentPageIndex * ITEMS_PER_PAGE, filteredListings.length);

    return (
      <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0b0d14] px-5 py-3.5 text-xs">
        <span className="font-mono text-slate-400">
          Showing <strong className="text-white">{startItem}-{endItem}</strong> of{' '}
          <strong className="text-emerald-400">{filteredListings.length}</strong> verified accounts
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPageIndex === 1}
            onClick={() => setCurrentPageIndex((p) => Math.max(1, p - 1))}
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 font-bold text-slate-300 hover:border-emerald-500/50 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Prev</span>
          </button>

          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
            <button
              key={pageNum}
              type="button"
              onClick={() => setCurrentPageIndex(pageNum)}
              className={`h-8 w-8 rounded-lg font-mono font-bold transition-colors cursor-pointer ${
                currentPageIndex === pageNum
                  ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                  : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              {pageNum}
            </button>
          ))}

          <button
            type="button"
            disabled={currentPageIndex === totalPages}
            onClick={() => setCurrentPageIndex((p) => Math.min(totalPages, p + 1))}
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 font-bold text-slate-300 hover:border-emerald-500/50 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#07080c] text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-black">
      {/* Toast Notification Banner */}
      {bannerNotice && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 rounded-xl border border-emerald-500/50 bg-[#0d131a] px-5 py-3 text-xs sm:text-sm font-bold text-emerald-300 shadow-2xl backdrop-blur animate-in fade-in slide-in-from-top-4">
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{bannerNotice}</span>
          <button
            onClick={() => setBannerNotice(null)}
            className="ml-2 text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Navbar */}
      <Navbar
        currentUser={currentUser}
        activeGame={activeGame}
        onSelectGame={handleSelectGame}
        onNavigatePage={handleNavigatePage}
        currentPage={currentPage}
        searchQuery={filters.search}
        onSearchChange={(q) => setFilters((prev) => ({ ...prev, search: q }))}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
        unreadChatCount={unreadChatCount}
        unreadNotificationCount={unreadNotificationCount}
      />

      {/* Page Routing */}
      <main className="flex-1">
        {/* PAGE 1: HOMEPAGE */}
        {currentPage === 'home' && (
          <div>
            {/* Hero Section */}
            <HeroSection
              onSearch={(q) => {
                setFilters((prev) => ({ ...prev, search: q }));
                document.getElementById('marketplace-listings')?.scrollIntoView({ behavior: 'smooth' });
              }}
              searchQuery={filters.search}
              onSelectGame={handleSelectGame}
              activeGame={activeGame}
              totalListingsCount={listings.length}
              onNavigatePage={handleNavigatePage}
            />

            {/* Featured Accounts Horizontal Showcase */}
            {featuredListings.length > 0 && (
              <section className="border-b border-slate-800/80 bg-[#080a12] py-12 px-4 sm:px-6">
                <div className="mx-auto max-w-7xl">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                        <Sparkles className="h-4 w-4" />
                        <span>Exclusive Highlights</span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-white mt-1">
                        Featured Gaming Accounts
                      </h2>
                    </div>

                    <button
                      onClick={() => handleNavigatePage('browse')}
                      className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300"
                    >
                      <span>View All Accounts</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {featuredListings.slice(0, 3).map((item) => (
                      <AccountCard
                        key={item.id}
                        listing={item}
                        onSelect={(acc) => setSelectedListing(acc)}
                        onQuickBuy={(acc) => setCheckoutListing(acc)}
                        isWishlisted={currentUser.wishlist?.includes(item.id)}
                        onToggleWishlist={handleToggleWishlist}
                      />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Main Listings Catalog Section */}
            <section id="marketplace-listings" className="py-12 px-4 sm:px-6">
              <div className="mx-auto max-w-7xl">
                <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                      Browse Gaming Accounts
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-slate-400">
                      Verified BGMI, Free Fire MAX, Valorant, and Clash of Clans accounts with instant middleman escrow.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleNavigatePage('sell')}
                      className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-4 py-2 text-xs font-black text-black shadow-lg shadow-emerald-500/20 hover:from-emerald-400 hover:to-emerald-500"
                    >
                      Sell Your ID
                    </button>
                  </div>
                </div>

                {/* Filter Toolbar */}
                <div className="mb-8">
                  <AccountFilters
                    filters={filters}
                    onChange={(updated) => setFilters((prev) => ({ ...prev, ...updated }))}
                    onReset={() =>
                      setFilters({
                        search: '',
                        game: 'all',
                        minPrice: 0,
                        maxPrice: 60000,
                        minLevel: 0,
                        rank: 'All',
                        verifiedOnly: false,
                        status: 'approved',
                        sortBy: 'recent',
                        sellerFilter: 'all',
                        rareSkin: 'all',
                      })
                    }
                    totalResults={filteredListings.length}
                    availableSellers={availableSellers}
                  />
                </div>

                {/* Listings Grid */}
                {filteredListings.length === 0 ? (
                  <div className="rounded-2xl border border-slate-800 bg-[#0d0f18] p-12 text-center">
                    <ShieldCheck className="mx-auto h-12 w-12 text-emerald-400 mb-3" />
                    <h3 className="text-lg font-bold text-white">No Accounts Found</h3>
                    <p className="mt-1 text-xs text-slate-400 max-w-md mx-auto">
                      No verified listings match your selected price range or search terms. Try clearing filters.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6">
                      {paginatedListings.map((listing) => (
                        <AccountCard
                          key={listing.id}
                          listing={listing}
                          onSelect={(item) => setSelectedListing(item)}
                          onQuickBuy={(item) => setCheckoutListing(item)}
                          isWishlisted={currentUser.wishlist?.includes(listing.id)}
                          onToggleWishlist={handleToggleWishlist}
                        />
                      ))}
                    </div>
                    {renderPagination()}
                  </>
                )}
              </div>
            </section>

            {/* How It Works Quick Infographic */}
            <section className="border-t border-slate-800/80 bg-[#06070b] py-14 px-4 sm:px-6">
              <div className="mx-auto max-w-7xl">
                <div className="text-center max-w-2xl mx-auto mb-10">
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                    Safe Escrow Process
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-white mt-1">
                    Three Steps to 100% Secure Trading
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 mt-2">
                    Never worry about fake middlemen or account recovery scams again.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="rounded-2xl border border-slate-800 bg-[#0d0f18] p-6 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 font-black text-lg border border-emerald-500/30 mb-4">
                      1
                    </div>
                    <h4 className="text-base font-bold text-white mb-2">Browse &amp; Chat</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Inspect authenticated screenshots and chat directly with verified sellers inside our private chat
                      system.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-[#0d0f18] p-6 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 font-black text-lg border border-emerald-500/30 mb-4">
                      2
                    </div>
                    <h4 className="text-base font-bold text-white mb-2">Deposit in Escrow</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Funds are held safely in GAMING STORE Vault. The seller cannot touch your money until you test the
                      game logins.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-[#0d0f18] p-6 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 font-black text-lg border border-emerald-500/30 mb-4">
                      3
                    </div>
                    <h4 className="text-base font-bold text-white mb-2">Verify &amp; Confirm</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Confirm Twitter/Google Play unlink handover. Once satisfied, release payment. Disputed deals
                      receive full 100% refund.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Customer Reviews Section */}
            <ReviewsSection reviews={reviews} onReviewAdded={loadData} />
          </div>
        )}

        {/* PAGE 2: BROWSE ACCOUNTS */}
        {currentPage === 'browse' && (
          <div className="py-10 px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
              <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-black text-white">Marketplace Catalog</h1>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">
                    Showing verified gaming accounts across India. Filter by game, budget, and seller store.
                  </p>
                </div>
                <button
                  onClick={() => handleNavigatePage('sell')}
                  className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-400"
                >
                  List an Account for Sale
                </button>
              </div>

              <div className="mb-6">
                <AccountFilters
                  filters={filters}
                  onChange={(updated) => setFilters((prev) => ({ ...prev, ...updated }))}
                  onReset={() =>
                    setFilters({
                      search: '',
                      game: 'all',
                      minPrice: 0,
                      maxPrice: 60000,
                      minLevel: 0,
                      rank: 'All',
                      verifiedOnly: false,
                      status: 'approved',
                      sortBy: 'recent',
                      sellerFilter: 'all',
                      rareSkin: 'all',
                    })
                  }
                  totalResults={filteredListings.length}
                  availableSellers={availableSellers}
                />
              </div>

              {filteredListings.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-[#0d0f18] p-12 text-center">
                  <ShieldCheck className="mx-auto h-12 w-12 text-emerald-400 mb-3" />
                  <h3 className="text-lg font-bold text-white">No Matching Accounts Found</h3>
                  <p className="mt-1 text-xs text-slate-400 max-w-md mx-auto">
                    Try adjusting your game category, price range, rank, level, or skin filters.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6">
                    {paginatedListings.map((listing) => (
                      <AccountCard
                        key={listing.id}
                        listing={listing}
                        onSelect={(item) => setSelectedListing(item)}
                        onQuickBuy={(item) => setCheckoutListing(item)}
                        isWishlisted={currentUser.wishlist?.includes(listing.id)}
                        onToggleWishlist={handleToggleWishlist}
                      />
                    ))}
                  </div>
                  {renderPagination()}
                </>
              )}
            </div>
          </div>
        )}

        {/* PAGE 3: SELL ACCOUNT PORTAL */}
        {currentPage === 'sell' && (
          <ProtectedRoute
            currentUser={currentUser}
            allowedRoles={['user', 'seller', 'admin']}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onNavigateHome={() => handleNavigatePage('home')}
            featureTitle="Sell Gaming Account"
          >
            <SellAccountPage
              currentUser={currentUser}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              onListingCreated={() => {
                loadData();
                showNotification('Account listing submitted! It will appear in your store dashboard.');
              }}
              onNavigatePage={handleNavigatePage}
            />
          </ProtectedRoute>
        )}

        {/* PAGE 4: USER DASHBOARD */}
        {currentPage === 'dashboard' && (
          <ProtectedRoute
            currentUser={currentUser}
            allowedRoles={['user', 'seller', 'admin']}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onNavigateHome={() => handleNavigatePage('home')}
            featureTitle="User Dashboard & Orders"
          >
            <UserDashboardPage
              currentUser={currentUser}
              allListings={listings}
              onNavigatePage={handleNavigatePage}
              onOpenChat={(convId) => handleOpenChatByConvId(convId)}
              onViewListing={(listingId) => {
                const target = listings.find((l) => l.id === listingId);
                if (target) setSelectedListing(target);
              }}
              onRefreshData={loadData}
              onToggleWishlist={handleToggleWishlist}
              onNotification={showNotification}
              initialTab={dashboardInitialTab}
            />
          </ProtectedRoute>
        )}

        {/* PAGE 5: SCAMMER WALL */}
        {currentPage === 'scammer_wall' && (
          <ScammerWallPage
            currentUser={currentUser}
            onNavigatePage={handleNavigatePage}
            onNotification={showNotification}
          />
        )}

        {/* PAGE 6-12: POLICY & GUIDE PAGES */}
        {[
          'how_it_works',
          'safety',
          'about',
          'contact',
          'terms',
          'privacy',
          'refund',
        ].includes(currentPage) && (
          <PolicyPages
            initialPage={currentPage as any}
            onNavigatePage={handleNavigatePage}
            onNotification={showNotification}
          />
        )}
      </main>

      {/* Main Footer */}
      <Footer
        onOpenAdmin={() => setIsAdminOpen(true)}
        onOpenTrackOrder={() => {
          setTrackingOrderId('');
          setIsTrackOrderOpen(true);
        }}
        onSelectGame={(game) => {
          handleSelectGame(game);
          handleNavigatePage('browse');
        }}
        onNavigatePage={handleNavigatePage}
      />

      {/* Account Detail Modal */}
      {selectedListing && (
        <AccountDetailModal
          listing={selectedListing}
          currentUser={currentUser}
          onClose={() => setSelectedListing(null)}
          onBuyNow={(acc) => {
            setSelectedListing(null);
            setCheckoutListing(acc);
          }}
          onOpenChat={(acc) => {
            setSelectedListing(null);
            handleOpenChatWithSeller(acc);
          }}
          onToggleWishlist={handleToggleWishlist}
          onNotification={showNotification}
        />
      )}

      {/* Escrow Checkout Modal */}
      {checkoutListing && (
        <CheckoutModal
          account={checkoutListing}
          onClose={() => setCheckoutListing(null)}
          onOrderSuccess={() => {
            loadData();
            showNotification('Order placed and secured in Escrow Vault!');
          }}
        />
      )}

      {/* Order Tracking Modal */}
      {isTrackOrderOpen && (
        <OrderTrackingModal
          initialOrderId={trackingOrderId}
          onClose={() => setIsTrackOrderOpen(false)}
        />
      )}

      {/* Admin & Seller Moderation Hub */}
      {isAdminOpen && (
        <ProtectedRoute
          currentUser={currentUser}
          allowedRoles={['admin']}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onNavigateHome={() => setIsAdminOpen(false)}
          featureTitle="Super Admin Security Panel"
        >
          <AdminDashboard
            currentUser={currentUser}
            onClose={() => setIsAdminOpen(false)}
            onRefreshData={loadData}
            onNotification={showNotification}
          />
        </ProtectedRoute>
      )}

      {/* Real-time Private Chat Modal */}
      {isChatOpen && (
        <ChatSystemModal
          currentUser={currentUser}
          allListings={listings}
          initialConversationId={activeChatConvId}
          onClose={() => setIsChatOpen(false)}
          onViewListing={(listingId) => {
            const target = listings.find((l) => l.id === listingId);
            if (target) {
              setIsChatOpen(false);
              setSelectedListing(target);
            }
          }}
          onRefreshData={loadData}
          onNotification={showNotification}
        />
      )}

      {/* Supabase Authentication & Profile Modal */}
      <SupabaseAuthModal
        isOpen={isAuthModalOpen}
        initialTab={authModalInitialTab}
        onClose={() => {
          setIsAuthModalOpen(false);
          setAuthModalInitialTab('signin');
          clearPasswordRecovery();
        }}
        onSuccess={(email) => {
          refreshProfile();
          loadData();
          clearPasswordRecovery();
          showNotification(`Authenticated as ${email}`);
        }}
      />
    </div>
  );
}
