import { getSupabase } from '../lib/supabase.ts';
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
        console.warn('Supabase getListings error:', error.message);
        return MarketplaceStore.getListings();
      }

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
    } catch (err) {
      console.warn('Supabase getListings exception:', err);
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
          await supabase
            .from('wishlists')
            .delete()
            .eq('user_id', uid)
            .eq('listing_id', listingId);
          return currentWishlist.filter((id) => id !== listingId);
        } else {
          await supabase.from('wishlists').insert({
            user_id: uid,
            listing_id: listingId,
          });
          return [...currentWishlist, listingId];
        }
      }
    }

    // Local preview fallback
    return MarketplaceStore.toggleWishlist(listingId);
  }

  /**
   * Create Escrow Order
   */
  static async createOrder(orderData: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Promise<Order> {
    const supabase = getSupabase();
    if (!supabase) {
      return MarketplaceStore.createOrder(orderData);
    }

    const orderRef = `GS-ORD-${Math.floor(10000 + Math.random() * 90000)}`;

    const { data, error } = await supabase
      .from('orders')
      .insert({
        order_reference: orderRef,
        listing_id: orderData.listingId,
        buyer_id: orderData.sellerId, // fallback mapping if buyer_id not known
        seller_id: orderData.sellerId,
        price: orderData.price,
        customer_name: orderData.customerName,
        customer_email: orderData.customerEmail,
        customer_phone: orderData.customerPhone,
        in_game_ign: orderData.customerInGameIgn,
        payment_method: orderData.paymentMethod,
        payment_status: orderData.paymentStatus,
        order_status: orderData.orderStatus,
        transaction_id: orderData.transactionId,
        notes: orderData.notes,
      })
      .select()
      .single();

    if (error) {
      console.warn('Supabase order insert error, using local fallback:', error);
      return MarketplaceStore.createOrder(orderData);
    }

    // Mark listing as sold
    await supabase.from('listings').update({ status: 'sold' }).eq('id', orderData.listingId);

    return {
      ...orderData,
      id: data.order_reference || data.id,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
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

    const channel = supabase
      .channel(`chat_${conversationId}`)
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
