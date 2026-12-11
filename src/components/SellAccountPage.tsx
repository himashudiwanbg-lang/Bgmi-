import React, { useState, useRef } from 'react';
import { GameType, GamingListing, UserAccountProfile } from '../types/marketplace.ts';
import { MarketplaceStore } from '../services/marketplaceStore.ts';
import { SupabaseMarketplaceService } from '../services/supabaseMarketplace.ts';
import { SupabaseStorageService } from '../services/supabaseStorage.ts';
import {
  Shield,
  Crosshair,
  Flame,
  Swords,
  Castle,
  Crown,
  Gamepad2,
  Image as ImageIcon,
  CheckCircle,
  AlertTriangle,
  Lock,
  ArrowRight,
  Plus,
  Trash2,
  Sparkles,
  UploadCloud,
  Loader2,
  Clock,
} from 'lucide-react';

interface SellAccountPageProps {
  currentUser: UserAccountProfile | null;
  onOpenAuthModal: () => void;
  onListingCreated: (listing: GamingListing) => void;
  onNavigatePage: (page: string) => void;
}

export const SellAccountPage: React.FC<SellAccountPageProps> = ({
  currentUser,
  onOpenAuthModal,
  onListingCreated,
  onNavigatePage,
}) => {
  const [selectedGame, setSelectedGame] = useState<GameType>('bgmi');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState<number | ''>(9999);
  const [originalPrice, setOriginalPrice] = useState<number | ''>(12999);
  const [description, setDescription] = useState('');
  const [accountAge, setAccountAge] = useState('3 Years');
  const [linkedVia, setLinkedVia] = useState('Google Play unlinked, single Twitter link');

  // Screenshots (track preview URL + Supabase Storage path)
  const [screenshotItems, setScreenshotItems] = useState<{ url: string; storagePath: string }[]>([
    {
      url: '/src/assets/images/glacier_m416_showcase_1796883012021.jpg',
      storagePath: '/src/assets/images/glacier_m416_showcase_1796883012021.jpg',
    },
  ]);
  const [customImageUrl, setCustomImageUrl] = useState('');

  // BGMI Fields
  const [bgmiCharId, setBgmiCharId] = useState('518290142');
  const [bgmiLevel, setBgmiLevel] = useState(78);
  const [bgmiRank, setBgmiRank] = useState('Ace Dominator');
  const [bgmiHighestRank, setBgmiHighestRank] = useState('Conqueror S14');
  const [bgmiMythics, setBgmiMythics] = useState(38);
  const [bgmiOutfits, setBgmiOutfits] = useState(140);
  const [bgmiXSuits, setBgmiXSuits] = useState('Blood Raven 6-Star');
  const [bgmiGlacier, setBgmiGlacier] = useState('Glacier M416 Level 7 MAX');
  const [bgmiGuns, setBgmiGuns] = useState(120);
  const [bgmiVehicles, setBgmiVehicles] = useState(14);
  const [bgmiKd, setBgmiKd] = useState(5.4);
  const [bgmiCollections, setBgmiCollections] = useState('Godzilla AWM, Pharaoh Set');

  // Free Fire Fields
  const [ffLevel, setFfLevel] = useState(74);
  const [ffRank, setFfRank] = useState('Heroic 12 Stars');
  const [ffEvoGuns, setFfEvoGuns] = useState('AK Blue Flame Draco Lv7, MP40 Cobra Lv6');
  const [ffRareBundles, setFfRareBundles] = useState('Sakura Season 1, Hip Hop Season 2');
  const [ffLikes, setFfLikes] = useState(24000);
  const [ffBadges, setFfBadges] = useState('18 Elite Passes Fully Unlocked');
  const [ffCollections, setFfCollections] = useState('Cobra Gloo Wall, Mythic Emotes, Rare Backpacks');

  // Valorant Fields
  const [valLevel, setValLevel] = useState(120);
  const [valRank, setValRank] = useState('Immortal 2 (140 RR)');
  const [valRegion, setValRegion] = useState('Mumbai (AP)');
  const [valKnifeSkins, setValKnifeSkins] = useState('Champions 2023 Butterfly, Reaver Karambit');
  const [valVandalSkins, setValVandalSkins] = useState('Kuronami Vandal, Prime, Araxys');
  const [valPhantomSkins, setValPhantomSkins] = useState('Prime 2.0, Oni');
  const [valRadianite, setValRadianite] = useState(160);
  const [valCollections, setValCollections] = useState('Champions 2021 & 2023 Bundles, Arcane Sheriff');

  // Clash of Clans Fields
  const [cocTh, setCocTh] = useState(16);
  const [cocBh, setCocBh] = useState(10);
  const [cocKing, setCocKing] = useState(90);
  const [cocQueen, setCocQueen] = useState(90);
  const [cocWarden, setCocWarden] = useState(65);
  const [cocRc, setCocRc] = useState(40);
  const [cocGems, setCocGems] = useState(8500);
  const [cocTroops, setCocTroops] = useState('Max Electro Dragon, Max Root Rider, Max Super Barbarians');
  const [cocBaseProgress, setCocBaseProgress] = useState('Max Walls Lv17, Max Monolith & Spell Towers');

  // COD Mobile Fields
  const [codmLevel, setCodmLevel] = useState(300);
  const [codmRank, setCodmRank] = useState('Legendary Top 5000');
  const [codmMythics, setCodmMythics] = useState('M13 Morningstar MAX');
  const [codmLegendaries, setCodmLegendaries] = useState(6);

  // Screenshots Upload & Storage
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Status & Submit
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdListing, setCreatedListing] = useState<GamingListing | null>(null);

  const availablePresets = [
    { label: 'Glacier M416 / Weapon', url: '/src/assets/images/glacier_m416_showcase_1796883012021.jpg' },
    { label: 'Mythic Blood Raven X-Suit', url: '/src/assets/images/xsuit_bloodraven_art_1796883011880.jpg' },
    { label: 'Poseidon Sovereign X-Suit', url: '/src/assets/images/xsuit_poseidon_art_1796883010479.jpg' },
    { label: 'Hypercar / Vehicle Skin', url: '/src/assets/images/supercar_skin_showcase_1796883009995.jpg' },
    { label: 'Esports Arena / Profile', url: '/src/assets/images/hero_bgmi_showcase_1796883008380.jpg' },
  ];

  const handleAddPreset = (url: string) => {
    if (!screenshotItems.some((item) => item.url === url)) {
      setScreenshotItems([...screenshotItems, { url, storagePath: url }]);
    }
  };

  const handleAddCustomUrl = () => {
    setUploadError(null);
    const trimmed = customImageUrl.trim();
    if (!trimmed) return;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setUploadError('Invalid image URL: only https:// or http:// image links are allowed.');
        return;
      }
    } catch {
      setUploadError('Please enter a valid https:// image URL.');
      return;
    }
    if (!screenshotItems.some((item) => item.url === trimmed)) {
      setScreenshotItems([...screenshotItems, { url: trimmed, storagePath: trimmed }]);
      setCustomImageUrl('');
    }
  };

  const handleRemoveScreenshot = (index: number) => {
    setScreenshotItems(screenshotItems.filter((_, i) => i !== index));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (!currentUser) {
      onOpenAuthModal();
      return;
    }

    setIsUploadingImage(true);
    setUploadError(null);

    const uploadedItems: { url: string; storagePath: string }[] = [];
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const res = await SupabaseStorageService.uploadListingImage(file, currentUser.uid);
        if (res.url) {
          uploadedItems.push({
            url: res.url,
            storagePath: res.isMock ? res.url : res.path,
          });
        }
      }
      setScreenshotItems((prev) => [...prev, ...uploadedItems]);
    } catch (err: any) {
      setUploadError(err.message || 'Image upload failed. Allowed formats: JPG, PNG, WEBP (Max 5MB).');
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const containsSensitiveCredentials = (text: string): boolean => {
    const sensitivePattern =
      /\b(password\s*[:=]|pass\s*[:=]|otp\s*[:=]?\s*\d{4,8}|recovery\s*code|backup\s*code|2fa\s*code|secret\s*key)\b/i;
    return sensitivePattern.test(text);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!currentUser) {
      onOpenAuthModal();
      return;
    }

    if (!title.trim() || !price || Number(price) < 100) {
      setSubmitError('Please enter a valid account title and asking price (minimum ₹100).');
      return;
    }

    const combinedText = `${title} ${description} ${linkedVia}`;
    if (containsSensitiveCredentials(combinedText)) {
      setSubmitError(
        'Security Alert: Never include account passwords, OTPs, 2FA codes, or recovery codes in a listing.'
      );
      return;
    }

    setIsSubmitting(true);

    const gameNames: Record<GameType, string> = {
      bgmi: 'BGMI',
      freefire: 'Free Fire MAX',
      valorant: 'Valorant',
      clashofclans: 'Clash of Clans',
      codm: 'Call of Duty Mobile',
      pubg: 'PUBG Mobile',
      other: 'Other Games',
    };

    const finalScreenshots =
      screenshotItems.length > 0
        ? screenshotItems.map((item) => item.url)
        : ['/src/assets/images/glacier_m416_showcase_1796883012021.jpg'];
    const finalStoragePaths =
      screenshotItems.length > 0
        ? screenshotItems.map((item) => item.storagePath)
        : ['/src/assets/images/glacier_m416_showcase_1796883012021.jpg'];

    const newListingPayload: any = {
      game: selectedGame,
      gameTitle: gameNames[selectedGame],
      title: title.trim(),
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      description: description.trim() || `Verified ${gameNames[selectedGame]} account listed on GAMING STORE.`,
      screenshots: finalScreenshots,
      accountAge,
      status: 'pending_approval',
      isFeatured: false,
      isVerified: currentUser.verified,
      tags: [gameNames[selectedGame], 'Verified ID'],
      linkedVia,
      sellerId: currentUser.uid,
      sellerEmail: currentUser.email,
      sellerName: currentUser.storeName || currentUser.name,
      sellerVerified: currentUser.verificationBadge,
      sellerRating: currentUser.rating || 5.0,
      sellerCompletedDeals: currentUser.totalSales || 0,
    };

    // Attach game specific attributes
    if (selectedGame === 'bgmi' || selectedGame === 'pubg') {
      newListingPayload.bgmi = {
        characterId: bgmiCharId,
        accountLevel: Number(bgmiLevel),
        currentRank: bgmiRank,
        highestRank: bgmiHighestRank,
        mythicOutfits: Number(bgmiMythics),
        totalOutfits: Number(bgmiOutfits),
        xSuits: bgmiXSuits,
        glacierM416: bgmiGlacier,
        gunSkins: Number(bgmiGuns),
        vehicleSkins: Number(bgmiVehicles),
        kdRatio: Number(bgmiKd),
        popularCollections: bgmiCollections,
      };
    } else if (selectedGame === 'freefire') {
      newListingPayload.freefire = {
        accountLevel: Number(ffLevel),
        rank: ffRank,
        evoGuns: ffEvoGuns,
        rareBundles: ffRareBundles,
        likesCount: Number(ffLikes),
        badges: ffBadges,
        collections: ffCollections,
      };
    } else if (selectedGame === 'valorant') {
      newListingPayload.valorant = {
        accountLevel: Number(valLevel),
        rank: valRank,
        serverRegion: valRegion,
        knifeSkins: valKnifeSkins,
        vandalSkins: valVandalSkins,
        phantomSkins: valPhantomSkins,
        radiaitePoints: Number(valRadianite),
        valorantPoints: 0,
        collections: valCollections,
      };
    } else if (selectedGame === 'clashofclans') {
      newListingPayload.clash = {
        townHallLevel: Number(cocTh),
        builderHallLevel: Number(cocBh),
        barbarianKingLevel: Number(cocKing),
        archerQueenLevel: Number(cocQueen),
        grandWardenLevel: Number(cocWarden),
        royalChampionLevel: Number(cocRc),
        gems: Number(cocGems),
        nameChangeAvailable: true,
        scIdLinked: true,
        troopLevels: cocTroops,
        baseProgress: cocBaseProgress,
      };
    } else if (selectedGame === 'codm') {
      newListingPayload.codm = {
        accountLevel: Number(codmLevel),
        multiplayerRank: codmRank,
        battleRoyaleRank: 'Legendary',
        mythicWeapons: codmMythics,
        legendaryWeapons: Number(codmLegendaries),
        characterSkins: 'Ghost, Nikto',
      };
    }

    try {
      const created = await SupabaseMarketplaceService.createListing(newListingPayload, finalStoragePaths);
      setCreatedListing(created);
      onListingCreated(created);
    } catch (err: any) {
      setSubmitError(err?.message || 'Unable to submit listing right now. Please sign in and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const gamesList: { id: GameType; name: string; icon: any; color: string }[] = [
    { id: 'bgmi', name: 'BGMI', icon: Crosshair, color: 'text-emerald-400' },
    { id: 'freefire', name: 'Free Fire MAX', icon: Flame, color: 'text-amber-400' },
    { id: 'valorant', name: 'Valorant', icon: Swords, color: 'text-rose-400' },
    { id: 'clashofclans', name: 'Clash of Clans', icon: Castle, color: 'text-cyan-400' },
    { id: 'codm', name: 'COD Mobile', icon: Crown, color: 'text-purple-400' },
    { id: 'pubg', name: 'PUBG Mobile', icon: Gamepad2, color: 'text-blue-400' },
  ];

  if (!currentUser) {
    return (
      <div className="py-20 px-4 text-center max-w-md mx-auto space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
          <Lock className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-black text-white">Sign In to Sell Your Gaming Account</h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          You must be logged in to create account listings, chat with prospective buyers, and receive offer notifications.
        </p>
        <button
          onClick={onOpenAuthModal}
          className="w-full rounded-xl bg-emerald-500 py-3 text-xs font-bold text-black hover:bg-emerald-400 transition-colors cursor-pointer"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl py-10 px-4 sm:px-6 space-y-8 animate-in fade-in">
      {/* Title Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">
          <Shield className="h-4 w-4" />
          <span>VERIFIED SELLER PORTAL</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-white">Sell Your Gaming Account</h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Reach thousands of genuine Indian gaming buyers with 100% middleman escrow protection.
        </p>
      </div>

      {createdListing ? (
        /* Submission Success Screen */
        <div className="rounded-2xl border border-emerald-500/40 bg-[#090e15] p-6 sm:p-8 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)]">
            <CheckCircle className="h-10 w-10" />
          </div>

          <div>
            <h2 className="text-2xl font-black text-white">Account Listing Submitted!</h2>
            <p className="mt-1 text-xs text-slate-300">
              Listing Reference ID: <strong className="font-mono text-emerald-400">{createdListing.id}</strong>
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#06070a] p-4 text-xs text-left max-w-lg mx-auto space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-400">Status:</span>
              <span className="font-bold text-amber-400 uppercase tracking-wider">
                {createdListing.status.replace('_', ' ')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Game:</span>
              <span className="font-bold text-white">{createdListing.gameTitle}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Asking Price:</span>
              <span className="font-mono font-bold text-emerald-400">₹{createdListing.price.toLocaleString('en-IN')}</span>
            </div>
            <p className="pt-2 text-[11px] text-slate-500 border-t border-slate-800">
              Our moderation team reviews listings within 1-2 hours to ensure clean credentials and prevent fraud.
              Once approved, your listing will be visible to all buyers on GAMING STORE.
            </p>
          </div>

          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={() => {
                setCreatedListing(null);
                setTitle('');
              }}
              className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              List Another Account
            </button>
            <button
              onClick={() => onNavigatePage('dashboard')}
              className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-black hover:bg-emerald-400"
            >
              Go to My Dashboard
            </button>
          </div>
        </div>
      ) : (
        /* Create Listing Multi-Step Form */
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* STEP 1: SELECT GAME */}
          <div className="rounded-2xl border border-slate-800 bg-[#0b0d14] p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white">Step 1: Select Game Category</h2>
              <span className="text-xs text-emerald-400 font-mono">Dynamic Form</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {gamesList.map((g) => {
                const Icon = g.icon;
                const isSelected = selectedGame === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGame(g.id)}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all cursor-pointer ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-950/20 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                        : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                    }`}
                  >
                    <Icon className={`h-6 w-6 mb-1.5 ${isSelected ? 'text-emerald-400' : 'text-slate-400'}`} />
                    <span className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-slate-400'}`}>
                      {g.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* STEP 2: GAME-SPECIFIC ATTRIBUTES */}
          <div className="rounded-2xl border border-slate-800 bg-[#0b0d14] p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Step 2: Enter {selectedGame.toUpperCase()} Account Details
            </h2>

            {/* BGMI Specific Attributes */}
            {(selectedGame === 'bgmi' || selectedGame === 'pubg') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Character ID / UID *</label>
                  <input
                    type="text"
                    required
                    value={bgmiCharId}
                    onChange={(e) => setBgmiCharId(e.target.value)}
                    placeholder="e.g. 518392104"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Account Level (1-100)</label>
                  <input
                    type="number"
                    value={bgmiLevel}
                    onChange={(e) => setBgmiLevel(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Current Season Rank</label>
                  <input
                    type="text"
                    value={bgmiRank}
                    onChange={(e) => setBgmiRank(e.target.value)}
                    placeholder="e.g. Ace Dominator, Crown"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Highest Lifetime Rank</label>
                  <input
                    type="text"
                    value={bgmiHighestRank}
                    onChange={(e) => setBgmiHighestRank(e.target.value)}
                    placeholder="e.g. Conqueror Season 14"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Glacier M416 Details</label>
                  <input
                    type="text"
                    value={bgmiGlacier}
                    onChange={(e) => setBgmiGlacier(e.target.value)}
                    placeholder="e.g. Level 7 MAX or None"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">X-Suit Details</label>
                  <input
                    type="text"
                    value={bgmiXSuits}
                    onChange={(e) => setBgmiXSuits(e.target.value)}
                    placeholder="e.g. Blood Raven 6★, Poseidon"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Mythic Outfits Count</label>
                  <input
                    type="number"
                    value={bgmiMythics}
                    onChange={(e) => setBgmiMythics(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Total Gun Skins</label>
                  <input
                    type="number"
                    value={bgmiGuns}
                    onChange={(e) => setBgmiGuns(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Total Outfits</label>
                  <input
                    type="number"
                    value={bgmiOutfits}
                    onChange={(e) => setBgmiOutfits(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Vehicle Skins Count</label>
                  <input
                    type="number"
                    value={bgmiVehicles}
                    onChange={(e) => setBgmiVehicles(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Rank K/D Ratio</label>
                  <input
                    type="number"
                    step="0.01"
                    value={bgmiKd}
                    onChange={(e) => setBgmiKd(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-slate-400 mb-1">Collections &amp; Rare Sets</label>
                  <input
                    type="text"
                    value={bgmiCollections}
                    onChange={(e) => setBgmiCollections(e.target.value)}
                    placeholder="e.g. Godzilla AWM, Pharaoh Set, Lamborghini, Fool M416"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
              </div>
            )}

            {/* Free Fire Specific Attributes */}
            {selectedGame === 'freefire' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Account Level</label>
                  <input
                    type="number"
                    value={ffLevel}
                    onChange={(e) => setFfLevel(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Current Rank</label>
                  <input
                    type="text"
                    value={ffRank}
                    onChange={(e) => setFfRank(e.target.value)}
                    placeholder="e.g. Grandmaster / Heroic"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Evo Guns Upgrades</label>
                  <input
                    type="text"
                    value={ffEvoGuns}
                    onChange={(e) => setFfEvoGuns(e.target.value)}
                    placeholder="e.g. Draco AK Lv7, Cobra MP40"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Rare Bundles</label>
                  <input
                    type="text"
                    value={ffRareBundles}
                    onChange={(e) => setFfRareBundles(e.target.value)}
                    placeholder="e.g. Sakura Season 1, Hip Hop S2"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Profile Likes Count</label>
                  <input
                    type="number"
                    value={ffLikes}
                    onChange={(e) => setFfLikes(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Elite Pass Badges</label>
                  <input
                    type="text"
                    value={ffBadges}
                    onChange={(e) => setFfBadges(e.target.value)}
                    placeholder="e.g. S1 to S20 unlocked"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-slate-400 mb-1">Collections (Gloo Walls, Emotes, Backpacks)</label>
                  <input
                    type="text"
                    value={ffCollections}
                    onChange={(e) => setFfCollections(e.target.value)}
                    placeholder="e.g. Cobra Gloo Wall, Pirate Flag Emote, Mythic Backpacks"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
              </div>
            )}

            {/* Valorant Specific Attributes */}
            {selectedGame === 'valorant' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Account Level</label>
                  <input
                    type="number"
                    value={valLevel}
                    onChange={(e) => setValLevel(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Current Act Rank</label>
                  <input
                    type="text"
                    value={valRank}
                    onChange={(e) => setValRank(e.target.value)}
                    placeholder="e.g. Immortal 3, Radiant, Ascendant"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Server Region</label>
                  <input
                    type="text"
                    value={valRegion}
                    onChange={(e) => setValRegion(e.target.value)}
                    placeholder="e.g. Mumbai (AP), Singapore"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Knife Skins</label>
                  <input
                    type="text"
                    value={valKnifeSkins}
                    onChange={(e) => setValKnifeSkins(e.target.value)}
                    placeholder="e.g. Champions 2023 Butterfly, Reaver"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Vandal &amp; Phantom Skins</label>
                  <input
                    type="text"
                    value={valVandalSkins}
                    onChange={(e) => setValVandalSkins(e.target.value)}
                    placeholder="e.g. Kuronami, Prime, Araxys, Oni"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Available Radianite Points</label>
                  <input
                    type="number"
                    value={valRadianite}
                    onChange={(e) => setValRadianite(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-slate-400 mb-1">Skin Collections &amp; Exclusive Bundles</label>
                  <input
                    type="text"
                    value={valCollections}
                    onChange={(e) => setValCollections(e.target.value)}
                    placeholder="e.g. Champions 2021 &amp; 2023, Arcane Bundle, Ignite Fan"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
              </div>
            )}

            {/* Clash of Clans Specific Attributes */}
            {selectedGame === 'clashofclans' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Town Hall Level (TH)</label>
                  <input
                    type="number"
                    min={9}
                    max={17}
                    value={cocTh}
                    onChange={(e) => setCocTh(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Builder Hall Level</label>
                  <input
                    type="number"
                    min={4}
                    max={10}
                    value={cocBh}
                    onChange={(e) => setCocBh(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Hero Levels (BK / AQ / GW / RC)</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    <input
                      type="number"
                      placeholder="BK"
                      value={cocKing}
                      onChange={(e) => setCocKing(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-2 text-white font-mono text-center"
                    />
                    <input
                      type="number"
                      placeholder="AQ"
                      value={cocQueen}
                      onChange={(e) => setCocQueen(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-2 text-white font-mono text-center"
                    />
                    <input
                      type="number"
                      placeholder="GW"
                      value={cocWarden}
                      onChange={(e) => setCocWarden(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-2 text-white font-mono text-center"
                    />
                    <input
                      type="number"
                      placeholder="RC"
                      value={cocRc}
                      onChange={(e) => setCocRc(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-2 text-white font-mono text-center"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Gems Available</label>
                  <input
                    type="number"
                    value={cocGems}
                    onChange={(e) => setCocGems(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-slate-400 mb-1">Troop Levels &amp; Max Lab Upgrades</label>
                  <input
                    type="text"
                    value={cocTroops}
                    onChange={(e) => setCocTroops(e.target.value)}
                    placeholder="e.g. Max Electro Dragon, Max Root Rider, Max Bowlers"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-slate-400 mb-1">Base Progress (Walls, Defenses)</label>
                  <input
                    type="text"
                    value={cocBaseProgress}
                    onChange={(e) => setCocBaseProgress(e.target.value)}
                    placeholder="e.g. Max Walls Lv17, Max Monolith &amp; Spell Towers"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
              </div>
            )}

            {/* COD Mobile Specific Attributes */}
            {selectedGame === 'codm' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Account Level (1-350)</label>
                  <input
                    type="number"
                    value={codmLevel}
                    onChange={(e) => setCodmLevel(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Multiplayer Rank</label>
                  <input
                    type="text"
                    value={codmRank}
                    onChange={(e) => setCodmRank(e.target.value)}
                    placeholder="e.g. Legendary (Top 5000)"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Mythic Weapons</label>
                  <input
                    type="text"
                    value={codmMythics}
                    onChange={(e) => setCodmMythics(e.target.value)}
                    placeholder="e.g. M13 Morningstar Max"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
              </div>
            )}
          </div>

          {/* STEP 3: LISTING TITLE, PRICE, DESCRIPTION */}
          <div className="rounded-2xl border border-slate-800 bg-[#0b0d14] p-5 sm:p-6 space-y-4 text-xs">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Step 3: Title, Asking Price &amp; Overview
            </h2>

            <div>
              <label className="block text-slate-400 mb-1">Listing Headline Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Near MAX TH16 + 95/95 Heroes OR Glacier M416 Lv7 + Blood Raven"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-white font-bold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-slate-400 mb-1">Asking Price (₹ INR) *</label>
                <input
                  type="number"
                  required
                  min={100}
                  value={price}
                  onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="e.g. 14999"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono font-bold text-sm"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Original Valuation (Optional strike-through)</label>
                <input
                  type="number"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="e.g. 19999"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Account Age / History</label>
                <input
                  type="text"
                  value={accountAge}
                  onChange={(e) => setAccountAge(e.target.value)}
                  placeholder="e.g. 3 Years, 18 Months"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Linked Logins &amp; Handover Method</label>
              <input
                type="text"
                value={linkedVia}
                onChange={(e) => setLinkedVia(e.target.value)}
                placeholder="e.g. Single Twitter link (Google unlinked), Supercell ID change to buyer email"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Account Description &amp; Verification Details</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide details about skins, rank history, achievements, and guarantees..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
              />
            </div>
          </div>

          {/* STEP 4: SCREENSHOTS & IMAGE GALLERY */}
          <div className="rounded-2xl border border-slate-800 bg-[#0b0d14] p-5 sm:p-6 space-y-4 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-white">
                  Step 4: Account Proof Screenshots
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Upload genuine account screenshots showcasing your inventory, rank, and collection.
                </p>
              </div>
              <span className="text-slate-400 font-mono self-start sm:self-auto">{screenshotItems.length} Images Attached</span>
            </div>

            {/* Upload Error Banner */}
            {uploadError && (
              <div className="rounded-xl border border-rose-900/50 bg-rose-950/40 p-3 text-xs text-rose-300 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* Real File Upload Zone */}
            <div className="border border-dashed border-emerald-500/40 rounded-xl bg-emerald-950/10 p-5 text-center">
              <input
                type="file"
                ref={fileInputRef}
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileUpload}
                className="hidden"
                id="listing-screenshots-upload"
              />
              <label
                htmlFor="listing-screenshots-upload"
                className="inline-flex flex-col items-center justify-center cursor-pointer group"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 group-hover:bg-emerald-500/20 group-hover:scale-105 transition-all mb-2">
                  {isUploadingImage ? (
                    <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
                  ) : (
                    <UploadCloud className="h-6 w-6" />
                  )}
                </div>
                <span className="font-bold text-white text-xs group-hover:text-emerald-400 transition-colors">
                  {isUploadingImage ? 'Uploading to Supabase Storage...' : 'Click to Upload Account Screenshots'}
                </span>
                <span className="text-[11px] text-slate-400 mt-1">
                  Supports multiple images · PNG, JPG, WEBP (Max 5MB each)
                </span>
              </label>
            </div>

            {/* Current Screenshots Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {screenshotItems.map((s, idx) => (
                <div key={idx} className="relative aspect-[16/10] rounded-xl overflow-hidden border border-slate-700 group bg-black">
                  <img src={s.url} alt={`Proof ${idx + 1}`} className="h-full w-full object-cover" />
                  {idx === 0 && (
                    <span className="absolute bottom-1.5 left-1.5 rounded bg-emerald-500/90 px-1.5 py-0.5 text-[9px] font-black text-black">
                      ★ COVER
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveScreenshot(idx)}
                    className="absolute top-1.5 right-1.5 rounded-full bg-rose-600/90 p-1 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="Remove"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            {/* Quick Presets Picker */}
            <div className="pt-2 border-t border-slate-800/80 space-y-2">
              <span className="text-slate-400 font-semibold block">Or select High-Res Gaming Proof Renders for Testing:</span>
              <div className="flex flex-wrap gap-2">
                {availablePresets.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleAddPreset(p.url)}
                    className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:border-emerald-500 hover:text-white transition-colors cursor-pointer"
                  >
                    <Plus className="h-3 w-3 text-emerald-400" />
                    <span>{p.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom URL Input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                placeholder="Or paste screenshot image URL (/src/assets/images/...)"
                className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleAddCustomUrl}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                Attach
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 pt-1">
              <Shield className="h-3.5 w-3.5 text-emerald-400" />
              <span>Storage Security: Images stored in private user folder. Executable files strictly blocked.</span>
            </div>
          </div>

          {/* CRITICAL SAFETY DISCLAIMER */}
          <div className="rounded-xl border border-amber-950/50 bg-amber-950/10 p-4 text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-amber-400">
              <AlertTriangle className="h-4 w-4" />
              <span>Mandatory Seller Compliance &amp; Security Warning</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              NEVER enter passwords, 2FA codes, or recovery OTPs in this form. Passwords are only handed over directly
              to the buyer on verified escrow coordination. All trades must respect game publisher transfer policies.
            </p>
          </div>

          {submitError && (
            <div className="rounded-xl border border-rose-500/50 bg-rose-950/40 p-4 text-xs text-rose-200 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting || isUploadingImage}
            className="w-full rounded-xl bg-emerald-500 py-3.5 text-sm font-black text-black hover:bg-emerald-400 transition-all shadow-[0_0_20px_rgba(16,185,129,0.35)] cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <span>{isSubmitting ? 'Publishing Listing...' : 'Submit Account for Verification & Sale'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
};
