import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  limit,
} from 'firebase/firestore';
import { db } from './firebase.ts';
import {
  GamingListing,
  Order,
  Review,
  OrderStatus,
  PaymentStatus,
  UserAccountProfile,
  Offer,
  Conversation,
  ChatMessage,
  ScamReport,
  ListingReport,
  GameType,
} from '../types/marketplace.ts';

export const SUPER_ADMIN_EMAIL = 'himashudiwanbg@gmail.com';

// Local storage cache keys
const STORAGE_PREFIX = 'gamingground_v3_';
const KEYS = {
  LISTINGS: `${STORAGE_PREFIX}listings`,
  ORDERS: `${STORAGE_PREFIX}orders`,
  REVIEWS: `${STORAGE_PREFIX}reviews`,
  USERS: `${STORAGE_PREFIX}users`,
  OFFERS: `${STORAGE_PREFIX}offers`,
  CONVERSATIONS: `${STORAGE_PREFIX}conversations`,
  MESSAGES: `${STORAGE_PREFIX}messages`,
  SCAM_REPORTS: `${STORAGE_PREFIX}scam_reports`,
  LISTING_REPORTS: `${STORAGE_PREFIX}listing_reports`,
  CURRENT_USER: `${STORAGE_PREFIX}current_user`,
};

function getLocal<T>(key: string, defaultVal: T): T {
  try {
    const val = localStorage.getItem(key);
    if (!val) return defaultVal;
    return JSON.parse(val);
  } catch {
    return defaultVal;
  }
}

function setLocal<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.warn('LocalStorage error:', e);
  }
}

