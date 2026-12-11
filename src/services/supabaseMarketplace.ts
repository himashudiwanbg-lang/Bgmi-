import {
  getSupabase,
  getSupabaseCredentials,
  clearManualSupabaseCredentials,
  setSupabaseConnectionError,
} from '../lib/supabase.ts';
import { GamingListing, Order, ChatMessage, ScamReport, GameType } from '../types/marketplace.ts';
import { MarketplaceStore } from './marketplaceStore.ts';

export class SupabaseMarketplaceService {
  /**
   * Resolve stored image path or URL to a displayable public URL
   */
  private static resolveListingImageUrl(imageUrlOrPath: string): string {
    if (!imageUrlOrPath) return '/src/assets/images/hero_bgmi_showcase_1796883008380.jpg';
    if (
      imageUrlOrPath.startsWith('http://') ||
      imageUrlOrPath.startsWith('https://') ||
      imageUrlOrPath.startsWith('blob:') ||
      imageUrlOrPath.startsWith('/')
    ) {
      return imageUrlOrPath;
    }
    const supabase = getSupabase();
    if (supabase) {
      const { data } = supabase.storage.from('listing-images').getPublicUrl(imageUrlOrPath);
      return data.publicUrl;
    }
    return imageUrlOrPath;
  }

  /**
   * Fetch listings from Supabase PostgreSQL (RLS enforces public sees approved/sold,
   * sellers also see their own pending/draft listings, admins see all).
   * Never exposes private seller phone or raw personal details.
   */
  static async getListings(): Promise<GamingListing[]> {
    const supabase = getSupabase();
    if (!supabase) {
      return MarketplaceStore.getListings();
    }

    try {
      const { data, error } = await supabase
        .from('listings')
        .select(`
          *,
          seller:seller_id (
            id,
            full_name,
            store_name,
            verification_badge,
            rating,
            total_sales
          ),
          images:listing_images (
            image_url,
            is_primary,
            display_order
          )
        `)
        .order('created_at', { ascending: false });

      if (error) {
        const msg = error.message || '';
        const isNetworkError =
          msg.toLowerCase().includes('failed to fetch') ||
          msg.toLowerCase().includes('networkerror') ||
          msg.toLowerCase().includes('load failed');

        if (isNetworkError) {
          setSupabaseConnectionError(
            'Saved Supabase URL could not be reached (project may be paused or URL invalid). Reconnect in Settings.'
          );
          // If the unreachable URL came from stale browser localStorage, clear it so the app runs cleanly
          if (getSupabaseCredentials().source === 'localStorage') {
            clearManualSupabaseCredentials();
          }
        } else {
          setSupabaseConnectionError(msg);
        }
        return MarketplaceStore.getListings();
      }
      setSupabaseConnectionError(null);

      const gameLabels: Record<string, string> = {
        bgmi: 'BGMI',
        freefire: 'Free Fire MAX',
        valorant: 'Valorant',
        clashofclans: 'Clash of Clans',
        codm: 'Call of Duty Mobile',
        pubg: 'PUBG Mobile',
        other: 'Other Games',
      };

      // Map real Supabase rows to GamingListing interface
      return (data || []).map((row: any) => {
        const sortedImages = Array.isArray(row.images)
          ? [...row.images].sort((a, b) => {
              if (a.is_primary && !b.is_primary) return -1;
              if (!a.is_primary && b.is_primary) return 1;
              return (a.display_order || 0) - (b.display_order || 0);
            })
          : [];

        return {
          id: row.id,
          game: row.game_id as GameType,
          gameTitle: gameLabels[row.game_id] || String(row.game_id).toUpperCase(),
          title: row.title,
          price: Number(row.price),
          originalPrice: row.original_price ? Number(row.original_price) : undefined,
          description: row.description,
          screenshots:
            sortedImages.length > 0
              ? sortedImages.map((img: any) => this.resolveListingImageUrl(img.image_url))
              : ['/src/assets/images/hero_bgmi_showcase_1796883008380.jpg'],
          accountAge: row.account_age || '2+ Years',
          status: row.status,
          approvalNotes: row.approval_notes,
          isFeatured: Boolean(row.is_featured),
          isVerified: Boolean(row.is_verified),
          tags: row.tags || [],
          linkedVia: row.linked_via,
          viewsCount: row.views_count || 0,
          savesCount: row.saves_count || 0,
          createdAt: row.created_at,
          sellerId: row.seller_id,
          // Never expose private seller email publicly
          sellerEmail: '',
          sellerName: row.seller?.store_name || row.seller?.full_name || 'Verified Store',
          sellerVerified: Boolean(row.seller?.verification_badge),
          sellerRating: Number(row.seller?.rating) || 5.0,
          sellerCompletedDeals: row.seller?.total_sales || 0,
          bgmi: row.bgmi_attributes || undefined,
          freefire: row.freefire_attributes || undefined,
          valorant: row.valorant_attributes || undefined,
          clash: row.clash_attributes || undefined,
          codm: row.codm_attributes || undefined,
        };
      });
    } catch (err: any) {
      const msg = err?.message || 'Unable to connect to Supabase.';
      setSupabaseConnectionError(msg);
      if (
        msg.toLowerCase().includes('failed to fetch') &&
        getSupabaseCredentials().source === 'localStorage'
      ) {
        clearManualSupabaseCredentials();
      }
      return MarketplaceStore.getListings();
    }
  }

