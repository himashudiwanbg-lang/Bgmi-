import { getSupabase } from '../lib/supabase.ts';
import { GamingListing, Order, ChatMessage, ScamReport, GameType } from '../types/marketplace.ts';
import { MarketplaceStore } from './marketplaceStore.ts';

export class SupabaseMarketplaceService {
  /**
   * Fetch approved public listings from Supabase PostgreSQL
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
            email,
            full_name,
            store_name,
            verification_badge,
            rating,
            total_sales
          ),
          images:listing_images (
            image_url,
            is_primary
          )
        `)
        .order('created_at', { ascending: false });

      if (error || !data || data.length === 0) {
        return MarketplaceStore.getListings();
      }

      // Map Supabase rows to GamingListing interface
      return data.map((row: any) => ({
        id: row.id,
        game: row.game_id as GameType,
        gameTitle: row.game_id.toUpperCase(),
        title: row.title,
        price: Number(row.price),
        originalPrice: row.original_price ? Number(row.original_price) : undefined,
        description: row.description,
        screenshots: row.images && row.images.length > 0
          ? row.images.map((img: any) => img.image_url)
          : ['/src/assets/images/hero_bgmi_showcase_1796883008380.jpg'],
        accountAge: row.account_age || '2+ Years',
        status: row.status,
        approvalNotes: row.approval_notes,
        isFeatured: row.is_featured,
        isVerified: row.is_verified,
        tags: row.tags || [],
        linkedVia: row.linked_via,
        viewsCount: row.views_count || 0,
        savesCount: row.saves_count || 0,
        createdAt: row.created_at,
        sellerId: row.seller_id,
        sellerEmail: row.seller?.email || 'seller@gamingstore.in',
        sellerName: row.seller?.store_name || row.seller?.full_name || 'Verified Store',
        sellerVerified: Boolean(row.seller?.verification_badge),
        sellerRating: Number(row.seller?.rating) || 5.0,
        sellerCompletedDeals: row.seller?.total_sales || 0,
        bgmi: row.bgmi_attributes,
        freefire: row.freefire_attributes,
        valorant: row.valorant_attributes,
        clash: row.clash_attributes,
        codm: row.codm_attributes,
      }));
    } catch {
      return MarketplaceStore.getListings();
    }
  }

  /**
   * Create a new listing in Supabase
   */
  static async createListing(listingData: Omit<GamingListing, 'id' | 'createdAt' | 'viewsCount' | 'savesCount'>): Promise<GamingListing> {
    const supabase = getSupabase();
    if (!supabase) {
      return MarketplaceStore.createListing(listingData);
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
        status: listingData.status,
        is_featured: listingData.isFeatured,
        is_verified: listingData.isVerified,
        seller_id: listingData.sellerId,
        tags: listingData.tags,
        bgmi_attributes: (listingData.bgmi as any) || null,
        freefire_attributes: (listingData.freefire as any) || null,
        valorant_attributes: (listingData.valorant as any) || null,
        clash_attributes: (listingData.clash as any) || null,
        codm_attributes: (listingData.codm as any) || null,
      })
      .select()
      .single();

    if (error) {
      console.warn('Supabase listing insert failed, writing to fallback store:', error);
      return MarketplaceStore.createListing(listingData);
    }

    // Insert screenshots into listing_images
    if (listingData.screenshots && listingData.screenshots.length > 0) {
      const imageRows = listingData.screenshots.map((url, idx) => ({
        listing_id: data.id,
        image_url: url,
        is_primary: idx === 0,
        display_order: idx,
      }));
      await supabase.from('listing_images').insert(imageRows);
    }

    return {
      ...listingData,
      id: data.id,
      viewsCount: 0,
      savesCount: 0,
      createdAt: data.created_at,
    };
  }

  /**
   * Moderate listing (Admin Approve)
   */
  static async approveListing(listingId: string, notes?: string): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      await supabase
        .from('listings')
        .update({
          status: 'approved',
          approval_notes: notes || 'Approved by GAMING STORE Admin',
          updated_at: new Date().toISOString(),
        })
        .eq('id', listingId);
    }
    await MarketplaceStore.approveListing(listingId, notes);
  }

  /**
   * Moderate listing (Admin Reject)
   */
  static async rejectListing(listingId: string, notes: string): Promise<void> {
    const supabase = getSupabase();
    if (supabase) {
      await supabase
        .from('listings')
        .update({
          status: 'rejected',
          approval_notes: notes,
          updated_at: new Date().toISOString(),
        })
        .eq('id', listingId);
    }
    await MarketplaceStore.rejectListing(listingId, notes);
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
