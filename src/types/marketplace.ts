export type GameType =
  | 'bgmi'
  | 'freefire'
  | 'clashofclans'
  | 'valorant'
  | 'codm'
  | 'pubg'
  | 'other';

export type ListingStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'sold'
  | 'suspended';

export interface BgmiAttributes {
  characterId: string;
  accountLevel: number;
  currentRank: string;
  highestRank: string;
  mythicOutfits: number;
  totalOutfits: number;
  xSuits: string;
  glacierM416: string;
  gunSkins: number;
  vehicleSkins: number;
  kdRatio: number;
  popularCollections: string;
}

export interface FreeFireAttributes {
  accountLevel: number;
  rank: string;
  evoGuns: string;
  rareBundles: string;
  likesCount: number;
  badges: string;
  collections?: string;
}

export interface ValorantAttributes {
  accountLevel: number;
  rank: string;
  serverRegion: string;
  knifeSkins: string;
  vandalSkins: string;
  phantomSkins: string;
  radiaitePoints: number;
  valorantPoints: number;
  collections?: string;
}

export interface ClashAttributes {
  townHallLevel: number;
  builderHallLevel: number;
  barbarianKingLevel: number;
  archerQueenLevel: number;
  grandWardenLevel: number;
  royalChampionLevel: number;
  gems: number;
  nameChangeAvailable: boolean;
  scIdLinked: boolean;
  troopLevels?: string;
  baseProgress?: string;
}

export interface CodmAttributes {
  accountLevel: number;
  multiplayerRank: string;
  battleRoyaleRank: string;
  mythicWeapons: string;
  legendaryWeapons: number;
  characterSkins: string;
}

export interface GamingListing {
  id: string;
  game: GameType;
  gameTitle: string;
  title: string;
  price: number;
  originalPrice?: number;
  description: string;
  screenshots: string[];
  accountAge?: string;
  status: ListingStatus;
  approvalNotes?: string;
  isFeatured: boolean;
  isVerified: boolean;
  tags: string[];
  linkedVia: string;
  viewsCount: number;
  savesCount: number;
  createdAt: string;

  // Seller info
  sellerId: string;
  sellerEmail: string;
  sellerName: string;
  sellerVerified: boolean;
  sellerRating: number;
  sellerCompletedDeals: number;

  // Game specific attributes
  bgmi?: BgmiAttributes;
  freefire?: FreeFireAttributes;
  valorant?: ValorantAttributes;
  clash?: ClashAttributes;
  codm?: CodmAttributes;
}

export type PaymentMethod = 'upi' | 'razorpay' | 'card' | 'netbanking' | 'crypto';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type OrderStatus =
  | 'verification_pending'
  | 'payment_confirmed'
  | 'transfer_in_progress'
  | 'completed'
  | 'disputed'
  | 'cancelled';

export interface Order {
  id: string;
  listingId: string;
  accountTitle: string;
  game: GameType;
  price: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerInGameIgn: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  transactionId: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  sellerId: string;
  sellerEmail: string;
  sellerName?: string;
}

export interface Offer {
  id: string;
  listingId: string;
  listingTitle: string;
  game: GameType;
  listingPrice: number;
  offeredPrice: number;
  buyerEmail: string;
  buyerName: string;
  sellerEmail: string;
  sellerName: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined' | 'countered';
  counterPrice?: number;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderEmail: string;
  senderName: string;
  text: string;
  timestamp: string;
  isOffer?: boolean;
  offerAmount?: number;
  offerStatus?: 'pending' | 'accepted' | 'declined';
  attachmentUrl?: string;
}

export interface Conversation {
  id: string;
  listingId: string;
  listingTitle: string;
  listingPrice: number;
  game: GameType;
  buyerEmail: string;
  buyerName: string;
  sellerEmail: string;
  sellerName: string;
  lastMessage: string;
  lastMessageTimestamp: string;
  buyerUnread: number;
  sellerUnread: number;
  status: 'active' | 'blocked' | 'reported';
  createdAt: string;
}

export interface ScamReport {
  id: string;
  reportedUsername: string;
  reportedContact: string;
  game: GameType;
  description: string;
  evidenceDetails: string;
  screenshotUrls: string[];
  reporterEmail: string;
  reporterName: string;
  status: 'pending_review' | 'verified' | 'rejected';
  adminReviewNotes?: string;
  createdAt: string;
  verifiedAt?: string;
}

export interface ListingReport {
  id: string;
  listingId: string;
  listingTitle: string;
  sellerEmail: string;
  reporterEmail: string;
  reason: string;
  details: string;
  status: 'pending' | 'reviewed' | 'action_taken';
  createdAt: string;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  game: GameType;
  accountBought: string;
  sellerEmail: string;
  sellerName: string;
  date: string;
}

export interface UserAccountProfile {
  uid: string;
  email: string;
  name: string;
  storeName: string;
  phone: string;
  role: 'user' | 'seller' | 'admin';
  verified: boolean;
  verificationBadge: boolean;
  rating: number;
  totalReviews: number;
  totalSales: number;
  joinedDate: string;
  wishlist: string[];
  status: 'active' | 'suspended' | 'banned';
}

export interface MultiGameFilterState {
  search: string;
  game: GameType | 'all';
  minPrice: number;
  maxPrice: number;
  minLevel: number;
  rank: string;
  verifiedOnly: boolean;
  status: 'all' | 'approved' | 'sold';
  sortBy: 'featured' | 'price-asc' | 'price-desc' | 'level-desc' | 'recent';
  sellerFilter?: string;
  rareSkin?: string;
}
