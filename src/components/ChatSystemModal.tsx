import React, { useState, useEffect, useRef } from 'react';
import { Conversation, ChatMessage, UserAccountProfile } from '../types/marketplace.ts';
import { MarketplaceStore } from '../services/marketplaceStore.ts';
import {
  X,
  Send,
  MessageSquare,
  Shield,
  Tag,
  Check,
  AlertTriangle,
  Lock,
  ExternalLink,
  DollarSign,
  Search,
  User,
  CheckCheck,
} from 'lucide-react';

interface ChatSystemModalProps {
  currentUser: UserAccountProfile;
  initialConversationId?: string;
  onClose: () => void;
  onViewListing: (listingId: string) => void;
  onRefreshData?: () => void;
}

export const ChatSystemModal: React.FC<ChatSystemModalProps> = ({
  currentUser,
  initialConversationId,
  onClose,
  onViewListing,
  onRefreshData,
}) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(initialConversationId || null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchConv, setSearchConv] = useState('');

  // Make Offer Drawer in chat
  const [showOfferDrawer, setShowOfferDrawer] = useState(false);
  const [customOfferAmount, setCustomOfferAmount] = useState<number | ''>('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load conversations
  const loadConversations = () => {
    const list = MarketplaceStore.getConversations(currentUser.email);
    setConversations(list);
    if (!activeConvId && list.length > 0) {
      setActiveConvId(list[0].id);
    }
  };

  useEffect(() => {
    loadConversations();
  }, [currentUser]);

  // Load messages whenever active conversation changes
  useEffect(() => {
    if (activeConvId) {
      const msgs = MarketplaceStore.getMessages(activeConvId);
      setMessages(msgs);
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  }, [activeConvId]);

  const activeConversation = conversations.find((c) => c.id === activeConvId);

  // Send message
  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || !activeConvId) return;

    MarketplaceStore.sendMessage(
      activeConvId,
      currentUser.email,
      currentUser.name,
      inputText.trim()
    );

    setInputText('');
    setMessages(MarketplaceStore.getMessages(activeConvId));
    loadConversations();
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  // Send Offer
  const handleSendOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customOfferAmount || !activeConvId || !activeConversation) return;

    const offerText = `🤝 Offer Sent: ₹${Number(customOfferAmount).toLocaleString('en-IN')}`;

    MarketplaceStore.sendMessage(
      activeConvId,
      currentUser.email,
      currentUser.name,
      offerText,
      true,
      Number(customOfferAmount)
    );

    // Also register offer in store offers collection
    MarketplaceStore.createOffer({
      listingId: activeConversation.listingId,
      listingTitle: activeConversation.listingTitle,
      game: activeConversation.game,
      listingPrice: activeConversation.listingPrice,
      offeredPrice: Number(customOfferAmount),
      buyerEmail: currentUser.email,
      buyerName: currentUser.name,
      sellerEmail: activeConversation.sellerEmail,
      sellerName: activeConversation.sellerName,
      message: `Offer sent via live chat for ₹${Number(customOfferAmount).toLocaleString('en-IN')}`,
    });

    setShowOfferDrawer(false);
    setCustomOfferAmount('');
    setMessages(MarketplaceStore.getMessages(activeConvId));
    loadConversations();
    if (onRefreshData) onRefreshData();
  };

  const filteredConversations = conversations.filter(
    (c) =>
      c.listingTitle.toLowerCase().includes(searchConv.toLowerCase()) ||
      c.buyerName.toLowerCase().includes(searchConv.toLowerCase()) ||
      c.sellerName.toLowerCase().includes(searchConv.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-5xl h-[88vh] rounded-2xl border border-slate-700 bg-[#0c0e17] text-slate-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#07080f] px-5 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">GAMING STORE Private Messenger</h2>
              <p className="text-[10px] text-slate-400 font-mono">End-to-end negotiated trade desk</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 2-Column Chat Split Layout */}
        <div className="flex flex-1 overflow-hidden">
          {/* LEFT: Conversation List */}
          <div className="w-full sm:w-80 border-r border-slate-800/80 bg-[#080a11] flex flex-col shrink-0">
            {/* Search conversations */}
            <div className="p-3 border-b border-slate-800/80">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={searchConv}
                  onChange={(e) => setSearchConv(e.target.value)}
                  placeholder="Search chats..."
                  className="w-full rounded-lg border border-slate-800 bg-slate-900/90 py-1.5 pl-8 pr-2.5 text-xs text-white placeholder-slate-500"
                />
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-800/40">
              {filteredConversations.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No active conversations found. Click &quot;Contact Seller&quot; on any account to start chatting!
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isSelected = conv.id === activeConvId;
                  const isSeller = currentUser.email.toLowerCase() === conv.sellerEmail.toLowerCase();
                  const otherPartyName = isSeller ? conv.buyerName : conv.sellerName;
                  const unread = isSeller ? conv.sellerUnread : conv.buyerUnread;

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
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white truncate max-w-[170px]">{otherPartyName}</span>
                        <span className="text-[10px] text-slate-500">
                          {new Date(conv.lastMessageTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <div className="text-[11px] text-emerald-400 font-mono truncate">{conv.listingTitle}</div>

                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="truncate max-w-[190px]">{conv.lastMessage}</span>
                        {unread > 0 && (
                          <span className="flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-emerald-500 text-[9px] font-bold text-black">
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
              <div className="border-b border-slate-800/80 bg-[#080910] p-3 flex items-center justify-between">
                <div className="flex items-center gap-3 truncate">
                  <div className="truncate">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-xs">
                        {currentUser.email.toLowerCase() === activeConversation.sellerEmail.toLowerCase()
                          ? `Chat with Buyer: ${activeConversation.buyerName}`
                          : `Chat with Seller: ${activeConversation.sellerName}`}
                      </span>
                      <span className="rounded bg-emerald-950/70 text-emerald-400 text-[10px] px-1.5 py-0.2 border border-emerald-500/30 font-bold">
                        Verified
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate flex items-center gap-1.5">
                      <span>Listing: {activeConversation.listingTitle}</span>
                      <span>·</span>
                      <span className="text-emerald-400 font-mono font-bold">
                        ₹{activeConversation.listingPrice.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onViewListing(activeConversation.listingId)}
                    className="flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white"
                  >
                    <span>View ID</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              </div>

              {/* Safety Banner */}
              <div className="border-b border-slate-800/60 bg-amber-950/10 px-4 py-1.5 text-[10px] text-amber-300/80 flex items-center gap-1.5">
                <Lock className="h-3 w-3 shrink-0 text-amber-400" />
                <span>Escrow Warning: Never send passwords, OTPs, or advance direct UPI without middleman confirmation.</span>
              </div>

              {/* Message Thread */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((msg) => {
                  const isMe = msg.senderEmail.toLowerCase() === currentUser.email.toLowerCase();

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-lg ${
                        isMe ? 'ml-auto' : 'mr-auto'
                      }`}
                    >
                      <span className="text-[10px] text-slate-500 mb-0.5 px-1 font-mono">
                        {msg.senderName} · {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>

                      {/* Offer Message Card */}
                      {msg.isOffer ? (
                        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-3.5 space-y-2 text-xs">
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
                        /* Normal Text Bubble */
                        <div
                          className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                            isMe
                              ? 'bg-emerald-600 text-black font-semibold shadow-sm'
                              : 'bg-slate-800 text-slate-200 border border-slate-700'
                          }`}
                        >
                          {msg.text}
                        </div>
                      )}
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Make Offer Popup Drawer */}
              {showOfferDrawer && (
                <form
                  onSubmit={handleSendOffer}
                  className="border-t border-slate-800 bg-[#090b14] p-3 text-xs flex items-center gap-2 animate-in slide-in-from-bottom-2"
                >
                  <span className="font-bold text-slate-300 shrink-0">Offer Amount (₹):</span>
                  <input
                    type="number"
                    required
                    min={100}
                    value={customOfferAmount}
                    onChange={(e) => setCustomOfferAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder={`Listing: ₹${activeConversation.listingPrice}`}
                    className="w-36 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-white font-mono"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-black hover:bg-emerald-400"
                  >
                    Send Offer Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOfferDrawer(false)}
                    className="text-slate-400 hover:text-white px-2"
                  >
                    Cancel
                  </button>
                </form>
              )}

              {/* Chat Input Bar */}
              <form onSubmit={handleSendMessage} className="border-t border-slate-800 bg-[#080a11] p-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowOfferDrawer(!showOfferDrawer)}
                  className="flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-400 hover:bg-emerald-500 hover:text-black transition-colors shrink-0"
                >
                  <Tag className="h-3.5 w-3.5" />
                  <span>Make Offer</span>
                </button>

                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type a message or negotiation enquiry..."
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="flex items-center justify-center rounded-xl bg-emerald-500 px-4 py-2 text-black hover:bg-emerald-400 transition-colors disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
              <MessageSquare className="h-10 w-10 text-slate-700 mb-2" />
              <p className="text-xs">Select a conversation from the left to start chatting.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