// Initial seed listings across multiple games
export const SEED_LISTINGS: GamingListing[] = [
  {
    id: 'gg-bgmi-101',
    game: 'bgmi',
    gameTitle: 'BGMI',
    title: 'Glacier M416 MAX Lv7 + Blood Raven 6★ + S14 Conqueror',
    price: 18499,
    originalPrice: 23999,
    description:
      'Ultra-rare competitive BGMI profile with fully maxed Glacier M416 (Cryo on-hit particles & loot crate) + 6-Star Blood Raven X-Suit with glider. Permanent S14 Conqueror frame, 6 max lab guns, 6.24 K/D ratio. Clean Google Play unlinked.',
    screenshots: [
      '/src/assets/images/glacier_m416_showcase_1796883012021.jpg',
      '/src/assets/images/xsuit_bloodraven_art_1796883011880.jpg',
      '/src/assets/images/hero_bgmi_showcase_1796883008380.jpg',
    ],
    accountAge: '4 Years (Since Season 2)',
    status: 'approved',
    isFeatured: true,
    isVerified: true,
    tags: ['Glacier Max', 'Blood Raven', 'Conqueror S14', '6 Max Guns'],
    linkedVia: 'Twitter only (Google Play ready to bind)',
    viewsCount: 1420,
    savesCount: 68,
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    sellerId: 'seller-himanshu',
    sellerEmail: 'himashudiwanbg@gmail.com',
    sellerName: 'Himanshu Verified Store',
    sellerVerified: true,
    sellerRating: 5.0,
    sellerCompletedDeals: 38,
    bgmi: {
      characterId: '518392104',
      accountLevel: 84,
      currentRank: 'Ace Dominator',
      highestRank: 'Conqueror S14 & C1S1',
      mythicOutfits: 48,
      totalOutfits: 186,
      xSuits: 'Blood Raven 6-Star (Crimson Glider & Kill Effect)',
      glacierM416: 'Level 7 MAX (Cryo Loot Crate & Particles)',
      gunSkins: 185,
      vehicleSkins: 16,
      kdRatio: 6.24,
      popularCollections: 'Godzilla AWM, Fool M416 Lv5, Pharaoh Lv4',
    },
  },
  {
    id: 'gg-ff-201',
    game: 'freefire',
    gameTitle: 'Free Fire MAX',
    title: 'Evo AK Draco Lv7 Max + Sakura Season 1 Bundle + Grandmaster',
    price: 14500,
    originalPrice: 18999,
    description:
      'OG Free Fire collector ID featuring the legendary Season 1 Sakura Bundle, Hip Hop Season 2 shorts, and maxed-out Blue Flame Draco AK47 with exclusive dragon emote. 28,000+ profile likes, Grandmaster star badge.',
    screenshots: [
      '/src/assets/images/supercar_skin_showcase_1796883009995.jpg',
      '/src/assets/images/glacier_m416_showcase_1796883012021.jpg',
    ],
    accountAge: '5 Years (Since 2018)',
    status: 'approved',
    isFeatured: true,
    isVerified: true,
    tags: ['Sakura S1', 'AK Draco Max', 'Hip Hop S2', 'Grandmaster'],
    linkedVia: 'Fresh Google ID (Instant Transfer)',
    viewsCount: 980,
    savesCount: 52,
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    sellerId: 'seller-alpha',
    sellerEmail: 'alpha.esports@gmail.com',
    sellerName: 'Alpha Esports Store',
    sellerVerified: true,
    sellerRating: 4.9,
    sellerCompletedDeals: 24,
    freefire: {
      accountLevel: 78,
      rank: 'Grandmaster (Top 100)',
      evoGuns: 'AK47 Blue Flame Draco (Lv7 Max), MP40 Predatory Cobra (Lv6)',
      rareBundles: 'Sakura Season 1, Hip Hop Season 2, Arctic Blue, Criminal Red',
      likesCount: 28450,
      badges: 'Season 1 to 24 Elite Passes Fully Unlocked',
    },
  },
  {
    id: 'gg-val-301',
    game: 'valorant',
    gameTitle: 'Valorant',
    title: 'Immortal 3 + Champions 2023 Butterfly + Kuronami Vandal + Mumbai Ping',
    price: 19999,
    originalPrice: 26000,
    description:
      'Top-tier competitive Valorant account on Mumbai/AP server. Stacked with Champions 2023 Butterfly Knife, Kuronami Vandal, Reaver Karambit, Prime 2.0 Phantom, and Overdrive Vandal. 180 Radianite available, pristine MMR.',
    screenshots: [
      '/src/assets/images/hero_bgmi_showcase_1796883008380.jpg',
      '/src/assets/images/xsuit_poseidon_art_1796883010479.jpg',
    ],
    accountAge: '3 Years',
    status: 'approved',
    isFeatured: true,
    isVerified: true,
    tags: ['Champions 2023', 'Kuronami Vandal', 'Immortal 3', 'Mumbai AP'],
    linkedVia: 'Riot Direct Email (Changeable to Buyer)',
    viewsCount: 1650,
    savesCount: 89,
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    sellerId: 'seller-viper',
    sellerEmail: 'viper.gaming@gmail.com',
    sellerName: 'Viper Vault Store',
    sellerVerified: true,
    sellerRating: 4.8,
    sellerCompletedDeals: 19,
    valorant: {
      accountLevel: 142,
      rank: 'Immortal 3 (240 RR)',
      serverRegion: 'Mumbai (AP)',
      knifeSkins: 'Champions 2023 Butterfly, Reaver Karambit, Ignite Fan, VCT LOCK//IN',
      vandalSkins: 'Kuronami Vandal, Prime, Reaver, Araxys, Glitchpop',
      phantomSkins: 'Prime 2.0, Oni, Recon, Champions 2022',
      radiaitePoints: 180,
      valorantPoints: 850,
    },
  },
  {
    id: 'gg-coc-401',
    game: 'clashofclans',
    gameTitle: 'Clash of Clans',
    title: 'Near MAX Town Hall 16 + 95/95/70/45 Heroes + 14,000 Gems',
    price: 11999,
    originalPrice: 15500,
    description:
      'Maxed out Town Hall 16 ready for Legend League and CWL. Max defense buildings (Ricochet Cannons, Multi-Archer Towers), max troops, Builder Hall 10 with 6th Builder unlocked. 14,000 spare gems for free name changes.',
    screenshots: [
      '/src/assets/images/glacier_m416_showcase_1796883012021.jpg',
      '/src/assets/images/hero_bgmi_showcase_1796883008380.jpg',
    ],
    accountAge: '6 Years',
    status: 'approved',
    isFeatured: true,
    isVerified: true,
    tags: ['Max TH16', '14k Gems', 'Max Heroes', '6th Builder'],
    linkedVia: 'Supercell ID (Transfer to buyer email)',
    viewsCount: 840,
    savesCount: 45,
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    sellerId: 'seller-himanshu',
    sellerEmail: 'himashudiwanbg@gmail.com',
    sellerName: 'Himanshu Verified Store',
    sellerVerified: true,
    sellerRating: 5.0,
    sellerCompletedDeals: 38,
    clash: {
      townHallLevel: 16,
      builderHallLevel: 10,
      barbarianKingLevel: 95,
      archerQueenLevel: 95,
      grandWardenLevel: 70,
      royalChampionLevel: 45,
      gems: 14200,
      nameChangeAvailable: true,
      scIdLinked: true,
    },
  },
  {
    id: 'gg-codm-501',
    game: 'codm',
    gameTitle: 'Call of Duty Mobile',
    title: 'Mythic M13 Morningstar MAX + Legendary Ghost + Top 5000 Rank',
    price: 13999,
    originalPrice: 17999,
    description:
      'Legendary CODM profile with max level Mythic M13 Morningstar (custom kill voice and cosmic reload), Legendary Ghost skin with canine companion, and 8 additional legendary weapon blueprints.',
    screenshots: [
      '/src/assets/images/supercar_skin_showcase_1796883009995.jpg',
      '/src/assets/images/xsuit_bloodraven_art_1796883011880.jpg',
    ],
    accountAge: '3.5 Years',
    status: 'approved',
    isFeatured: false,
    isVerified: true,
    tags: ['Mythic M13 Max', 'Ghost Legendary', 'Top 5000 MP', 'Damascus Camo'],
    linkedVia: 'Activision ID (Changeable password & email)',
    viewsCount: 620,
    savesCount: 31,
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    sellerId: 'seller-alpha',
    sellerEmail: 'alpha.esports@gmail.com',
    sellerName: 'Alpha Esports Store',
    sellerVerified: true,
    sellerRating: 4.9,
    sellerCompletedDeals: 24,
    codm: {
      accountLevel: 300,
      multiplayerRank: 'Legendary (Top 5000 Badge)',
      battleRoyaleRank: 'Legendary',
      mythicWeapons: 'M13 Morningstar (Level 8 MAX)',
      legendaryWeapons: 8,
      characterSkins: 'Ghost - Retribution, Nikto - Dark Side, Dame',
    },
  },
  {
    id: 'gg-bgmi-102',
    game: 'bgmi',
    gameTitle: 'BGMI',
    title: 'Poseidon 7★ Sovereign Form + Jesko Supercar + Fool M416 Lv5',
    price: 24999,
    originalPrice: 32000,
    description:
      'Luxury collector BGMI ID featuring 7-Star Poseidon X-Suit with custom aquatic entry, hypercar Koenigsegg Jesko sports finish, and Fool M416 with custom kill voice. 15+ upgradable lab weapons.',
    screenshots: [
      '/src/assets/images/xsuit_poseidon_art_1796883010479.jpg',
      '/src/assets/images/supercar_skin_showcase_1796883009995.jpg',
      '/src/assets/images/glacier_m416_showcase_1796883012021.jpg',
    ],
    accountAge: '4 Years',
    status: 'approved',
    isFeatured: true,
    isVerified: true,
    tags: ['Poseidon 7-Star', 'Jesko Hypercar', 'Fool M416', 'Collector ID'],
    linkedVia: 'Email + Twitter unlinked',
    viewsCount: 1850,
    savesCount: 94,
    createdAt: new Date(Date.now() - 86400000 * 6).toISOString(),
    sellerId: 'seller-alpha',
    sellerEmail: 'alpha.esports@gmail.com',
    sellerName: 'Alpha Esports Store',
    sellerVerified: true,
    sellerRating: 4.9,
    sellerCompletedDeals: 24,
    bgmi: {
      characterId: '529104822',
      accountLevel: 79,
      currentRank: 'Ace Master',
      highestRank: 'Conqueror C2S4',
      mythicOutfits: 56,
      totalOutfits: 165,
      xSuits: 'Poseidon Ocean Sovereign 7-Star (Final Form)',
      glacierM416: 'Glacier M416 Level 5 (Hit Effect)',
      gunSkins: 210,
      vehicleSkins: 22,
      kdRatio: 5.88,
      popularCollections: 'Koenigsegg Jesko, Fool M416, Golden Pharaoh',
    },
  },
];

