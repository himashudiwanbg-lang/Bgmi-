import { getSupabase } from '../lib/supabase.ts';
import {
  ChatMessage,
  Conversation,
  GameType,
  GamingListing,
  UserAccountProfile,
} from '../types/marketplace.ts';
import { MarketplaceStore } from './marketplaceStore.ts';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SENSITIVE_PATTERN =
  /\b(password\s*[:=]|pass\s*[:=]|otp\s*[:=]?\s*\d{4,8}|recovery\s*code|backup\s*code|2fa\s*code|secret\s*key)\b/i;

const LOCAL_BLOCKS_KEY = 'gs_phase3_user_blocks_v1';
const LOCAL_USER_REPORTS_KEY = 'gs_phase3_user_reports_v1';

interface LocalBlock {
  blockerId: string;
  blockedId: string;
  createdAt: string;
}

function getLocalBlocks(): LocalBlock[] {
  try {
    const raw = localStorage.getItem(LOCAL_BLOCKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalBlocks(blocks: LocalBlock[]) {
  try {
    localStorage.setItem(LOCAL_BLOCKS_KEY, JSON.stringify(blocks));
  } catch {
    // ignore
  }
}

export class SupabaseChatService {
  /**
   * Validate message text and optional attachment URL before sending
   */
  static validateMessagePayload(text: string, attachmentUrl?: string): string {
    const trimmed = text.trim();
    if (!trimmed) {
      throw new Error('Message cannot be empty.');
    }
    if (trimmed.length > 2000) {
      throw new Error('Message is too long (maximum 2,000 characters).');
    }
    if (SENSITIVE_PATTERN.test(trimmed)) {
      throw new Error(
        'Security Warning: Never share passwords, OTPs, 2FA codes, or recovery codes in chat.'
      );
    }
    if (attachmentUrl) {
      const safeScheme =
        attachmentUrl.startsWith('https://') ||
        attachmentUrl.startsWith('/') ||
        attachmentUrl.startsWith('blob:');
      if (!safeScheme || /^javascript:/i.test(attachmentUrl) || /^data:/i.test(attachmentUrl)) {
        throw new Error('Invalid or unsafe attachment URL.');
      }
    }
    return trimmed;
  }

  /**
   * Fetch conversations strictly for the authenticated participant (buyer or seller).
   * Never exposes private email addresses or phone numbers.
   */
  static async getConversations(user: UserAccountProfile): Promise<Conversation[]> {
    const supabase = getSupabase();

    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id || user.uid;

      if (uid && UUID_REGEX.test(uid)) {
        const { data, error } = await supabase
          .from('conversations')
          .select(`
            id,
            listing_id,
            buyer_id,
            seller_id,
            last_message,
            last_message_at,
            buyer_unread,
            seller_unread,
            status,
            blocked_by,
            created_at,
            listing:listing_id (
              id,
              title,
              price,
              game_id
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
            )
          `)
          .or(`buyer_id.eq.${uid},seller_id.eq.${uid}`)
          .order('last_message_at', { ascending: false });

        if (!error && data) {
          return data.map((row: any) => ({
            id: row.id,
            listingId: row.listing_id || '',
            listingTitle: row.listing?.title || 'Gaming Account Discussion',
            listingPrice: Number(row.listing?.price) || 0,
            game: (row.listing?.game_id || 'bgmi') as GameType,
            buyerId: row.buyer_id,
            buyerEmail: '',
            buyerName: row.buyer?.full_name || row.buyer?.store_name || 'Buyer',
            sellerId: row.seller_id,
            sellerEmail: '',
            sellerName: row.seller?.store_name || row.seller?.full_name || 'Verified Seller',
            lastMessage: row.last_message || 'Conversation started',
            lastMessageTimestamp: row.last_message_at || row.created_at,
            buyerUnread: row.buyer_unread || 0,
            sellerUnread: row.seller_unread || 0,
            status: row.status || 'active',
            blockedBy: row.blocked_by || null,
            createdAt: row.created_at,
          }));
        }
      }
    }

    // Local preview fallback (strictly scoped to caller)
    const convs = MarketplaceStore.getConversations(user.email);
    return convs.map((c) => ({
      ...c,
      buyerId: c.buyerId || (c.buyerEmail.toLowerCase() === user.email.toLowerCase() ? user.uid : c.buyerEmail),
      sellerId: c.sellerId || (c.sellerEmail.toLowerCase() === user.email.toLowerCase() ? user.uid : c.sellerEmail),
    }));
  }

  /**
   * Open an existing private conversation or create a new one between buyer and seller
   */
  static async getOrCreateConversation(
    listing: GamingListing,
    currentUser: UserAccountProfile
  ): Promise<Conversation> {
    if (
      listing.sellerId === currentUser.uid ||
      (listing.sellerEmail && listing.sellerEmail.toLowerCase() === currentUser.email.toLowerCase())
    ) {
      throw new Error('You cannot start a buyer chat with your own listing.');
    }

    const supabase = getSupabase();
    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id;

      if (uid && UUID_REGEX.test(uid) && UUID_REGEX.test(listing.sellerId)) {
        // Check if conversation already exists for this listing + buyer + seller
        const { data: existing } = await supabase
          .from('conversations')
          .select('id')
          .eq('listing_id', listing.id)
          .eq('buyer_id', uid)
          .eq('seller_id', listing.sellerId)
          .maybeSingle();

        if (existing?.id) {
          const all = await this.getConversations(currentUser);
          const found = all.find((c) => c.id === existing.id);
          if (found) return found;
        }

        // Check block status before creating a new conversation
        const { data: blockCheck } = await supabase
          .from('user_blocks')
          .select('id')
          .or(
            `and(blocker_id.eq.${uid},blocked_id.eq.${listing.sellerId}),and(blocker_id.eq.${listing.sellerId},blocked_id.eq.${uid})`
          )
          .limit(1);

        if (blockCheck && blockCheck.length > 0) {
          throw new Error('Cannot start chat because messaging between these accounts is blocked.');
        }

        const { data: created, error } = await supabase
          .from('conversations')
          .insert({
            listing_id: UUID_REGEX.test(listing.id) ? listing.id : null,
            buyer_id: uid,
            seller_id: listing.sellerId,
            last_message: `Enquiry started for ${listing.title}`,
            buyer_unread: 0,
            seller_unread: 1,
            status: 'active',
          })
          .select()
          .single();

        if (error || !created) {
          throw new Error(error?.message || 'Unable to start private conversation.');
        }

        return {
          id: created.id,
          listingId: listing.id,
          listingTitle: listing.title,
          listingPrice: listing.price,
          game: listing.game,
          buyerId: uid,
          buyerEmail: '',
          buyerName: currentUser.name,
          sellerId: listing.sellerId,
          sellerEmail: '',
          sellerName: listing.sellerName,
          lastMessage: created.last_message || '',
          lastMessageTimestamp: created.last_message_at,
          buyerUnread: 0,
          sellerUnread: 1,
          status: 'active',
          blockedBy: null,
          createdAt: created.created_at,
        };
      }
    }

    // Local preview fallback
    const localConv = MarketplaceStore.getOrCreateConversation(
      listing,
      currentUser.email,
      currentUser.name
    );
    return {
      ...localConv,
      buyerId: currentUser.uid,
      sellerId: listing.sellerId,
    };
  }

  /**
   * Fetch message history for a conversation (RLS ensures only participants can read)
   */
  static async getMessages(
    conversationId: string,
    conversation?: Conversation
  ): Promise<ChatMessage[]> {
    const supabase = getSupabase();

    if (supabase && UUID_REGEX.test(conversationId)) {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.user?.id) {
        const { data, error } = await supabase
          .from('messages')
          .select(`
            id,
            conversation_id,
            sender_id,
            message_text,
            is_offer,
            offer_amount,
            offer_status,
            attachment_url,
            created_at,
            sender:sender_id (
              id,
              full_name,
              store_name
            )
          `)
          .eq('conversation_id', conversationId)
          .order('created_at', { ascending: true });

        if (!error && data) {
          return data.map((row: any) => ({
            id: row.id,
            conversationId: row.conversation_id,
            senderId: row.sender_id,
            senderEmail: '',
            senderName:
              row.sender?.store_name ||
              row.sender?.full_name ||
              (conversation && row.sender_id === conversation.buyerId
                ? conversation.buyerName
                : conversation?.sellerName || 'Member'),
            text: row.message_text,
            timestamp: row.created_at,
            isOffer: Boolean(row.is_offer),
            offerAmount: row.offer_amount ? Number(row.offer_amount) : undefined,
            offerStatus: row.offer_status || undefined,
            attachmentUrl: row.attachment_url || undefined,
          }));
        }
      }
    }

    return MarketplaceStore.getMessages(conversationId);
  }

  /**
   * Send a validated message via server-side send_chat_message RPC (atomic unread & notification)
   */
  static async sendMessage(params: {
    conversation: Conversation;
    sender: UserAccountProfile;
    text: string;
    isOffer?: boolean;
    offerAmount?: number;
    attachmentUrl?: string;
  }): Promise<ChatMessage> {
    const { conversation, sender, text, isOffer = false, offerAmount, attachmentUrl } = params;

    if (conversation.status === 'blocked') {
      throw new Error('This conversation is blocked. New messages cannot be sent.');
    }

    const cleanText = this.validateMessagePayload(text, attachmentUrl);
    const supabase = getSupabase();

    if (supabase && UUID_REGEX.test(conversation.id)) {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id;

      if (uid && UUID_REGEX.test(uid)) {
        const { data: rpcMsg, error: rpcError } = await (supabase as any).rpc('send_chat_message', {
          p_conversation_id: conversation.id,
          p_message_text: cleanText,
          p_is_offer: isOffer,
          p_offer_amount: offerAmount ?? null,
          p_attachment_url: attachmentUrl ?? null,
        });

        if (!rpcError && rpcMsg) {
          return {
            id: rpcMsg.id,
            conversationId: rpcMsg.conversation_id,
            senderId: rpcMsg.sender_id,
            senderEmail: '',
            senderName: sender.name,
            text: rpcMsg.message_text,
            timestamp: rpcMsg.created_at,
            isOffer: Boolean(rpcMsg.is_offer),
            offerAmount: rpcMsg.offer_amount ? Number(rpcMsg.offer_amount) : undefined,
            offerStatus: rpcMsg.offer_status || undefined,
            attachmentUrl: rpcMsg.attachment_url || undefined,
          };
        }

        // If RPC fails for security reason (blocked / unauthorized), propagate immediately
        if (
          rpcError &&
          (rpcError.message.includes('Unauthorized') ||
            rpcError.message.includes('blocked') ||
            rpcError.message.includes('cannot receive'))
        ) {
          throw new Error(rpcError.message);
        }

        // Fallback direct INSERT if migration RPC not yet applied
        const { data: insMsg, error: insError } = await supabase
          .from('messages')
          .insert({
            conversation_id: conversation.id,
            sender_id: uid,
            message_text: cleanText,
            is_offer: isOffer,
            offer_amount: offerAmount ?? null,
            offer_status: isOffer ? 'pending' : null,
            attachment_url: attachmentUrl ?? null,
          })
          .select()
          .single();

        if (insError || !insMsg) {
          throw new Error(insError?.message || rpcError?.message || 'Failed to send message.');
        }

        return {
          id: insMsg.id,
          conversationId: insMsg.conversation_id,
          senderId: insMsg.sender_id,
          senderEmail: '',
          senderName: sender.name,
          text: insMsg.message_text,
          timestamp: insMsg.created_at,
          isOffer: Boolean(insMsg.is_offer),
          offerAmount: insMsg.offer_amount ? Number(insMsg.offer_amount) : undefined,
          offerStatus: (insMsg.offer_status as any) || undefined,
          attachmentUrl: insMsg.attachment_url || undefined,
        };
      }
    }

    // Local preview fallback
    const localMsg = MarketplaceStore.sendMessage(
      conversation.id,
      sender.email,
      sender.name,
      cleanText,
      isOffer,
      offerAmount
    );
    return {
      ...localMsg,
      senderId: sender.uid,
      attachmentUrl,
    };
  }

  /**
   * Mark conversation messages as read for the active participant
   */
  static async markConversationRead(
    conversation: Conversation,
    currentUser: UserAccountProfile
  ): Promise<void> {
    const supabase = getSupabase();

    if (supabase && UUID_REGEX.test(conversation.id)) {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.user?.id) {
        const { error } = await (supabase as any).rpc('mark_conversation_read', {
          p_conversation_id: conversation.id,
        });
        if (!error) return;
      }
    }

    // Local preview fallback
    try {
      const raw = localStorage.getItem('gg_conversations_v1');
      if (!raw) return;
      const convs: Conversation[] = JSON.parse(raw);
      const isBuyer =
        conversation.buyerId === currentUser.uid ||
        conversation.buyerEmail.toLowerCase() === currentUser.email.toLowerCase();

      const updated = convs.map((c) =>
        c.id === conversation.id
          ? {
              ...c,
              buyerUnread: isBuyer ? 0 : c.buyerUnread,
              sellerUnread: !isBuyer ? 0 : c.sellerUnread,
            }
          : c
      );
      localStorage.setItem('gg_conversations_v1', JSON.stringify(updated));
    } catch {
      // ignore
    }
  }

  /**
   * Block counterpart user in a conversation
   */
  static async blockUserInConversation(
    conversation: Conversation,
    currentUser: UserAccountProfile
  ): Promise<void> {
    const supabase = getSupabase();

    if (supabase && UUID_REGEX.test(conversation.id)) {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.user?.id) {
        const { error } = await (supabase as any).rpc('block_conversation_user', {
          p_conversation_id: conversation.id,
        });
        if (error) {
          throw new Error(error.message || 'Unable to block user.');
        }
        return;
      }
    }

    // Local preview fallback
    const otherId =
      conversation.buyerId === currentUser.uid
        ? conversation.sellerId || conversation.sellerEmail
        : conversation.buyerId || conversation.buyerEmail;
    const blocks = getLocalBlocks();
    if (!blocks.some((b) => b.blockerId === currentUser.uid && b.blockedId === otherId)) {
      saveLocalBlocks([
        ...blocks,
        { blockerId: currentUser.uid, blockedId: otherId, createdAt: new Date().toISOString() },
      ]);
    }
    const raw = localStorage.getItem('gg_conversations_v1');
    if (raw) {
      const convs: Conversation[] = JSON.parse(raw);
      const updated = convs.map((c) =>
        c.id === conversation.id ? { ...c, status: 'blocked' as const, blockedBy: currentUser.uid } : c
      );
      localStorage.setItem('gg_conversations_v1', JSON.stringify(updated));
    }
  }

  /**
   * Report counterpart user in a conversation
   */
  static async reportUserInConversation(
    conversation: Conversation,
    currentUser: UserAccountProfile,
    reason: string,
    details: string
  ): Promise<void> {
    const cleanReason = reason.trim();
    if (cleanReason.length < 3) {
      throw new Error('Please select or enter a valid reason for reporting this user.');
    }

    const supabase = getSupabase();
    if (supabase && UUID_REGEX.test(conversation.id)) {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.user?.id) {
        const { error } = await (supabase as any).rpc('report_conversation_user', {
          p_conversation_id: conversation.id,
          p_reason: cleanReason,
          p_details: details.trim().slice(0, 1000),
        });
        if (error) {
          throw new Error(error.message || 'Failed to submit user report.');
        }
        return;
      }
    }

    // Local preview fallback
    try {
      const existing = JSON.parse(localStorage.getItem(LOCAL_USER_REPORTS_KEY) || '[]');
      existing.unshift({
        id: `USR-REP-${Date.now()}`,
        conversationId: conversation.id,
        reporterId: currentUser.uid,
        reason: cleanReason,
        details: details.trim().slice(0, 1000),
        createdAt: new Date().toISOString(),
      });
      localStorage.setItem(LOCAL_USER_REPORTS_KEY, JSON.stringify(existing));

      const raw = localStorage.getItem('gg_conversations_v1');
      if (raw) {
        const convs: Conversation[] = JSON.parse(raw);
        const updated = convs.map((c) =>
          c.id === conversation.id && c.status === 'active'
            ? { ...c, status: 'reported' as const }
            : c
        );
        localStorage.setItem('gg_conversations_v1', JSON.stringify(updated));
      }
    } catch {
      // ignore
    }
  }

  /**
   * Real-time subscription to incoming messages in an active conversation using Supabase Realtime
   */
  static subscribeToConversationMessages(
    conversation: Conversation,
    onNewMessage: (msg: ChatMessage) => void
  ): () => void {
    const supabase = getSupabase();
    if (!supabase || !UUID_REGEX.test(conversation.id)) {
      return () => {};
    }

    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const channel = supabase
      .channel(`realtime_messages_${conversation.id}_${suffix}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversation.id}`,
        },
        (payload) => {
          const row = payload.new as any;
          if (!row?.id) return;

          const senderName =
            row.sender_id === conversation.buyerId
              ? conversation.buyerName
              : row.sender_id === conversation.sellerId
              ? conversation.sellerName
              : 'Member';

          onNewMessage({
            id: row.id,
            conversationId: row.conversation_id,
            senderId: row.sender_id,
            senderEmail: '',
            senderName,
            text: row.message_text,
            timestamp: row.created_at,
            isOffer: Boolean(row.is_offer),
            offerAmount: row.offer_amount ? Number(row.offer_amount) : undefined,
            offerStatus: row.offer_status || undefined,
            attachmentUrl: row.attachment_url || undefined,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }

  /**
   * Real-time subscription to conversation updates (unread counts, status changes, new threads)
   */
  static subscribeToUserConversations(
    userId: string,
    onConversationChange: () => void
  ): () => void {
    const supabase = getSupabase();
    if (!supabase || !UUID_REGEX.test(userId)) {
      return () => {};
    }

    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const channel = supabase
      .channel(`realtime_conversations_${userId}_${suffix}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `buyer_id=eq.${userId}`,
        },
        () => onConversationChange()
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `seller_id=eq.${userId}`,
        },
        () => onConversationChange()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
}
