import { getSupabase } from '../lib/supabase.ts';
import {
  AppNotification,
  Conversation,
  GameType,
  GamingListing,
  Offer,
  Order,
  Review,
  UserAccountProfile,
} from '../types/marketplace.ts';
import { MarketplaceStore } from './marketplaceStore.ts';
import { SupabaseOffersService } from './supabaseOffers.ts';
import { SupabaseChatService } from './supabaseChat.ts';
import { SupabaseMarketplaceService } from './supabaseMarketplace.ts';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LOCAL_NOTIFS_KEY = 'gs_phase3_notifications_v1';

export interface BuyerStats {
  totalPurchases: number;
  totalSpent: number;
  activeOffers: number;
  acceptedOffers: number;
  wishlistCount: number;
  unreadChats: number;
  unreadNotifications: number;
  reviewsCount: number;
}

export interface SellerStats {
  totalListings: number;
  pendingListings: number;
  approvedListings: number;
  rejectedListings: number;
  pausedListings: number;
  soldListings: number;
  buyerEnquiries: number;
  offersReceived: number;
  pendingOffers: number;
  unreadChats: number;
  unreadNotifications: number;
  totalRevenue: number;
}

export interface FullDashboardData {
  buyerOrders: Order[];
  sellerOrders: Order[];
  buyerOffers: Offer[];
  sellerOffers: Offer[];
  conversations: Conversation[];
  sellerEnquiries: Conversation[];
  notifications: AppNotification[];
  myReviews: Review[];
  sellerListings: GamingListing[];
  buyerStats: BuyerStats;
  sellerStats: SellerStats;
}