export const SEED_SCAM_REPORTS: ScamReport[] = [
  {
    id: 'scam-001',
    reportedUsername: 'ScammerRohit_99 (Telegram: @rohit_deals_bgmi)',
    reportedContact: '+91 97112 00412 / Telegram @rohit_deals_bgmi',
    game: 'bgmi',
    description:
      'Took ₹4,500 advance UPI payment promising a Glacier M416 account, then blocked the buyer on WhatsApp and deleted the chat history.',
    evidenceDetails:
      'UPI transaction receipt of ₹4,500 to UPI ID rohitbgmi@oksbi verified. Chat screenshots confirmed refusal to handover credentials.',
    screenshotUrls: ['/src/assets/images/hero_bgmi_showcase_1796883008380.jpg'],
    reporterEmail: 'victim.gamer@gmail.com',
    reporterName: 'Aditya K.',
    status: 'verified',
    adminReviewNotes: 'Verified with bank transaction proof and WhatsApp chat export. Permanent ban issued.',
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    verifiedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: 'scam-002',
    reportedUsername: 'FF_Trader_Aryan (Discord: AryanPlays#4912)',
    reportedContact: 'Discord: AryanPlays#4912 / WhatsApp +91 88201 99182',
    game: 'freefire',
    description:
      'Sold a Sakura Bundle account and then submitted an account recovery request to Free Fire support 48 hours later to take back the account.',
    evidenceDetails:
      'Email login logs prove password was reset using previous recovery phone number after deal was concluded.',
    screenshotUrls: ['/src/assets/images/supercar_skin_showcase_1796883009995.jpg'],
    reporterEmail: 'rahul.ff.player@gmail.com',
    reporterName: 'Rahul P.',
    status: 'verified',
    adminReviewNotes: 'Confirmed recovery scam. Contact and payment handle blacklisted across all Indian gaming groups.',
    createdAt: new Date(Date.now() - 86400000 * 8).toISOString(),
    verifiedAt: new Date(Date.now() - 86400000 * 7).toISOString(),
  },
];