  /**
   * Create a new listing in Supabase (Initial status MUST be pending_approval)
   */
  static async createListing(
    listingData: Omit<GamingListing, 'id' | 'createdAt' | 'viewsCount' | 'savesCount'>,
    storagePaths?: string[]
  ): Promise<GamingListing> {
    // Enforce initial status as pending_approval so sellers can never self-approve
    const enforcedPayload = {
      ...listingData,
      status: 'pending_approval' as const,
    };

    const supabase = getSupabase();
    if (!supabase) {
      return MarketplaceStore.createListing(enforcedPayload);
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    let sellerUuid = sessionData.session?.user?.id || listingData.sellerId;

    if (!uuidRegex.test(sellerUuid)) {
      throw new Error('Please sign in with your Supabase account before submitting a listing.');
    }

    const { data, error } = await supabase
      .from('listings')
      .insert({
        game_id: listingData.game,
        title: listingData.title,
        price: listingData.price,
        original_price: listingData.originalPrice || null,
        description: listingData.description,
        account_age: listingData.accountAge || null,
        linked_via: listingData.linkedVia,
        status: 'pending_approval',
        is_featured: false,
        is_verified: listingData.isVerified || false,
        seller_id: sellerUuid,
        tags: listingData.tags || [],
        bgmi_attributes: (listingData.bgmi as any) || null,
        freefire_attributes: (listingData.freefire as any) || null,
        valorant_attributes: (listingData.valorant as any) || null,
        clash_attributes: (listingData.clash as any) || null,
        codm_attributes: (listingData.codm as any) || null,
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to save listing in Supabase database.');
    }

    // Save storage paths (or URLs) into listing_images table
    const imagesToSave =
      storagePaths && storagePaths.length > 0 ? storagePaths : listingData.screenshots || [];
    if (imagesToSave.length > 0) {
      const imageRows = imagesToSave.map((imgPath, idx) => ({
        listing_id: data.id,
        image_url: imgPath,
        is_primary: idx === 0,
        display_order: idx,
      }));
      const { error: imgErr } = await supabase.from('listing_images').insert(imageRows);
      if (imgErr) {
        console.warn('Warning saving listing_images:', imgErr.message);
      }
    }

    const createdListing: GamingListing = {
      ...enforcedPayload,
      id: data.id,
      sellerId: sellerUuid,
      viewsCount: 0,
      savesCount: 0,
      createdAt: data.created_at,
    };

    return createdListing;
  }

  /**
   * Moderate listing (Admin Approve - makes listing public)
   */
  static async approveListing(listingId: string, notes?: string): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      const { error } = await supabase
        .from('listings')
        .update({
          status: 'approved',
          approval_notes: notes || 'Verified and approved by GAMING STORE Admin',
          updated_at: new Date().toISOString(),
        })
        .eq('id', listingId);

      if (error) {
        throw new Error(error.message || 'Admin permission required to approve listings.');
      }
      return;
    }
    await MarketplaceStore.approveListing(listingId, notes);
  }

