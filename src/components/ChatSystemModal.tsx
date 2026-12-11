import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Conversation, ChatMessage, GamingListing, UserAccountProfile } from '../types/marketplace.ts';
import { SupabaseChatService } from '../services/supabaseChat.ts';
import { SupabaseOffersService } from '../services/supabaseOffers.ts';
import { SupabaseStorageService } from '../services/supabaseStorage.ts';
import {
  X,
  Send,
  MessageSquare,
  Tag,
  AlertTriangle,
  Lock,
  ExternalLink,
  Search,
  Flag,
  Ban,
  Paperclip,
  Loader2,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';

interface ChatSystemModalProps {
  currentUser: UserAccountProfile;
  allListings?: GamingListing[];
  initialConversationId?: string;
  onClose: () => void;
  onViewListing: (listingId: string) => void;
  onRefreshData?: () => void;
  onNotification?: (msg: string) => void;
}

export const ChatSystemModal: React.FC<ChatSystemModalProps> = ({
  currentUser,
  allListings = [],
  initialConversationId,
  onClose,
  onViewListing,
  onRefreshData,
  onNotification,
}) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(initialConversationId || null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const [inputText, setInputText] = useState('');
  const [searchConv, setSearchConv] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  // Safe image attachment
  const [pendingAttachmentUrl, setPendingAttachmentUrl] = useState<string | null>(null);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Make Offer Drawer in chat
  const [showOfferDrawer, setShowOfferDrawer] = useState(false);
  const [customOfferAmount, setCustomOfferAmount] = useState<number | ''>('');

  // Block & Report inline controls
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Suspicious / Off-platform payment request');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isCallerSeller = useCallback(
    (conv: Conversation) =>
      conv.sellerId === currentUser.uid ||
      (Boolean(conv.sellerEmail) && conv.sellerEmail.toLowerCase() === currentUser.email.toLowerCase()),
    [currentUser.uid, currentUser.email]
  );

  // Load conversations from Supabase
  const loadConversations = useCallback(async () => {
    try {
      const list = await SupabaseChatService.getConversations(currentUser);
      setConversations(list);
      setActiveConvId((prev) => {
        if (prev && list.some((c) => c.id === prev)) return prev;
        if (initialConversationId && list.some((c) => c.id === initialConversationId)) {
          return initialConversationId;
        }
        return list.length > 0 ? list[0].id : null;
      });
    } catch (err: any) {
      setChatError(err?.message || 'Unable to load conversations.');
    } finally {
      setLoadingConversations(false);
    }
  }, [currentUser, initialConversationId]);

  useEffect(() => {
    loadConversations();
    const unsubConvs = SupabaseChatService.subscribeToUserConversations(currentUser.uid, () => {
      loadConversations();
    });
    return () => unsubConvs();
  }, [loadConversations, currentUser.uid]);

  const activeConversation = conversations.find((c) => c.id === activeConvId) || null;

  // Load message history & attach Supabase Realtime channel for active conversation
  useEffect(() => {
    if (!activeConversation) {
      setMessages([]);
      return;
    }

    let isMounted = true;
    setLoadingMessages(true);
    setChatError(null);
    setShowBlockConfirm(false);

    (async () => {
      try {
        const msgs = await SupabaseChatService.getMessages(activeConversation.id, activeConversation);
        if (!isMounted) return;
        setMessages(msgs);
        await SupabaseChatService.markConversationRead(activeConversation, currentUser);
        setConversations((prev) =>
          prev.map((c) => {
            if (c.id !== activeConversation.id) return c;
            const sellerSide = isCallerSeller(c);
            return {
              ...c,
              buyerUnread: sellerSide ? c.buyerUnread : 0,
              sellerUnread: sellerSide ? 0 : c.sellerUnread,
            };
          })
        );
        onRefreshData?.();
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      } catch (err: any) {
        if (isMounted) setChatError(err?.message || 'Unable to load message history.');
      } finally {
        if (isMounted) setLoadingMessages(false);
      }
    })();

    // Real-time subscription with idempotent deduplication
    const unsubscribe = SupabaseChatService.subscribeToConversationMessages(
      activeConversation,
      (incoming) => {
        if (!isMounted) return;
        setMessages((prev) => {
          if (prev.some((m) => m.id === incoming.id)) return prev;
          return [...prev, incoming];
        });
        SupabaseChatService.markConversationRead(activeConversation, currentUser);
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 40);
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [activeConversation?.id, currentUser.uid]);

  // Upload validated image attachment to user's private storage folder
  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setChatError(null);
    setIsUploadingAttachment(true);
    try {
      const res = await SupabaseStorageService.uploadListingImage(file, currentUser.uid);
      setPendingAttachmentUrl(res.url);
    } catch (err: any) {
      setChatError(err?.message || 'Attachment rejected. Only valid JPG, PNG, or WEBP images (max 5MB) allowed.');
    } finally {
      setIsUploadingAttachment(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Send message
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeConversation || isSending) return;
    const textToSend = inputText.trim() || (pendingAttachmentUrl ? 'Shared a proof screenshot.' : '');
    if (!textToSend) return;

    setChatError(null);
    setIsSending(true);
    try {
      const sent = await SupabaseChatService.sendMessage({
        conversation: activeConversation,
        sender: currentUser,
        text: textToSend,
        attachmentUrl: pendingAttachmentUrl || undefined,
      });

      setInputText('');
      setPendingAttachmentUrl(null);
      setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
      await loadConversations();
      onRefreshData?.();
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } catch (err: any) {
      setChatError(err?.message || 'Unable to send message.');
    } finally {
      setIsSending(false);
    }
  };

  // Send Formal Offer (Buyer participant only)
  const handleSendOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customOfferAmount || !activeConversation) return;
    setChatError(null);

    try {
      const targetListing: GamingListing = allListings.find(
        (l) => l.id === activeConversation.listingId
      ) || {
        id: activeConversation.listingId,
        game: activeConversation.game,
        gameTitle: activeConversation.game.toUpperCase(),
        title: activeConversation.listingTitle,
        price: activeConversation.listingPrice,
        description: '',
        screenshots: [],
        status: 'approved',
        isFeatured: false,
        isVerified: true,
        tags: [],
        linkedVia: '',
        viewsCount: 0,
        savesCount: 0,
        createdAt: activeConversation.createdAt,
        sellerId: activeConversation.sellerId || activeConversation.sellerEmail,
        sellerEmail: activeConversation.sellerEmail,
        sellerName: activeConversation.sellerName,
        sellerVerified: true,
        sellerRating: 5,
        sellerCompletedDeals: 0,
      };

      await SupabaseOffersService.submitOffer({
        listing: targetListing,
        buyer: currentUser,
        offeredPrice: Number(customOfferAmount),
        message: `Formal offer of ₹${Number(customOfferAmount).toLocaleString('en-IN')} sent via Live Chat`,
      });

      const offerText = `Formal Offer Submitted: ₹${Number(customOfferAmount).toLocaleString('en-IN')}`;
      const sent = await SupabaseChatService.sendMessage({
        conversation: activeConversation,
        sender: currentUser,
        text: offerText,
        isOffer: true,
        offerAmount: Number(customOfferAmount),
      });

      setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
      setShowOfferDrawer(false);
      setCustomOfferAmount('');
      await loadConversations();
      onRefreshData?.();
      onNotification?.(`Offer of ₹${Number(customOfferAmount).toLocaleString('en-IN')} sent to seller!`);
    } catch (err: any) {
      setChatError(err?.message || 'Unable to send offer.');
    }
  };

  // Block counterpart user
  const handleBlockUser = async () => {
    if (!activeConversation) return;
    setChatError(null);
    try {
      await SupabaseChatService.blockUserInConversation(activeConversation, currentUser);
      setShowBlockConfirm(false);
      await loadConversations();
      onRefreshData?.();
      onNotification?.('User blocked. Messaging in this conversation is now disabled.');
    } catch (err: any) {
      setChatError(err?.message || 'Unable to block user.');
    }
  };

  // Report counterpart user
  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation) return;
    setChatError(null);
    try {
      await SupabaseChatService.reportUserInConversation(
        activeConversation,
        currentUser,
        reportReason,
        reportDetails
      );
      setReportSubmitted(true);
      await loadConversations();
      onNotification?.('User report submitted to our safety moderation team.');
      setTimeout(() => {
        setReportSubmitted(false);
        setShowReportModal(false);
        setReportDetails('');
      }, 1500);
    } catch (err: any) {
      setChatError(err?.message || 'Unable to file user report.');
    }
  };

  const filteredConversations = conversations.filter(
    (c) =>
      c.listingTitle.toLowerCase().includes(searchConv.toLowerCase()) ||
      c.buyerName.toLowerCase().includes(searchConv.toLowerCase()) ||
      c.sellerName.toLowerCase().includes(searchConv.toLowerCase())
  );

  const activeIsSeller = activeConversation ? isCallerSeller(activeConversation) : false;
  const activeCounterpartName = activeConversation
    ? activeIsSeller
      ? activeConversation.buyerName
      : activeConversation.sellerName
    : '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-5xl h-[88vh] rounded-2xl border border-slate-700 bg-[#0c0e17] text-slate-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#07080f] px-5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
                <span>GAMING STORE Live Messenger</span>
                <span className="inline-flex items-center gap-1 rounded bg-emerald-950/70 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] font-mono text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Realtime
                </span>
              </h2>
              <p className="text-[10px] text-slate-400 font-mono">
                Participant-only encrypted access · Private contact info hidden
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 2-Column Chat Split Layout */}
        <div className="flex flex-1 overflow-hidden">
          {/* LEFT: Conversation List */}
          <div className="w-full sm:w-80 border-r border-slate-800/80 bg-[#080a11] flex flex-col shrink-0">
            <div className="p-3 border-b border-slate-800/80">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={searchConv}
                  onChange={(e) => setSearchConv(e.target.value)}
                  placeholder="Search conversations..."
                  className="w-full rounded-lg border border-slate-800 bg-slate-900/90 py-1.5 pl-8 pr-2.5 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-800/40">
              {loadingConversations ? (
                <div className="p-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                  <span>Loading chats...</span>
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No active conversations found. Click &quot;Chat with Seller&quot; on any listing to start messaging.
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isSelected = conv.id === activeConvId;
                  const sellerSide = isCallerSeller(conv);
                  const otherPartyName = sellerSide ? conv.buyerName : conv.sellerName;
                  const unread = sellerSide ? conv.sellerUnread : conv.buyerUnread;

                  return (
                    <button
                      key={conv.id}
                      onClick={() => setActiveConvId(conv.id)}
                      className={`w-full p-3 text-left transition-colors flex flex-col gap-1 cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-950/20 border-l-2 border-emerald-400'
                          : 'hover:bg-slate-900/40'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-bold text-white truncate">{otherPartyName}</span>
                        <span className="text-[10px] text-slate-500 shrink-0 font-mono">
                          {new Date(conv.lastMessageTimestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-emerald-400 font-mono truncate">
                          {conv.listingTitle}
                        </span>
                        {conv.status === 'blocked' && (
                          <span className="rounded bg-rose-950 text-rose-400 px-1.5 py-0.5 text-[9px] font-bold uppercase shrink-0">
                            Blocked
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="truncate max-w-[190px]">{conv.lastMessage}</span>
                        {unread > 0 && (
                          <span className="flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-emerald-500 text-[9px] font-black text-black">
                            {unread}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT: Active Conversation View */}
          {activeConversation ? (
            <div className="flex-1 flex flex-col bg-[#0b0d16] overflow-hidden">
              {/* Active Conversation Sub-header */}
              <div className="border-b border-slate-800/80 bg-[#080910] p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-xs truncate">
                      {activeIsSeller
                        ? `Buyer: ${activeCounterpartName}`
                        : `Seller: ${activeCounterpartName}`}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-950/70 text-emerald-400 text-[10px] px-1.5 py-0.5 border border-emerald-500/30 font-bold">
                      <ShieldCheck className="h-3 w-3" />
                      Private Chat
                    </span>
                    {activeConversation.status !== 'active' && (
                      <span className="rounded bg-rose-950/80 text-rose-300 border border-rose-700/50 text-[10px] px-1.5 py-0.5 font-bold uppercase">
                        {activeConversation.status}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate flex items-center gap-1.5 mt-0.5">
                    <span className="truncate max-w-xs">{activeConversation.listingTitle}</span>
                    <span>·</span>
                    <span className="text-emerald-400 font-mono font-bold">
                      ₹{activeConversation.listingPrice.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {activeConversation.listingId && (
                    <button
                      onClick={() => onViewListing(activeConversation.listingId)}
                      className="flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
                    >
                      <span>View ID</span>
                      <ExternalLink className="h-3 w-3" />
                    </button>
                  )}

                  <button
                    onClick={() => setShowReportModal(true)}
                    className="flex items-center gap-1 rounded-lg border border-amber-900/60 bg-amber-950/20 px-2.5 py-1.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-950/50 cursor-pointer"
                    title="Report User"
                  >
                    <Flag className="h-3 w-3" />
                    <span className="hidden md:inline">Report</span>
                  </button>

                  {activeConversation.status !== 'blocked' && (
                    <button
                      onClick={() => setShowBlockConfirm((prev) => !prev)}
                      className="flex items-center gap-1 rounded-lg border border-rose-900/60 bg-rose-950/20 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-950/50 cursor-pointer"
                      title="Block User"
                    >
                      <Ban className="h-3 w-3" />
                      <span className="hidden md:inline">Block</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Block User Inline Confirmation */}
              {showBlockConfirm && (
                <div className="border-b border-rose-900/60 bg-rose-950/40 px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span className="text-rose-200">
                    Block <strong>{activeCounterpartName}</strong>? Neither user will be able to send messages in this thread.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleBlockUser}
                      className="rounded-lg bg-rose-600 px-3 py-1 font-bold text-white hover:bg-rose-500 cursor-pointer"
                    >
                      Confirm Block
                    </button>
                    <button
                      onClick={() => setShowBlockConfirm(false)}
                      className="rounded-lg bg-slate-800 px-3 py-1 text-slate-300 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Safety Banner */}
              <div className="border-b border-slate-800/60 bg-amber-950/10 px-4 py-1.5 text-[10px] text-amber-300/80 flex items-center gap-1.5">
                <Lock className="h-3 w-3 shrink-0 text-amber-400" />
                <span>
                  Escrow Safety: Never share passwords, OTPs, recovery codes, or personal phone/email. Keep all offers and deals inside GAMING STORE.
                </span>
              </div>

              {/* Inline Chat Error */}
              {chatError && (
                <div className="border-b border-rose-900/50 bg-rose-950/40 px-4 py-2 text-xs text-rose-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                    <span>{chatError}</span>
                  </div>
                  <button onClick={() => setChatError(null)} className="text-rose-300 hover:text-white">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Message Thread */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {loadingMessages ? (
                  <div className="py-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                    <span>Loading message history...</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    No messages yet. Say hello or ask about account verification details!
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe =
                      msg.senderId === currentUser.uid ||
                      (Boolean(msg.senderEmail) &&
                        msg.senderEmail.toLowerCase() === currentUser.email.toLowerCase());

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-lg ${
                          isMe ? 'ml-auto' : 'mr-auto'
                        }`}
                      >
                        <span className="text-[10px] text-slate-500 mb-0.5 px-1 font-mono">
                          {isMe ? 'You' : msg.senderName} ·{' '}
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>

                        {msg.isOffer ? (
                          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-3.5 space-y-1.5 text-xs">
                            <div className="flex items-center gap-1.5 text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
                              <Tag className="h-3.5 w-3.5" />
                              <span>Formal Offer Proposal</span>
                            </div>
                            <div className="text-xl font-mono font-black text-white">
                              ₹{msg.offerAmount?.toLocaleString('en-IN')}
                            </div>
                            <p className="text-[11px] text-slate-300">{msg.text}</p>
                          </div>
                        ) : (
                          <div
                            className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed space-y-2 ${
                              isMe
                                ? 'bg-emerald-600 text-black font-semibold shadow-sm'
                                : 'bg-slate-800 text-slate-200 border border-slate-700'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                            {msg.attachmentUrl && (
                              <img
                                src={msg.attachmentUrl}
                                alt="Chat attachment"
                                className="max-h-48 rounded-lg border border-black/20 object-cover"
                              />
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Make Offer Popup Drawer (Buyer Only) */}
              {showOfferDrawer && !activeIsSeller && activeConversation.status === 'active' && (
                <form
                  onSubmit={handleSendOffer}
                  className="border-t border-slate-800 bg-[#090b14] p-3 text-xs flex flex-wrap items-center gap-2 animate-in slide-in-from-bottom-2"
                >
                  <span className="font-bold text-slate-300 shrink-0">Offer Amount (₹):</span>
                  <input
                    type="number"
                    required
                    min={100}
                    value={customOfferAmount}
                    onChange={(e) => setCustomOfferAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder={`Asking: ₹${activeConversation.listingPrice}`}
                    className="w-36 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-white font-mono"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-black hover:bg-emerald-400 cursor-pointer"
                  >
                    Submit Offer
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOfferDrawer(false)}
                    className="text-slate-400 hover:text-white px-2 cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              )}

              {/* Pending Attachment Preview */}
              {pendingAttachmentUrl && (
                <div className="border-t border-slate-800 bg-[#090b14] px-4 py-2 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <img
                      src={pendingAttachmentUrl}
                      alt="Pending upload"
                      className="h-10 w-14 rounded object-cover border border-slate-700"
                    />
                    <span className="text-emerald-400 font-semibold">Verified screenshot attached</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingAttachmentUrl(null)}
                    className="text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}

              {/* Chat Input Bar */}
              {activeConversation.status === 'blocked' ? (
                <div className="border-t border-rose-900/40 bg-rose-950/20 px-4 py-3 text-center text-xs text-rose-300 font-semibold">
                  This conversation has been blocked. You can no longer send or receive messages here.
                </div>
              ) : (
                <form onSubmit={handleSendMessage} className="border-t border-slate-800 bg-[#080a11] p-3 flex gap-2 items-center">
                  {!activeIsSeller && (
                    <button
                      type="button"
                      onClick={() => setShowOfferDrawer(!showOfferDrawer)}
                      className="flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-400 hover:bg-emerald-500 hover:text-black transition-colors shrink-0 cursor-pointer"
                    >
                      <Tag className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Offer</span>
                    </button>
                  )}

                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAttachmentUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingAttachment}
                    className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/40 transition-colors cursor-pointer"
                    title="Attach verified image screenshot (JPG/PNG/WEBP)"
                  >
                    {isUploadingAttachment ? (
                      <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                    ) : (
                      <Paperclip className="h-4 w-4" />
                    )}
                  </button>

                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    maxLength={2000}
                    placeholder="Type a message or enquiry..."
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />

                  <button
                    type="submit"
                    disabled={isSending || (!inputText.trim() && !pendingAttachmentUrl)}
                    className="flex items-center justify-center rounded-xl bg-emerald-500 px-4 py-2 text-black hover:bg-emerald-400 transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
              <MessageSquare className="h-10 w-10 text-slate-700 mb-2" />
              <p className="text-xs">Select a conversation from the left to view live messages.</p>
            </div>
          )}
        </div>

        {/* Report User Modal */}
        {showReportModal && activeConversation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="relative w-full max-w-md rounded-2xl border border-amber-900/60 bg-[#0e0c16] p-6 shadow-2xl text-xs">
              <button
                onClick={() => setShowReportModal(false)}
                className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-2 mb-3">
                <Flag className="h-4 w-4 text-amber-400" />
                <h4 className="text-sm font-bold text-white uppercase">
                  Report {activeCounterpartName}
                </h4>
              </div>

              {reportSubmitted ? (
                <div className="py-6 text-center space-y-2">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                  <div className="font-bold text-white text-sm">Report Submitted</div>
                  <p className="text-slate-400">Our Trust &amp; Safety moderators will inspect this conversation.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmitReport} className="space-y-3">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Violation Category</label>
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-[#07080c] px-3 py-2 text-white"
                    >
                      <option value="Suspicious / Off-platform payment request">
                        Asked for Direct UPI / Off-Platform Payment
                      </option>
                      <option value="Asking for account password or OTP">
                        Asked for Account Password or Recovery OTP
                      </option>
                      <option value="Harassment or abusive language">
                        Harassment or Abusive Language
                      </option>
                      <option value="Suspected fake account or scam attempt">
                        Suspected Fake Account / Scam Attempt
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Additional Details</label>
                    <textarea
                      rows={3}
                      required
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                      placeholder="Describe what happened so our moderation team can act quickly..."
                      className="w-full rounded-xl border border-slate-800 bg-[#07080c] px-3 py-2 text-white resize-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowReportModal(false)}
                      className="rounded-lg px-3 py-2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-amber-500 px-4 py-2 font-bold text-black hover:bg-amber-400 cursor-pointer"
                    >
                      Submit Report
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