export const SEED_ORDERS: Order[] = [
  {
    id: 'GG-ORD-88210',
    listingId: 'gg-bgmi-101',
    accountTitle: 'Glacier M416 MAX Lv7 + Blood Raven 6★',
    game: 'bgmi',
    price: 18499,
    customerName: 'Samir Khan',
    customerEmail: 'samir.khan.esports@gmail.com',
    customerPhone: '+91 99112 88392',
    customerInGameIgn: 'SK_Dominator',
    paymentMethod: 'upi',
    paymentStatus: 'paid',
    orderStatus: 'payment_confirmed',
    transactionId: 'UPI-TXN-9021849182',
    notes: 'Escrow verification in progress with middleman.',
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    sellerId: 'seller-himanshu',
    sellerEmail: 'himashudiwanbg@gmail.com',
    sellerName: 'Himanshu Verified Store',
  },
];

export const SEED_REVIEWS: Review[] = [
  {
    id: 'rev-01',
    author: 'Vikram "Viper" Sharma',
    rating: 5,
    comment:
      'Bought the Glacier M416 Max account! The seller chatted with me inside GAMING STORE private chat and verified credentials in 15 minutes. 100% genuine.',
    verifiedPurchase: true,
    game: 'bgmi',
    accountBought: 'Glacier M416 MAX Lv7 + Blood Raven',
    sellerEmail: 'himashudiwanbg@gmail.com',
    sellerName: 'Himanshu Verified Store',
    date: '2 days ago',
  },
  {
    id: 'rev-02',
    author: 'Rohan Deshmukh (GodL Clan)',
    rating: 5,
    comment:
      'Legit Valorant Immortal account! Got all skins as described, email changed cleanly. Best marketplace in India.',
    verifiedPurchase: true,
    game: 'valorant',
    accountBought: 'Immortal 3 + Champions 2023 Butterfly',
    sellerEmail: 'viper.gaming@gmail.com',
    sellerName: 'Viper Vault Store',
    date: '4 days ago',
  },
];

export const DEFAULT_CURRENT_USER: UserAccountProfile = {
  uid: 'usr-himanshu-superadmin',
  email: 'himashudiwanbg@gmail.com',
  name: 'Himanshu Diwan',
  storeName: 'Himanshu Verified Store',
  phone: '+91 98201 44829',
  role: 'admin',
  verified: true,
  verificationBadge: true,
  rating: 5.0,
  totalReviews: 38,
  totalSales: 38,
  joinedDate: 'January 2024',
  wishlist: ['gg-bgmi-101', 'gg-val-301'],
  status: 'active',
};

// Store Engine Class
export class MarketplaceStore {
  static async initializeDatabase(): Promise<void> {
    try {
      const col = collection(db, 'listings');
      const snap = await getDocs(query(col, limit(1)));
      if (snap.empty) {
        for (const item of SEED_LISTINGS) {
          await setDoc(doc(db, 'listings', item.id), item);
        }
      }
    } catch {
      // Local fallback active
    }
  }

  // --- Current User Authentication & Profile ---
  static getCurrentUser(): UserAccountProfile {
    return getLocal<UserAccountProfile>(KEYS.CURRENT_USER, DEFAULT_CURRENT_USER);
  }

  static setCurrentUser(profile: UserAccountProfile): void {
    setLocal(KEYS.CURRENT_USER, profile);
    // Also save into users registry
    const allUsers = this.getAllUsers();
    const updated = allUsers.map((u) => (u.email.toLowerCase() === profile.email.toLowerCase() ? profile : u));
    if (!updated.some((u) => u.email.toLowerCase() === profile.email.toLowerCase())) {
      updated.push(profile);
    }
    setLocal(KEYS.USERS, updated);
  }

  static loginAsEmail(email: string, name?: string): UserAccountProfile {
    const cleanEmail = email.trim().toLowerCase();
    const allUsers = this.getAllUsers();
    let existing = allUsers.find((u) => u.email.toLowerCase() === cleanEmail);

    if (!existing) {
      const isSuper = cleanEmail === SUPER_ADMIN_EMAIL.toLowerCase();
      const prefix = cleanEmail.split('@')[0];
      existing = {
        uid: `usr-${prefix}-${Date.now().toString().slice(-4)}`,
        email: cleanEmail,
        name: name || prefix.toUpperCase(),
        storeName: `${prefix.toUpperCase()} Gaming Store`,
        phone: '',
        role: isSuper ? 'admin' : 'seller',
        verified: isSuper,
        verificationBadge: isSuper,
        rating: 5.0,
        totalReviews: 0,
        totalSales: 0,
        joinedDate: 'December 2026',
        wishlist: [],
        status: 'active',
      };
    }

    this.setCurrentUser(existing);
    return existing;
  }