  /**
   * Moderate listing (Admin Reject)
   */
  static async rejectListing(listingId: string, notes: string): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      const { error } = await supabase
        .from('listings')
        .update({
          status: 'rejected',
          approval_notes: notes,
          updated_at: new Date().toISOString(),
        })
        .eq('id', listingId);

      if (error) {
        throw new Error(error.message || 'Admin permission required to reject listings.');
      }
      return;
    }
    await MarketplaceStore.rejectListing(listingId, notes);
  }

  /**
   * Update listing (Sellers cannot self-approve; RLS & client enforce this)
   */
  static async updateListing(
    listingId: string,
    updates: Partial<GamingListing>,
    userEmail?: string,
    isAdmin = false
  ): Promise<void> {
    // Prevent non-admins from setting status to 'approved'
    if (!isAdmin && updates.status === 'approved') {
      throw new Error('Sellers cannot approve their own listings. Wait for Admin moderation.');
    }

    const supabase = getSupabase();
    if (supabase) {
      const payload: Record<string, any> = {
        updated_at: new Date().toISOString(),
      };
      if (updates.title !== undefined) payload.title = updates.title;
      if (updates.price !== undefined) payload.price = updates.price;
      if (updates.originalPrice !== undefined) payload.original_price = updates.originalPrice;
      if (updates.description !== undefined) payload.description = updates.description;
      if (updates.status !== undefined) payload.status = updates.status;
      if (updates.isFeatured !== undefined && isAdmin) payload.is_featured = updates.isFeatured;
      if (updates.linkedVia !== undefined) payload.linked_via = updates.linkedVia;

      const { error } = await supabase.from('listings').update(payload).eq('id', listingId);
      if (error) {
        throw new Error(error.message || 'Failed to update listing in Supabase.');
      }
      return;
    }
    await MarketplaceStore.updateListing(listingId, updates, userEmail || '');
  }

  /**
   * Delete listing
   */
  static async deleteListing(listingId: string, userEmail?: string): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('listing_images').delete().eq('listing_id', listingId);
      const { error } = await supabase.from('listings').delete().eq('id', listingId);
      if (error) {
        throw new Error(error.message || 'Failed to delete listing from Supabase.');
      }
      return;
    }
    await MarketplaceStore.deleteListing(listingId, userEmail || '');
  }

  /**
   * Fetch authenticated user's wishlist IDs from public.wishlists
   */
  static async getUserWishlist(userId?: string): Promise<string[]> {
    const supabase = getSupabase();
    if (!supabase) {
      return MarketplaceStore.getCurrentUser().wishlist || [];
    }

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id || userId;
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uid || !uuidRegex.test(uid)) {
        return MarketplaceStore.getCurrentUser().wishlist || [];
      }

      const { data, error } = await supabase
        .from('wishlists')
        .select('listing_id')
        .eq('user_id', uid);

      if (error || !data) {
        return MarketplaceStore.getCurrentUser().wishlist || [];
      }
      return data.map((row: any) => row.listing_id);
    } catch {
      return MarketplaceStore.getCurrentUser().wishlist || [];
    }
  }

  /**
   * Toggle wishlist entry in Supabase public.wishlists
   */
  static async toggleWishlist(listingId: string, currentWishlist: string[]): Promise<string[]> {
    const isAlreadySaved = currentWishlist.includes(listingId);
    const supabase = getSupabase();

    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id;
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

      if (uid && uuidRegex.test(uid) && uuidRegex.test(listingId)) {
        if (isAlreadySaved) {
          const { error } = await supabase
            .from('wishlists')
            .delete()
            .eq('user_id', uid)
            .eq('listing_id', listingId);
          if (error) {
            throw new Error(error.message || 'Unable to remove item from wishlist.');
          }
          return currentWishlist.filter((id) => id !== listingId);
        } else {
          const { error } = await supabase.from('wishlists').insert({
            user_id: uid,
            listing_id: listingId,
          });
          if (error) {
            throw new Error(error.message || 'Unable to save item to wishlist.');
          }
          return [...currentWishlist, listingId];
        }
      }
    }

    // Local preview fallback
    return MarketplaceStore.toggleWishlist(listingId);
  }

  /**
   * Create Escrow Order via server-side create_escrow_order RPC (uses authentic auth.uid()
   * as buyer_id and authoritative DB price; prevents self-purchase & price tampering).
   */
  static async createOrder(orderData: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Promise<Order> {
    const supabase = getSupabase();
    if (!supabase) {
      return MarketplaceStore.createOrder(orderData);
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const buyerUuid = sessionData.session?.user?.id;
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!buyerUuid || !uuidRegex.test(buyerUuid)) {
      throw new Error('Please sign in with your Supabase account before placing an escrow order.');
    }
    if (buyerUuid === orderData.sellerId) {
      throw new Error('You cannot purchase your own listing.');
    }

    // Primary: server-side SECURITY DEFINER RPC atomically verifies price, creates order, and marks listing sold
    if (uuidRegex.test(orderData.listingId)) {
      const { data: rpcOrder, error: rpcError } = await (supabase as any).rpc('create_escrow_order', {
        p_listing_id: orderData.listingId,
        p_customer_name: orderData.customerName,
        p_customer_email: orderData.customerEmail,
        p_customer_phone: orderData.customerPhone,
        p_in_game_ign: orderData.customerInGameIgn || 'Player_IGN',
        p_payment_method: orderData.paymentMethod,
        p_transaction_id: orderData.transactionId,
        p_notes: orderData.notes || '',
      });

      if (!rpcError && rpcOrder) {
        return {
          ...orderData,
          id: rpcOrder.order_reference || rpcOrder.id,
          price: Number(rpcOrder.price) || orderData.price,
          paymentStatus: rpcOrder.payment_status,
          orderStatus: rpcOrder.order_status,
          createdAt: rpcOrder.created_at,
          updatedAt: rpcOrder.updated_at,
        };
      }

      // Propagate authorization or availability errors immediately
      if (
        rpcError &&
        (rpcError.message.includes('cannot purchase') ||
          rpcError.message.includes('no longer available') ||
          rpcError.message.includes('Authentication required'))
      ) {
        throw new Error(rpcError.message);
      }
    }

    // Fallback direct INSERT with authenticated buyer_id (if RPC migration not yet applied)
    const orderRef = `GS-ORD-${Math.floor(10000 + Math.random() * 90000)}`;
    const { data, error } = await supabase
      .from('orders')
      .insert({
        order_reference: orderRef,
        listing_id: orderData.listingId,
        buyer_id: buyerUuid,
        seller_id: orderData.sellerId,
        price: orderData.price,
        customer_name: orderData.customerName,
        customer_email: orderData.customerEmail,
        customer_phone: orderData.customerPhone,
        in_game_ign: orderData.customerInGameIgn,
        payment_method: orderData.paymentMethod,
        payment_status: 'pending',
        order_status: 'verification_pending',
        transaction_id: orderData.transactionId,
        notes: orderData.notes,
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Unable to place escrow order in Supabase.');
    }

    return {
      ...orderData,
      id: data.order_reference || data.id,
      paymentStatus: data.payment_status,
      orderStatus: data.order_status,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  /**
   * Fetch Scam Reports from Supabase public.scam_reports (RLS enforces public sees verified,
   * reporters see own, admins see all).
   */
  static async getScamReports(): Promise<ScamReport[]> {
    const supabase = getSupabase();
    if (!supabase) {
      return MarketplaceStore.getAllScamReports();
    }

    const { data, error } = await supabase
      .from('scam_reports')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      return MarketplaceStore.getAllScamReports();
    }

    return data.map((row: any) => ({
      id: row.id,
      reportedUsername: row.reported_username,
      reportedContact: row.reported_contact,
      game: (row.game || 'bgmi') as GameType,
      description: row.description,
      evidenceDetails: row.evidence_details || '',
      screenshotUrls: row.screenshot_urls || [],
      reporterEmail: row.reporter_email || '',
      reporterName: row.reporter_name || 'Community Member',
      status: row.status,
      adminNotes: row.admin_notes || undefined,
      verifiedAt: row.verified_at || undefined,
      createdAt: row.created_at,
    }));
  }

  /**
   * Submit a new Scam Report (always starts as pending_review)
   */
  static async submitScamReport(
    report: Omit<ScamReport, 'id' | 'status' | 'createdAt'>
  ): Promise<ScamReport> {
    const supabase = getSupabase();
    if (!supabase) {
      return MarketplaceStore.submitScamReport(report);
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user?.id || null;

    const { data, error } = await supabase
      .from('scam_reports')
      .insert({
        reported_username: report.reportedUsername.trim().slice(0, 120),
        reported_contact: report.reportedContact.trim().slice(0, 160),
        game: report.game,
        description: report.description.trim().slice(0, 1000),
        evidence_details: (report.evidenceDetails || '').trim().slice(0, 1000) || null,
        screenshot_urls: report.screenshotUrls || [],
        reporter_id: uid,
        reporter_email: report.reporterEmail.trim().slice(0, 160),
        reporter_name: (report.reporterName || 'Community Member').trim().slice(0, 120),
        status: 'pending_review',
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to submit scam report.');
    }

    return {
      id: data.id,
      reportedUsername: data.reported_username,
      reportedContact: data.reported_contact,
      game: data.game as GameType,
      description: data.description,
      evidenceDetails: data.evidence_details || '',
      screenshotUrls: data.screenshot_urls || [],
      reporterEmail: data.reporter_email,
      reporterName: data.reporter_name || 'Community Member',
      status: data.status,
      createdAt: data.created_at,
    };
  }

  /**
   * Admin: Moderate Scam Report in Supabase (enforced by is_admin() RLS)
   */
  static async moderateScamReport(
    reportId: string,
    status: 'verified' | 'rejected',
    adminNotes: string
  ): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      const { error } = await supabase
        .from('scam_reports')
        .update({
          status,
          admin_notes: adminNotes,
          verified_at: status === 'verified' ? new Date().toISOString() : null,
        })
        .eq('id', reportId);

      if (error) {
        throw new Error(error.message || 'Admin permission required to moderate scam reports.');
      }
      return;
    }
    MarketplaceStore.moderateScamReport(reportId, status, adminNotes);
  }

  /**
   * Admin: Fetch user directory via server-verified get_admin_profiles RPC
   */
  static async getAdminUsers(): Promise<any[]> {
    const supabase = getSupabase();
    if (!supabase) {
      return MarketplaceStore.getAllUsers();
    }

    const { data: rpcUsers, error: rpcErr } = await (supabase as any).rpc('get_admin_profiles');
    if (!rpcErr && Array.isArray(rpcUsers)) {
      return rpcUsers.map((row: any) => ({
        uid: row.id,
        email: row.email || '',
        name: row.full_name || row.email?.split('@')[0] || 'Member',
        storeName: row.store_name || 'Gaming Store Member',
        phone: row.phone || '',
        role: row.role || 'user',
        verified: Boolean(row.is_verified),
        verificationBadge: Boolean(row.verification_badge),
        rating: Number(row.rating) || 5.0,
        totalReviews: row.total_reviews || 0,
        totalSales: row.total_sales || 0,
        joinedDate: new Date(row.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        wishlist: [],
        status: row.status || 'active',
      }));
    }

    // Fallback to safe non-PII columns if audit migration isn't applied yet
    const { data } = await supabase
      .from('profiles')
      .select(
        'id, full_name, store_name, role, is_verified, verification_badge, rating, total_reviews, total_sales, status, created_at'
      )
      .order('created_at', { ascending: false });

    if (!data) return MarketplaceStore.getAllUsers();

    return data.map((row: any) => ({
      uid: row.id,
      email: '',
      name: row.full_name || 'Member',
      storeName: row.store_name || 'Gaming Store Member',
      phone: '',
      role: row.role || 'user',
      verified: Boolean(row.is_verified),
      verificationBadge: Boolean(row.verification_badge),
      rating: Number(row.rating) || 5.0,
      totalReviews: row.total_reviews || 0,
      totalSales: row.total_sales || 0,
      joinedDate: new Date(row.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      wishlist: [],
      status: row.status || 'active',
    }));
  }

  /**
   * Admin: Update user verification badge or account status in Supabase
   */
  static async updateUserModeration(
    userId: string,
    email: string,
    updates: { verificationBadge?: boolean; status?: 'active' | 'suspended' | 'banned' }
  ): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      const payload: Record<string, any> = { updated_at: new Date().toISOString() };
      if (updates.verificationBadge !== undefined) {
        payload.verification_badge = updates.verificationBadge;
        payload.is_verified = updates.verificationBadge;
      }
      if (updates.status !== undefined) {
        payload.status = updates.status;
      }
      const { error } = await supabase.from('profiles').update(payload).eq('id', userId);
      if (error) {
        throw new Error(error.message || 'Admin permission required to moderate user accounts.');
      }
      return;
    }

    if (updates.verificationBadge !== undefined) {
      MarketplaceStore.toggleUserVerification(email, updates.verificationBadge);
    }
    if (updates.status !== undefined) {
      MarketplaceStore.setUserStatus(email, updates.status);
    }
  }

  /**
   * Admin: Fetch orders from Supabase public.orders
   */
  static async getAdminOrders(fallbackEmail: string): Promise<Order[]> {
    const supabase = getSupabase();
    if (!supabase) {
      return MarketplaceStore.getOrders(fallbackEmail);
    }

    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        listing:listing_id (title, game_id),
        seller:seller_id (store_name, full_name)
      `)
      .order('created_at', { ascending: false });

    if (error || !data) {
      return MarketplaceStore.getOrders(fallbackEmail);
    }

    return data.map((row: any) => ({
      id: row.order_reference || row.id,
      listingId: row.listing_id,
      accountTitle: row.listing?.title || 'Gaming Account',
      game: (row.listing?.game_id || 'bgmi') as GameType,
      price: Number(row.price) || 0,
      customerName: row.customer_name || 'Buyer',
      customerEmail: row.customer_email || '',
      customerPhone: row.customer_phone || '',
      customerInGameIgn: row.in_game_ign || '',
      paymentMethod: row.payment_method,
      paymentStatus: row.payment_status,
      orderStatus: row.order_status,
      transactionId: row.transaction_id,
      notes: row.notes || '',
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      sellerId: row.seller_id,
      sellerEmail: '',
      sellerName: row.seller?.store_name || row.seller?.full_name || 'Verified Seller',
    }));
  }

  /**
   * Admin: Update order escrow status in Supabase
   */
  static async updateOrderStatus(
    orderIdOrRef: string,
    orderStatus: Order['orderStatus'],
    paymentStatus?: Order['paymentStatus']
  ): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      const payload: Record<string, any> = {
        order_status: orderStatus,
        updated_at: new Date().toISOString(),
      };
      if (paymentStatus) payload.payment_status = paymentStatus;

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const column = uuidRegex.test(orderIdOrRef) ? 'id' : 'order_reference';
      const { error } = await supabase.from('orders').update(payload).eq(column, orderIdOrRef);
      if (error) {
        throw new Error(error.message || 'Admin permission required to update order status.');
      }
      return;
    }
    MarketplaceStore.updateOrderStatus(orderIdOrRef, orderStatus, paymentStatus);
  }

  /**
   * Subscribe to Real-time Chat Messages using Supabase Realtime
   */
  static subscribeToMessages(
    conversationId: string,
    onNewMessage: (msg: ChatMessage) => void
  ) {
    const supabase = getSupabase();
    if (!supabase) return () => {};

    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const channel = supabase
      .channel(`chat_${conversationId}_${suffix}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as any;
          onNewMessage({
            id: row.id,
            conversationId: row.conversation_id,
            senderId: row.sender_id,
            senderEmail: '',
            senderName: 'Gamer',
            text: row.message_text,
            timestamp: row.created_at,
            isOffer: row.is_offer,
            offerAmount: row.offer_amount,
            offerStatus: row.offer_status,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
}
