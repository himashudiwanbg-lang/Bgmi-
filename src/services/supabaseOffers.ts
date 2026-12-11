import { getSupabase } from '../lib/supabase.ts';
import {
  GameType,
  GamingListing,
  Offer,
  OfferHistoryEvent,
  UserAccountProfile,
} from '../types/marketplace.ts';
import { MarketplaceStore } from './marketplaceStore.ts';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LOCAL_OFFER_HISTORY_KEY = 'gs_phase3_offer_history_v1';
const SENSITIVE_PATTERN =
  /\b(password\s*[:=]|pass\s*[:=]|otp\s*[:=]?\s*\d{4,8}|recovery\s*code|backup\s*code|2fa\s*code|secret\s*key)\b/i;

function getLocalHistoryMap(): Record<string, OfferHistoryEvent[]> {
  try {
    const raw = localStorage.getItem(LOCAL_OFFER_HISTORY_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function appendLocalHistory(offerId: string, event: OfferHistoryEvent) {
  try {
    const map = getLocalHistoryMap();
    const list = map[offerId] || [];
    map[offerId] = [...list, event];
    localStorage.setItem(LOCAL_OFFER_HISTORY_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export class SupabaseOffersService {
  /**
   * Fetch all offers where the authenticated user is either the buyer or the seller,
   * along with immutable offer history events. Never exposes private email or phone.
   */
  static async getUserOffers(user: UserAccountProfile): Promise<Offer[]> {
    const supabase = getSupabase();

    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id || user.uid;

      if (uid && UUID_REGEX.test(uid)) {
        const { data, error } = await supabase
          .from('offers')
          .select(`
            id,
            listing_id,
            buyer_id,
            seller_id,
            offered_price,
            counter_price,
            message,
            status,
            created_at,
            updated_at,
            listing:listing_id (
              id,
              title,
              game_id,
              price
            ),
            buyer:buyer_id (
              id,
              full_name,
              store_name
            ),
            seller:seller_id (
              id,
              full_name,
              store_name
            ),
            events:offer_events (
              id,
              offer_id,
              actor_id,
              previous_status,
              new_status,
              note,
              created_at
            )
          `)
          .or(`buyer_id.eq.${uid},seller_id.eq.${uid}`)
          .order('created_at', { ascending: false });

        if (!error && data) {
          return data.map((row: any) => {
            const buyerLabel = row.buyer?.full_name || row.buyer?.store_name || 'Verified Buyer';
            const sellerLabel = row.seller?.store_name || row.seller?.full_name || 'Verified Seller';
            const history: OfferHistoryEvent[] = Array.isArray(row.events)
              ? [...row.events]
                  .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
                  .map((ev: any) => ({
                    id: ev.id,
                    offerId: ev.offer_id,
                    actorId: ev.actor_id,
                    actorName:
                      ev.actor_id === row.buyer_id
                        ? buyerLabel
                        : ev.actor_id === row.seller_id
                        ? sellerLabel
                        : 'Platform Admin',
                    previousStatus: ev.previous_status,
                    newStatus: ev.new_status,
                    note: ev.note,
                    createdAt: ev.created_at,
                  }))
              : [];

            return {
              id: row.id,
              listingId: row.listing_id,
              listingTitle: row.listing?.title || 'Gaming Account Listing',
              game: (row.listing?.game_id || 'bgmi') as GameType,
              listingPrice: Number(row.listing?.price) || Number(row.offered_price),
              offeredPrice: Number(row.offered_price),
              counterPrice: row.counter_price ? Number(row.counter_price) : undefined,
              buyerId: row.buyer_id,
              buyerEmail: '',
              buyerName: buyerLabel,
              sellerId: row.seller_id,
              sellerEmail: '',
              sellerName: sellerLabel,
              message: row.message || '',
              status: row.status,
              createdAt: row.created_at,
              updatedAt: row.updated_at,
              history,
            };
          });
        }
      }
    }

    // Local preview fallback (still sanitizes counterpart private email and attaches offer history)
    const localOffers = MarketplaceStore.getOffers(user.email);
    const historyMap = getLocalHistoryMap();

    return localOffers.map((o) => {
      const existingHistory = historyMap[o.id];
      const defaultHistory: OfferHistoryEvent[] =
        existingHistory && existingHistory.length > 0
          ? existingHistory
          : [
              {
                id: `${o.id}_init`,
                offerId: o.id,
                actorId: o.buyerId || o.buyerEmail,
                actorName: o.buyerName,
                previousStatus: null,
                newStatus: 'pending',
                note: `Submitted offer of ₹${o.offeredPrice.toLocaleString('en-IN')}`,
                createdAt: o.createdAt,
              },
              ...(o.status !== 'pending'
                ? [
                    {
                      id: `${o.id}_final`,
                      offerId: o.id,
                      actorId: o.status === 'withdrawn' ? o.buyerId || o.buyerEmail : o.sellerId || o.sellerEmail,
                      actorName: o.status === 'withdrawn' ? o.buyerName : o.sellerName,
                      previousStatus: 'pending',
                      newStatus: o.status,
                      note: `Status changed to ${o.status}`,
                      createdAt: o.updatedAt || o.createdAt,
                    },
                  ]
                : []),
            ];

      return {
        ...o,
        buyerId: o.buyerId || (o.buyerEmail.toLowerCase() === user.email.toLowerCase() ? user.uid : o.buyerEmail),
        sellerId: o.sellerId || (o.sellerEmail.toLowerCase() === user.email.toLowerCase() ? user.uid : o.sellerEmail),
        history: defaultHistory,
      };
    });
  }

  /**
   * Submit a validated buyer offer using server-side submit_offer RPC (with safe fallback)
   */
  static async submitOffer(params: {
    listing: GamingListing;
    buyer: UserAccountProfile;
    offeredPrice: number;
    message?: string;
  }): Promise<Offer> {
    const { listing, buyer, offeredPrice, message = '' } = params;
    const numericOffer = Number(offeredPrice);

    if (!Number.isFinite(numericOffer) || numericOffer < 100) {
      throw new Error('Please enter a valid offer amount of at least ₹100.');
    }
    if (numericOffer > listing.price * 2) {
      throw new Error('Offer amount exceeds allowed limit for this listing.');
    }
    if (
      listing.sellerId === buyer.uid ||
      (listing.sellerEmail && listing.sellerEmail.toLowerCase() === buyer.email.toLowerCase())
    ) {
      throw new Error('You cannot submit an offer on your own listing.');
    }
    if (listing.status !== 'approved') {
      throw new Error('Offers can only be placed on active approved listings.');
    }
    if (SENSITIVE_PATTERN.test(message)) {
      throw new Error('Security Alert: Never include passwords, OTPs, or recovery codes in an offer message.');
    }

    const cleanMessage = message.trim().slice(0, 500) || `Offered ₹${numericOffer.toLocaleString('en-IN')} for this account.`;
    const supabase = getSupabase();

    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id;

      if (uid && UUID_REGEX.test(uid) && UUID_REGEX.test(listing.id)) {
        const { data: rpcData, error: rpcError } = await (supabase as any).rpc('submit_offer', {
          p_listing_id: listing.id,
          p_offered_price: numericOffer,
          p_message: cleanMessage,
        });

        if (!rpcError && rpcData) {
          return {
            id: rpcData.id,
            listingId: rpcData.listing_id,
            listingTitle: listing.title,
            game: listing.game,
            listingPrice: listing.price,
            offeredPrice: Number(rpcData.offered_price),
            buyerId: uid,
            buyerEmail: '',
            buyerName: buyer.name,
            sellerId: listing.sellerId,
            sellerEmail: '',
            sellerName: listing.sellerName,
            message: rpcData.message || cleanMessage,
            status: rpcData.status,
            createdAt: rpcData.created_at,
            updatedAt: rpcData.updated_at,
            history: [
              {
                id: `${rpcData.id}_init`,
                offerId: rpcData.id,
                actorId: uid,
                actorName: buyer.name,
                previousStatus: null,
                newStatus: 'pending',
                note: `Offer created for ₹${numericOffer.toLocaleString('en-IN')}`,
                createdAt: rpcData.created_at,
              },
            ],
          };
        }

        // If RPC is not yet applied to DB, fall back to strict RLS INSERT
        if (rpcError && !rpcError.message.includes('cannot submit')) {
          const { data: insData, error: insError } = await supabase
            .from('offers')
            .insert({
              listing_id: listing.id,
              buyer_id: uid,
              seller_id: listing.sellerId,
              offered_price: numericOffer,
              message: cleanMessage,
              status: 'pending',
            })
            .select()
            .single();

          if (insError || !insData) {
            throw new Error(insError?.message || rpcError.message || 'Failed to submit offer.');
          }

          return {
            id: insData.id,
            listingId: insData.listing_id,
            listingTitle: listing.title,
            game: listing.game,
            listingPrice: listing.price,
            offeredPrice: Number(insData.offered_price),
            buyerId: uid,
            buyerEmail: '',
            buyerName: buyer.name,
            sellerId: listing.sellerId,
            sellerEmail: '',
            sellerName: listing.sellerName,
            message: insData.message || cleanMessage,
            status: insData.status,
            createdAt: insData.created_at,
            updatedAt: insData.updated_at,
          };
        } else if (rpcError) {
          throw new Error(rpcError.message);
        }
      }
    }

    // Local preview fallback
    const created = MarketplaceStore.createOffer({
      listingId: listing.id,
      listingTitle: listing.title,
      game: listing.game,
      listingPrice: listing.price,
      offeredPrice: numericOffer,
      buyerId: buyer.uid,
      buyerEmail: buyer.email,
      buyerName: buyer.name,
      sellerId: listing.sellerId,
      sellerEmail: listing.sellerEmail || listing.sellerId,
      sellerName: listing.sellerName,
      message: cleanMessage,
    });

    appendLocalHistory(created.id, {
      id: `${created.id}_evt_${Date.now()}`,
      offerId: created.id,
      actorId: buyer.uid,
      actorName: buyer.name,
      previousStatus: null,
      newStatus: 'pending',
      note: `Offer submitted for ₹${numericOffer.toLocaleString('en-IN')}`,
      createdAt: created.createdAt,
    });

    return created;
  }

  /**
   * Transition an offer status through the secure server-side PostgreSQL RPC function.
   * Prevents tampering with offer price, buyer, or seller.
   */
  static async transitionOfferStatus(params: {
    offer: Offer;
    newStatus: 'accepted' | 'declined' | 'withdrawn';
    actor: UserAccountProfile;
    note?: string;
  }): Promise<void> {
    const { offer, newStatus, actor, note } = params;

    const isBuyer =
      offer.buyerId === actor.uid ||
      (Boolean(offer.buyerEmail) && offer.buyerEmail.toLowerCase() === actor.email.toLowerCase());
    const isSeller =
      offer.sellerId === actor.uid ||
      (Boolean(offer.sellerEmail) && offer.sellerEmail.toLowerCase() === actor.email.toLowerCase());
    const isAdmin = actor.role === 'admin';

    if (offer.status !== 'pending' && offer.status !== 'countered') {
      throw new Error(`Offer is already ${offer.status} and cannot be modified.`);
    }
    if ((newStatus === 'accepted' || newStatus === 'declined') && !isSeller && !isAdmin) {
      throw new Error('Only the listing seller can accept or reject this offer.');
    }
    if (newStatus === 'withdrawn') {
      if (!isBuyer && !isAdmin) {
        throw new Error('Only the buyer who created this offer can withdraw it.');
      }
      if (offer.status !== 'pending') {
        throw new Error('Only pending offers can be withdrawn.');
      }
    }

    const supabase = getSupabase();
    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id;

      if (uid && UUID_REGEX.test(uid) && UUID_REGEX.test(offer.id)) {
        const { error: rpcError } = await (supabase as any).rpc('transition_offer_status', {
          p_offer_id: offer.id,
          p_new_status: newStatus,
          p_note: note?.trim() || null,
        });

        if (rpcError) {
          throw new Error(rpcError.message || 'Server rejected offer status transition.');
        }
        return;
      }
    }

    // Local preview fallback (strictly updates status only, never price or participants)
    const raw = localStorage.getItem('gg_offers_v1');
    if (raw) {
      const allOffers: Offer[] = JSON.parse(raw);
      const updated = allOffers.map((item) =>
        item.id === offer.id
          ? { ...item, status: newStatus, updatedAt: new Date().toISOString() }
          : item
      );
      localStorage.setItem('gg_offers_v1', JSON.stringify(updated));
    }

    appendLocalHistory(offer.id, {
      id: `${offer.id}_evt_${Date.now()}`,
      offerId: offer.id,
      actorId: actor.uid,
      actorName: actor.name,
      previousStatus: offer.status,
      newStatus,
      note: note?.trim() || `Offer marked as ${newStatus}`,
      createdAt: new Date().toISOString(),
    });
  }
}