  static getAllUsers(): UserAccountProfile[] {
    const users = getLocal<UserAccountProfile[]>(KEYS.USERS, [
      DEFAULT_CURRENT_USER,
      {
        uid: 'usr-alpha-002',
        email: 'alpha.esports@gmail.com',
        name: 'Alpha Esports Store',
        storeName: 'Alpha Esports Store',
        phone: '+91 99112 88392',
        role: 'seller',
        verified: true,
        verificationBadge: true,
        rating: 4.9,
        totalReviews: 24,
        totalSales: 24,
        joinedDate: 'February 2024',
        wishlist: [],
        status: 'active',
      },
      {
        uid: 'usr-viper-003',
        email: 'viper.gaming@gmail.com',
        name: 'Viper Vault Store',
        storeName: 'Viper Vault Store',
        phone: '+91 98765 43210',
        role: 'seller',
        verified: true,
        verificationBadge: true,
        rating: 4.8,
        totalReviews: 19,
        totalSales: 19,
        joinedDate: 'March 2024',
        wishlist: [],
        status: 'active',
      },
    ]);
    return users;
  }

  static toggleUserVerification(email: string, verified: boolean): void {
    const allUsers = this.getAllUsers();
    const updated = allUsers.map((u) =>
      u.email.toLowerCase() === email.toLowerCase()
        ? { ...u, verified, verificationBadge: verified }
        : u
    );
    setLocal(KEYS.USERS, updated);
  }

  static setUserStatus(email: string, status: 'active' | 'suspended' | 'banned'): void {
    const allUsers = this.getAllUsers();
    const updated = allUsers.map((u) =>
      u.email.toLowerCase() === email.toLowerCase() ? { ...u, status } : u
    );
    setLocal(KEYS.USERS, updated);
  }

  // --- Listings API ---
  static async getListings(): Promise<GamingListing[]> {
    try {
      const snap = await getDocs(query(collection(db, 'listings'), limit(80)));
      if (!snap.empty) {
        const remote: GamingListing[] = [];
        snap.forEach((d) => remote.push({ ...(d.data() as GamingListing), id: d.id }));
        setLocal(KEYS.LISTINGS, remote);
        return remote;
      }
    } catch {
      // Local listings fallback
    }
    return getLocal<GamingListing[]>(KEYS.LISTINGS, SEED_LISTINGS);
  }

  static async getListingById(id: string): Promise<GamingListing | null> {
    const all = await this.getListings();
    return all.find((l) => l.id === id) || null;
  }