function getLocalReadNotificationIds(userId: string): string[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_NOTIFS_KEY}_${userId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalReadNotificationIds(userId: string, ids: string[]) {
  try {
    localStorage.setItem(`${LOCAL_NOTIFS_KEY}_${userId}`, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export class SupabaseDashboardService {
  /**
   * Load orders for buyer and seller directly from Supabase public.orders (or fallback)
   */
  static async getUserOrders(user: UserAccountProfile): Promise<{ buyerOrders: Order[]; sellerOrders: Order[] }> {
    const supabase = getSupabase();

    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id || user.uid;

      if (uid && UUID_REGEX.test(uid)) {
        const { data, error } = await supabase
          .from('orders')
          .select(`
            id,
            order_reference,
            listing_id,
            buyer_id,
            seller_id,
            price,
            customer_name,
            in_game_ign,
            payment_method,
            payment_status,
            order_status,
            transaction_id,
            notes,
            created_at,
            updated_at,
            listing:listing_id (
              title,
              game_id
            ),
            seller:seller_id (
              store_name,
              full_name
            )
          `)
          .or(`buyer_id.eq.${uid},seller_id.eq.${uid}`)
          .order('created_at', { ascending: false });

        if (!error && data) {
          const mapped: (Order & { buyerId: string })[] = data.map((row: any) => ({
            id: row.order_reference || row.id,
            listingId: row.listing_id,
            accountTitle: row.listing?.title || 'Verified Gaming Account',
            game: (row.listing?.game_id || 'bgmi') as GameType,
            price: Number(row.price) || 0,
            customerName: row.customer_name || 'Buyer',
            customerEmail: '',
            customerPhone: '',
            customerInGameIgn: row.in_game_ign || '',
            paymentMethod: row.payment_method,
            paymentStatus: row.payment_status,
            orderStatus: row.order_status,
            transactionId: row.transaction_id,
            notes: row.notes || '',
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            buyerId: row.buyer_id,
            sellerId: row.seller_id,
            sellerEmail: '',
            sellerName: row.seller?.store_name || row.seller?.full_name || 'Verified Seller',
          }));

          return {
            buyerOrders: mapped.filter((o) => o.buyerId === uid),
            sellerOrders: mapped.filter((o) => o.sellerId === uid),
          };
        }
      }
    }

    const allOrders = MarketplaceStore.getOrders(user.email);
    const cleanEmail = user.email.toLowerCase();
    return {
      buyerOrders: allOrders.filter((o) => o.customerEmail.toLowerCase() === cleanEmail),
      sellerOrders: allOrders.filter(
        (o) =>
          o.sellerId === user.uid ||
          (Boolean(o.sellerEmail) && o.sellerEmail.toLowerCase() === cleanEmail)
      ),
    };
  }

  /**
   * Load reviews written by this buyer from Supabase public.reviews
   */
  static async getUserReviews(user: UserAccountProfile): Promise<Review[]> {
    const supabase = getSupabase();

    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id || user.uid;

      if (uid && UUID_REGEX.test(uid)) {
        const { data, error } = await supabase
          .from('reviews')
          .select(`
            id,
            order_id,
            listing_id,
            buyer_id,
            seller_id,
            rating,
            comment,
            verified_purchase,
            created_at,
            listing:listing_id (
              title,
              game_id
            ),
            seller:seller_id (
              store_name,
              full_name
            )
          `)
          .eq('buyer_id', uid)
          .order('created_at', { ascending: false });

        if (!error && data) {
          return data.map((row: any) => ({
            id: row.id,
            orderId: row.order_id || undefined,
            listingId: row.listing_id || undefined,
            buyerId: row.buyer_id,
            sellerId: row.seller_id,
            author: user.name,
            rating: Number(row.rating) || 5,
            comment: row.comment,
            verifiedPurchase: Boolean(row.verified_purchase),
            game: (row.listing?.game_id || 'bgmi') as GameType,
            accountBought: row.listing?.title || 'Gaming Account Purchase',
            sellerEmail: '',
            sellerName: row.seller?.store_name || row.seller?.full_name || 'Verified Seller',
            date: new Date(row.created_at).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            }),
          }));
        }
      }
    }

    return MarketplaceStore.getReviews().filter(
      (r) => r.author.toLowerCase() === user.name.toLowerCase()
    );
  }

  /**
   * Submit a verified buyer review into Supabase public.reviews
   */
  static async submitBuyerReview(params: {
    user: UserAccountProfile;
    order?: Order;
    rating: number;
    comment: string;
    game: GameType;
    accountBought: string;
    sellerName: string;
  }): Promise<void> {
    const cleanComment = params.comment.trim();
    if (cleanComment.length < 5) {
      throw new Error('Please write at least 5 characters for your review.');
    }

    const supabase = getSupabase();
    if (supabase && params.order) {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id;
      if (uid && UUID_REGEX.test(uid) && UUID_REGEX.test(params.order.sellerId)) {
        const { error } = await supabase.from('reviews').insert({
          listing_id: UUID_REGEX.test(params.order.listingId) ? params.order.listingId : null,
          buyer_id: uid,
          seller_id: params.order.sellerId,
          rating: Math.min(5, Math.max(1, Math.round(params.rating))),
          comment: cleanComment.slice(0, 600),
          verified_purchase: true,
        });
        if (error) {
          throw new Error(error.message || 'Only buyers with completed orders can submit a verified review.');
        }
        return;
      }
    }

    MarketplaceStore.addReview({
      author: params.user.name,
      rating: Math.min(5, Math.max(1, Math.round(params.rating))),
      comment: cleanComment.slice(0, 600),
      verifiedPurchase: Boolean(params.order),
      game: params.game,
      accountBought: params.accountBought,
      sellerEmail: params.order?.sellerEmail || '',
      sellerName: params.sellerName,
    });
  }

  /**
   * Fetch notifications directly from Supabase public.notifications
   */
  static async getNotifications(
    user: UserAccountProfile,
    context?: { offers: Offer[]; conversations: Conversation[]; sellerListings: GamingListing[] }
  ): Promise<AppNotification[]> {
    const supabase = getSupabase();

    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id || user.uid;

      if (uid && UUID_REGEX.test(uid)) {
        const { data, error } = await supabase
          .from('notifications')
          .select('id, user_id, title, message, type, link, is_read, created_at')
          .eq('user_id', uid)
          .order('created_at', { ascending: false })
          .limit(50);

        if (!error && data) {
          return data.map((row: any) => ({
            id: row.id,
            userId: row.user_id,
            title: row.title,
            message: row.message,
            type: (row.type || 'system') as AppNotification['type'],
            link: row.link || undefined,
            isRead: Boolean(row.is_read),
            createdAt: row.created_at,
          }));
        }
      }
    }

    // Derived preview notifications from real local state if offline
    const readIds = new Set(getLocalReadNotificationIds(user.uid));
    const derived: AppNotification[] = [];

    if (context) {
      context.offers.slice(0, 8).forEach((o) => {
        const id = `notif_offer_${o.id}_${o.status}`;
        derived.push({
          id,
          userId: user.uid,
          title:
            o.status === 'pending'
              ? `Offer Pending: ₹${o.offeredPrice.toLocaleString('en-IN')}`
              : `Offer ${o.status.toUpperCase()}`,
          message: `${o.listingTitle} · ₹${o.offeredPrice.toLocaleString('en-IN')}`,
          type: 'offer',
          link: 'offers',
          isRead: readIds.has(id),
          createdAt: o.updatedAt || o.createdAt,
        });
      });

      context.conversations.slice(0, 6).forEach((c) => {
        const isBuyer =
          c.buyerId === user.uid || c.buyerEmail.toLowerCase() === user.email.toLowerCase();
        const unread = isBuyer ? c.buyerUnread : c.sellerUnread;
        if (unread > 0) {
          const id = `notif_chat_${c.id}_${c.lastMessageTimestamp}`;
          derived.push({
            id,
            userId: user.uid,
            title: `Unread Chat (${unread})`,
            message: `${c.listingTitle}: ${c.lastMessage}`,
            type: 'chat',
            link: 'chats',
            isRead: readIds.has(id),
            createdAt: c.lastMessageTimestamp,
          });
        }
      });

      context.sellerListings
        .filter((l) => l.status === 'approved' || l.status === 'rejected' || l.status === 'pending_approval')
        .slice(0, 6)
        .forEach((l) => {
          const id = `notif_listing_${l.id}_${l.status}`;
          derived.push({
            id,
            userId: user.uid,
            title:
              l.status === 'approved'
                ? 'Listing Approved & Live'
                : l.status === 'rejected'
                ? 'Listing Rejected by Moderator'
                : 'Listing Awaiting Admin Review',
            message: `${l.title} (₹${l.price.toLocaleString('en-IN')})`,
            type: 'listing',
            link: 'listings',
            isRead: readIds.has(id),
            createdAt: l.createdAt,
          });
        });
    }

    return derived.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  static async markNotificationRead(notificationId: string, userId: string): Promise<void> {
    const supabase = getSupabase();
    if (supabase && UUID_REGEX.test(notificationId)) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);
      return;
    }
    const existing = new Set(getLocalReadNotificationIds(userId));
    existing.add(notificationId);
    saveLocalReadNotificationIds(userId, Array.from(existing));
  }

  static async markAllNotificationsRead(userId: string, notifications: AppNotification[]): Promise<void> {
    const supabase = getSupabase();
    if (supabase && UUID_REGEX.test(userId)) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('is_read', false);
      return;
    }
    const existing = new Set(getLocalReadNotificationIds(userId));
    notifications.forEach((n) => existing.add(n.id));
    saveLocalReadNotificationIds(userId, Array.from(existing));
  }

  /**
   * Real-time subscription to incoming user notifications
   */
  static subscribeToNotifications(
    userId: string,
    onNewNotification: (notif: AppNotification) => void
  ): () => void {
    const supabase = getSupabase();
    if (!supabase || !UUID_REGEX.test(userId)) {
      return () => {};
    }

    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const channel = supabase
      .channel(`realtime_notifications_${userId}_${suffix}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as any;
          if (!row?.id) return;
          onNewNotification({
            id: row.id,
            userId: row.user_id,
            title: row.title,
            message: row.message,
            type: (row.type || 'system') as AppNotification['type'],
            link: row.link || undefined,
            isRead: Boolean(row.is_read),
            createdAt: row.created_at,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }

  /**
   * Aggregate all Buyer & Seller Dashboard data & statistics from actual DB queries
   */
  static async loadFullDashboard(
    user: UserAccountProfile,
    allListingsProp?: GamingListing[]
  ): Promise<FullDashboardData> {
    const [allListings, ordersRes, allOffers, conversations, myReviews] = await Promise.all([
      allListingsProp ? Promise.resolve(allListingsProp) : SupabaseMarketplaceService.getListings(),
      this.getUserOrders(user),
      SupabaseOffersService.getUserOffers(user),
      SupabaseChatService.getConversations(user),
      this.getUserReviews(user),
    ]);

    const cleanEmail = user.email.toLowerCase();

    const sellerListings = allListings.filter(
      (l) =>
        l.sellerId === user.uid ||
        (Boolean(l.sellerEmail) && l.sellerEmail.toLowerCase() === cleanEmail)
    );

    const buyerOffers = allOffers.filter(
      (o) =>
        o.buyerId === user.uid ||
        (Boolean(o.buyerEmail) && o.buyerEmail.toLowerCase() === cleanEmail)
    );

    const sellerOffers = allOffers.filter(
      (o) =>
        o.sellerId === user.uid ||
        (Boolean(o.sellerEmail) && o.sellerEmail.toLowerCase() === cleanEmail)
    );

    const sellerEnquiries = conversations.filter(
      (c) =>
        c.sellerId === user.uid ||
        (Boolean(c.sellerEmail) && c.sellerEmail.toLowerCase() === cleanEmail)
    );

    const buyerChats = conversations.filter(
      (c) =>
        c.buyerId === user.uid ||
        (Boolean(c.buyerEmail) && c.buyerEmail.toLowerCase() === cleanEmail)
    );

    const notifications = await this.getNotifications(user, {
      offers: allOffers,
      conversations,
      sellerListings,
    });

    const unreadNotifications = notifications.filter((n) => !n.isRead).length;
    const buyerUnreadChats = buyerChats.reduce((sum, c) => sum + (c.buyerUnread || 0), 0);
    const sellerUnreadChats = sellerEnquiries.reduce((sum, c) => sum + (c.sellerUnread || 0), 0);

    const buyerStats: BuyerStats = {
      totalPurchases: ordersRes.buyerOrders.length,
      totalSpent: ordersRes.buyerOrders.reduce((sum, o) => sum + Number(o.price || 0), 0),
      activeOffers: buyerOffers.filter((o) => o.status === 'pending' || o.status === 'countered').length,
      acceptedOffers: buyerOffers.filter((o) => o.status === 'accepted').length,
      wishlistCount: user.wishlist?.length || 0,
      unreadChats: buyerUnreadChats,
      unreadNotifications,
      reviewsCount: myReviews.length,
    };

    const sellerStats: SellerStats = {
      totalListings: sellerListings.length,
      pendingListings: sellerListings.filter((l) => l.status === 'pending_approval').length,
      approvedListings: sellerListings.filter((l) => l.status === 'approved').length,
      rejectedListings: sellerListings.filter((l) => l.status === 'rejected').length,
      pausedListings: sellerListings.filter((l) => l.status === 'draft' || l.status === 'suspended').length,
      soldListings: sellerListings.filter((l) => l.status === 'sold').length,
      buyerEnquiries: sellerEnquiries.length,
      offersReceived: sellerOffers.length,
      pendingOffers: sellerOffers.filter((o) => o.status === 'pending').length,
      unreadChats: sellerUnreadChats,
      unreadNotifications,
      totalRevenue: ordersRes.sellerOrders
        .filter((o) => o.paymentStatus === 'paid' || o.orderStatus === 'completed')
        .reduce((sum, o) => sum + Number(o.price || 0), 0),
    };

    return {
      buyerOrders: ordersRes.buyerOrders,
      sellerOrders: ordersRes.sellerOrders,
      buyerOffers,
      sellerOffers,
      conversations,
      sellerEnquiries,
      notifications,
      myReviews,
      sellerListings,
      buyerStats,
      sellerStats,
    };
  }
}