  static async createListing(
    listingData: Omit<GamingListing, 'id' | 'createdAt' | 'viewsCount' | 'savesCount'>
  ): Promise<GamingListing> {
    const id = `gg-${listingData.game}-${Date.now().toString().slice(-6)}`;
    const newListing: GamingListing = {
      ...listingData,
      id,
      viewsCount: 0,
      savesCount: 0,
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'listings', id), newListing);
    } catch (e) {
      console.warn('Remote write failed, saving to local store:', e);
    }

    const current = getLocal<GamingListing[]>(KEYS.LISTINGS, SEED_LISTINGS);
    setLocal(KEYS.LISTINGS, [newListing, ...current]);
    return newListing;
  }

  static createListingWithCustomId(listing: GamingListing): GamingListing {
    const current = getLocal<GamingListing[]>(KEYS.LISTINGS, SEED_LISTINGS);
    const filtered = current.filter((l) => l.id !== listing.id);
    setLocal(KEYS.LISTINGS, [listing, ...filtered]);
    return listing;
  }

  static async updateListing(
    id: string,
    updates: Partial<GamingListing>,
    sellerEmail: string
  ): Promise<GamingListing> {
    const all = getLocal<GamingListing[]>(KEYS.LISTINGS, SEED_LISTINGS);
    const target = all.find((l) => l.id === id);

    const isSuper = sellerEmail.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
    if (!isSuper && target && target.sellerEmail.toLowerCase() !== sellerEmail.toLowerCase()) {
      throw new Error('Unauthorized: You can only edit your own listings.');
    }

    try {
      await updateDoc(doc(db, 'listings', id), updates as any);
    } catch (e) {
      console.warn('Remote update failed:', e);
    }

    const updatedList = all.map((l) => (l.id === id ? { ...l, ...updates } : l));
    setLocal(KEYS.LISTINGS, updatedList);
    return updatedList.find((l) => l.id === id)!;
  }

  static async deleteListing(id: string, sellerEmail: string): Promise<void> {
    const all = getLocal<GamingListing[]>(KEYS.LISTINGS, SEED_LISTINGS);
    const target = all.find((l) => l.id === id);

    const isSuper = sellerEmail.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
    if (!isSuper && target && target.sellerEmail.toLowerCase() !== sellerEmail.toLowerCase()) {
      throw new Error('Unauthorized: You can only delete your own listings.');
    }

    try {
      await deleteDoc(doc(db, 'listings', id));
    } catch (e) {
      console.warn('Remote delete failed:', e);
    }

    const updated = all.filter((l) => l.id !== id);
    setLocal(KEYS.LISTINGS, updated);
  }

  // --- Admin Moderation Actions ---
  static async approveListing(id: string, adminNotes?: string): Promise<void> {
    await this.updateListing(id, { status: 'approved', approvalNotes: adminNotes }, SUPER_ADMIN_EMAIL);
  }

  static async rejectListing(id: string, adminNotes: string): Promise<void> {
    await this.updateListing(id, { status: 'rejected', approvalNotes: adminNotes }, SUPER_ADMIN_EMAIL);
  }

  static async suspendListing(id: string, adminNotes: string): Promise<void> {
    await this.updateListing(id, { status: 'suspended', approvalNotes: adminNotes }, SUPER_ADMIN_EMAIL);
  }

  // --- Wishlist Management ---
  static toggleWishlist(listingId: string): string[] {
    const user = this.getCurrentUser();
    const exists = user.wishlist.includes(listingId);
    const updatedWishlist = exists
      ? user.wishlist.filter((id) => id !== listingId)
      : [...user.wishlist, listingId];

    const updatedUser = { ...user, wishlist: updatedWishlist };
    this.setCurrentUser(updatedUser);
    return updatedWishlist;
  }

  // --- Private Chat & Messaging API ---
  static getConversations(userEmail: string): Conversation[] {
    const cleanEmail = userEmail.trim().toLowerCase();
    const all = getLocal<Conversation[]>(KEYS.CONVERSATIONS, [
      {
        id: 'conv-demo-01',
        listingId: 'gg-bgmi-101',
        listingTitle: 'Glacier M416 MAX Lv7 + Blood Raven 6★',
        listingPrice: 18499,
        game: 'bgmi',
        buyerEmail: 'aditya.gamer@gmail.com',
        buyerName: 'Aditya K.',
        sellerEmail: 'himashudiwanbg@gmail.com',
        sellerName: 'Himanshu Verified Store',
        lastMessage: 'Is the Google Play email fully changeable on video call?',
        lastMessageTimestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
        buyerUnread: 0,
        sellerUnread: 1,
        status: 'active',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ]);

    return all.filter(
      (c) =>
        c.buyerEmail.toLowerCase() === cleanEmail ||
        c.sellerEmail.toLowerCase() === cleanEmail ||
        cleanEmail === SUPER_ADMIN_EMAIL.toLowerCase()
    );
  }

  static startOrGetConversation(
    listing: GamingListing,
    buyerEmail: string,
    buyerName: string
  ): Conversation {
    const cleanBuyer = buyerEmail.trim().toLowerCase();
    const cleanSeller = listing.sellerEmail.trim().toLowerCase();
    const all = getLocal<Conversation[]>(KEYS.CONVERSATIONS, []);

    const existing = all.find(
      (c) =>
        c.listingId === listing.id &&
        c.buyerEmail.toLowerCase() === cleanBuyer &&
        c.sellerEmail.toLowerCase() === cleanSeller
    );

    if (existing) return existing;

    const id = `conv-${Date.now().toString().slice(-6)}`;
    const newConv: Conversation = {
      id,
      listingId: listing.id,
      listingTitle: listing.title,
      listingPrice: listing.price,
      game: listing.game,
      buyerEmail: cleanBuyer,
      buyerName: buyerName || cleanBuyer.split('@')[0],
      sellerEmail: cleanSeller,
      sellerName: listing.sellerName,
      lastMessage: `Hi! I am interested in ${listing.title}.`,
      lastMessageTimestamp: new Date().toISOString(),
      buyerUnread: 0,
      sellerUnread: 1,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    setLocal(KEYS.CONVERSATIONS, [newConv, ...all]);

    // Send initial greeting message
    this.sendMessage(id, cleanBuyer, buyerName, newConv.lastMessage);

    return newConv;
  }

  static getOrCreateConversation(
    listing: GamingListing,
    buyerEmail: string,
    buyerName: string
  ): Conversation {
    return this.startOrGetConversation(listing, buyerEmail, buyerName);
  }

  static getMessages(conversationId: string): ChatMessage[] {
    const all = getLocal<ChatMessage[]>(KEYS.MESSAGES, [
      {
        id: 'msg-01',
        conversationId: 'conv-demo-01',
        senderEmail: 'aditya.gamer@gmail.com',
        senderName: 'Aditya K.',
        text: 'Hi bro! Is this Glacier M416 Lv7 account still available?',
        timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
      },
      {
        id: 'msg-02',
        conversationId: 'conv-demo-01',
        senderEmail: 'himashudiwanbg@gmail.com',
        senderName: 'Himanshu Verified Store',
        text: 'Yes bro, 100% available with video unlink proof ready. Single link Twitter.',
        timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      },
      {
        id: 'msg-03',
        conversationId: 'conv-demo-01',
        senderEmail: 'aditya.gamer@gmail.com',
        senderName: 'Aditya K.',
        text: 'Is the Google Play email fully changeable on video call?',
        timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      },
    ]);

    return all.filter((m) => m.conversationId === conversationId);
  }

  static sendMessage(
    conversationId: string,
    senderEmail: string,
    senderName: string,
    text: string,
    isOffer?: boolean,
    offerAmount?: number
  ): ChatMessage {
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString().slice(-4)}`,
      conversationId,
      senderEmail: senderEmail.trim().toLowerCase(),
      senderName,
      text: text.trim(),
      timestamp: new Date().toISOString(),
      isOffer,
      offerAmount,
      offerStatus: isOffer ? 'pending' : undefined,
    };

    const currentMessages = getLocal<ChatMessage[]>(KEYS.MESSAGES, []);
    setLocal(KEYS.MESSAGES, [...currentMessages, newMsg]);

    // Update conversation last message
    const currentConvs = getLocal<Conversation[]>(KEYS.CONVERSATIONS, []);
    const updatedConvs = currentConvs.map((c) =>
      c.id === conversationId
        ? {
            ...c,
            lastMessage: text,
            lastMessageTimestamp: newMsg.timestamp,
            sellerUnread:
              senderEmail.toLowerCase() === c.buyerEmail.toLowerCase() ? c.sellerUnread + 1 : c.sellerUnread,
            buyerUnread:
              senderEmail.toLowerCase() === c.sellerEmail.toLowerCase() ? c.buyerUnread + 1 : c.buyerUnread,
          }
        : c
    );
    setLocal(KEYS.CONVERSATIONS, updatedConvs);

    return newMsg;
  }

  // --- Offers & Negotiations API ---
  static createOffer(offerData: Omit<Offer, 'id' | 'createdAt' | 'status'>): Offer {
    const id = `ofr-${Date.now().toString().slice(-6)}`;
    const newOffer: Offer = {
      ...offerData,
      id,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    const allOffers = getLocal<Offer[]>(KEYS.OFFERS, [
      {
        id: 'ofr-9812',
        listingId: 'gg-val-301',
        listingTitle: 'Immortal 3 + Champions 2023 Butterfly',
        game: 'valorant',
        listingPrice: 19999,
        offeredPrice: 17500,
        buyerEmail: 'rahul.fps@gmail.com',
        buyerName: 'Rahul FPS',
        sellerEmail: 'viper.gaming@gmail.com',
        sellerName: 'Viper Vault Store',
        message: 'Can take today if you agree to ₹17,500. Ready to pay UPI instantly.',
        status: 'pending',
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
      },
    ]);

    setLocal(KEYS.OFFERS, [newOffer, ...allOffers]);
    return newOffer;
  }

  static getOffers(userEmail: string): Offer[] {
    const clean = userEmail.trim().toLowerCase();
    const all = getLocal<Offer[]>(KEYS.OFFERS, []);
    return all.filter(
      (o) =>
        o.sellerEmail.toLowerCase() === clean ||
        o.buyerEmail.toLowerCase() === clean ||
        clean === SUPER_ADMIN_EMAIL.toLowerCase()
    );
  }

  static updateOfferStatus(
    offerId: string,
    status: 'pending' | 'accepted' | 'declined' | 'countered',
    counterPrice?: number
  ): Offer {
    const all = getLocal<Offer[]>(KEYS.OFFERS, []);
    const updated = all.map((o) =>
      o.id === offerId
        ? {
            ...o,
            status,
            counterPrice: counterPrice !== undefined ? counterPrice : o.counterPrice,
          }
        : o
    );
    setLocal(KEYS.OFFERS, updated);
    return updated.find((o) => o.id === offerId)!;
  }

  // --- Scammer Wall & Community Reports API ---
  static getVerifiedScamReports(): ScamReport[] {
    const all = getLocal<ScamReport[]>(KEYS.SCAM_REPORTS, SEED_SCAM_REPORTS);
    return all.filter((r) => r.status === 'verified');
  }

  static getAllScamReports(): ScamReport[] {
    return getLocal<ScamReport[]>(KEYS.SCAM_REPORTS, SEED_SCAM_REPORTS);
  }

  static submitScamReport(reportData: Omit<ScamReport, 'id' | 'createdAt' | 'status'>): ScamReport {
    const id = `scam-${Date.now().toString().slice(-6)}`;
    const newReport: ScamReport = {
      ...reportData,
      id,
      status: 'pending_review',
      createdAt: new Date().toISOString(),
    };

    const current = getLocal<ScamReport[]>(KEYS.SCAM_REPORTS, SEED_SCAM_REPORTS);
    setLocal(KEYS.SCAM_REPORTS, [newReport, ...current]);
    return newReport;
  }

  static moderateScamReport(
    reportId: string,
    status: 'verified' | 'rejected',
    adminReviewNotes?: string
  ): ScamReport {
    const all = getLocal<ScamReport[]>(KEYS.SCAM_REPORTS, SEED_SCAM_REPORTS);
    const updated = all.map((r) =>
      r.id === reportId
        ? {
            ...r,
            status,
            adminReviewNotes,
            verifiedAt: status === 'verified' ? new Date().toISOString() : undefined,
          }
        : r
    );
    setLocal(KEYS.SCAM_REPORTS, updated);
    return updated.find((r) => r.id === reportId)!;
  }

  static submitListingReport(data: Omit<ListingReport, 'id' | 'createdAt' | 'status'>): ListingReport {
    const newReport: ListingReport = {
      ...data,
      id: `l-rep-${Date.now().toString().slice(-6)}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    const all = getLocal<ListingReport[]>(KEYS.LISTING_REPORTS, []);
    setLocal(KEYS.LISTING_REPORTS, [newReport, ...all]);
    return newReport;
  }

  // --- Orders API ---
  static async createOrder(orderData: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Promise<Order> {
    const orderId = `GG-ORD-${Math.floor(10000 + Math.random() * 90000)}`;
    const now = new Date().toISOString();
    const newOrder: Order = {
      ...orderData,
      id: orderId,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await setDoc(doc(db, 'orders', orderId), newOrder);
      await updateDoc(doc(db, 'listings', orderData.listingId), { status: 'sold' });
    } catch (e) {
      console.warn('Remote order write error:', e);
    }

    const current = getLocal<Order[]>(KEYS.ORDERS, SEED_ORDERS);
    setLocal(KEYS.ORDERS, [newOrder, ...current]);

    // Mark listing as sold locally
    const listings = getLocal<GamingListing[]>(KEYS.LISTINGS, SEED_LISTINGS);
    const updatedListings = listings.map((l) => (l.id === orderData.listingId ? { ...l, status: 'sold' as const } : l));
    setLocal(KEYS.LISTINGS, updatedListings);

    return newOrder;
  }

  static getOrders(userEmail?: string): Order[] {
    const all = getLocal<Order[]>(KEYS.ORDERS, SEED_ORDERS);
    if (!userEmail) return all;
    const clean = userEmail.trim().toLowerCase();
    if (clean === SUPER_ADMIN_EMAIL.toLowerCase()) return all;
    return all.filter((o) => o.sellerEmail.toLowerCase() === clean || o.customerEmail.toLowerCase() === clean);
  }

  static async getOrderById(orderId: string): Promise<Order | null> {
    const all = getLocal<Order[]>(KEYS.ORDERS, SEED_ORDERS);
    const clean = orderId.trim().toUpperCase();
    return all.find((o) => o.id.toUpperCase() === clean || o.id.toUpperCase().includes(clean)) || null;
  }

  static updateOrderStatus(
    orderId: string,
    orderStatus: OrderStatus,
    paymentStatus?: PaymentStatus,
    notes?: string
  ): Order {
    const all = getLocal<Order[]>(KEYS.ORDERS, SEED_ORDERS);
    const updated = all.map((o) =>
      o.id === orderId
        ? {
            ...o,
            orderStatus,
            paymentStatus: paymentStatus || o.paymentStatus,
            notes: notes !== undefined ? notes : o.notes,
            updatedAt: new Date().toISOString(),
          }
        : o
    );
    setLocal(KEYS.ORDERS, updated);
    return updated.find((o) => o.id === orderId)!;
  }

  // --- Reviews API ---
  static getReviews(): Review[] {
    return getLocal<Review[]>(KEYS.REVIEWS, SEED_REVIEWS);
  }

  static addReview(reviewData: Omit<Review, 'id' | 'date'>): Review {
    const newReview: Review = {
      ...reviewData,
      id: `rev-${Date.now()}`,
      date: 'Just now',
    };
    const current = getLocal<Review[]>(KEYS.REVIEWS, SEED_REVIEWS);
    setLocal(KEYS.REVIEWS, [newReview, ...current]);
    return newReview;
  }
}
