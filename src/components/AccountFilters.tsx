import React from 'react';
import { GameType, MultiGameFilterState } from '../types/marketplace.ts';
import { SlidersHorizontal, RotateCcw, ShieldCheck, Crosshair, Flame, Swords, Castle, Crown, Gamepad2 } from 'lucide-react';

interface AccountFiltersProps {
  filters: MultiGameFilterState;
  onChange: (updated: Partial<MultiGameFilterState>) => void;
  onReset: () => void;
  totalResults: number;
  availableSellers?: { email: string; name: string }[];
}

export const AccountFilters: React.FC<AccountFiltersProps> = ({
  filters,
  onChange,
  onReset,
  totalResults,
  availableSellers = [],
}) => {
  const games: { id: GameType | 'all'; label: string; icon?: any }[] = [
    { id: 'all', label: 'All Games' },
    { id: 'bgmi', label: 'BGMI', icon: Crosshair },
    { id: 'freefire', label: 'Free Fire MAX', icon: Flame },
    { id: 'valorant', label: 'Valorant', icon: Swords },
    { id: 'clashofclans', label: 'Clash of Clans', icon: Castle },
    { id: 'codm', label: 'COD Mobile', icon: Crown },
    { id: 'pubg', label: 'PUBG Mobile', icon: Gamepad2 },
  ];

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0c0e16] p-4 sm:p-5 shadow-xl">
      {/* Game Selector Horizontal Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {games.map((g) => {
            const Icon = g.icon;
            const isSelected = filters.game === g.id;
            return (
              <button
                key={g.id}
                onClick={() => onChange({ game: g.id })}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-black shadow-md shadow-emerald-500/20'
                    : 'bg-slate-900/90 text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-white'
                }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5" />}
                <span>{g.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-slate-400">
            <span className="font-black text-emerald-400">{totalResults}</span> Verified Accounts
          </span>
          <button
            onClick={onReset}
            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-slate-400 hover:text-emerald-400 hover:bg-slate-900 border border-transparent hover:border-slate-800 transition-colors cursor-pointer"
            title="Reset filters"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Detail Filters Grid */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 text-xs">
        {/* Search by Title / ID */}
        <div className="sm:col-span-2 lg:col-span-1 xl:col-span-2">
          <label className="block font-bold text-slate-300 mb-1">Search Account / Skin</label>
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder="Search Glacier, Sakura, Kuronami, Conqueror..."
            className="w-full rounded-xl border border-slate-800 bg-[#07090f] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        {/* Min & Max Price Inputs */}
        <div>
          <label className="block font-bold text-slate-300 mb-1">
            Price Range (₹)
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              placeholder="Min"
              min={0}
              step={500}
              value={filters.minPrice === 0 ? '' : filters.minPrice}
              onChange={(e) => onChange({ minPrice: e.target.value === '' ? 0 : Number(e.target.value) })}
              className="w-1/2 rounded-xl border border-slate-800 bg-[#07090f] px-2.5 py-2 text-xs text-white font-mono placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <span className="text-slate-500">-</span>
            <input
              type="number"
              placeholder="Max"
              min={1000}
              step={1000}
              value={filters.maxPrice}
              onChange={(e) => onChange({ maxPrice: Number(e.target.value) })}
              className="w-1/2 rounded-xl border border-slate-800 bg-[#07090f] px-2.5 py-2 text-xs text-white font-mono placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Rank Filter */}
        <div>
          <label className="block font-bold text-slate-300 mb-1">Competitive Rank</label>
          <select
            value={filters.rank}
            onChange={(e) => onChange({ rank: e.target.value })}
            className="w-full rounded-xl border border-slate-800 bg-[#07090f] px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="All">All Ranks</option>
            <option value="Conqueror">Conqueror / Grandmaster</option>
            <option value="Ace Dominator">Ace Dominator / Ace</option>
            <option value="Immortal">Immortal / Radiant</option>
            <option value="Heroic">Heroic (Free Fire)</option>
            <option value="TH16">Town Hall 16 / 15</option>
            <option value="Legendary">Legendary (COD Mobile)</option>
          </select>
        </div>

        {/* Min Level Filter */}
        <div>
          <label className="block font-bold text-slate-300 mb-1">Min Level</label>
          <select
            value={filters.minLevel}
            onChange={(e) => onChange({ minLevel: Number(e.target.value) })}
            className="w-full rounded-xl border border-slate-800 bg-[#07090f] px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value={0}>Any Level</option>
            <option value={50}>Level 50+</option>
            <option value={65}>Level 65+</option>
            <option value={75}>Level 75+</option>
            <option value={80}>Level 80+ (OG)</option>
          </select>
        </div>

        {/* Rare Skin / Collection Filter */}
        <div>
          <label className="block font-bold text-slate-300 mb-1">Rare Skins &amp; Outfits</label>
          <select
            value={filters.rareSkin || 'all'}
            onChange={(e) => onChange({ rareSkin: e.target.value })}
            className="w-full rounded-xl border border-slate-800 bg-[#07090f] px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All Skins / Items</option>
            <option value="Glacier">Glacier M416</option>
            <option value="X-Suit">X-Suit (Blood Raven / Poseidon)</option>
            <option value="Sakura">Sakura / Hip Hop Bundle</option>
            <option value="Evo Gun">Evo Guns (Draco / Cobra)</option>
            <option value="Kuronami">Kuronami / Prime Vandal</option>
            <option value="Champions">Champions Butterfly / Karambit</option>
            <option value="Max">Max Heroes / Defenses (CoC)</option>
          </select>
        </div>

        {/* Sort Listings */}
        <div>
          <label className="block font-bold text-slate-300 mb-1">Sort By</label>
          <select
            value={filters.sortBy}
            onChange={(e) => onChange({ sortBy: e.target.value as any })}
            className="w-full rounded-xl border border-slate-800 bg-[#07090f] px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="recent">Newest (Recently Added)</option>
            <option value="price-asc">Price: Lowest First</option>
            <option value="price-desc">Price: Highest First</option>
            <option value="featured">Featured First</option>
            <option value="level-desc">Highest Account Level</option>
          </select>
        </div>

        {/* Filter by Specific Store */}
        <div className="sm:col-span-2 lg:col-span-1 xl:col-span-3">
          <label className="block font-bold text-slate-300 mb-1">Seller Store</label>
          <select
            value={filters.sellerFilter || 'all'}
            onChange={(e) => onChange({ sellerFilter: e.target.value })}
            className="w-full rounded-xl border border-slate-800 bg-[#07090f] px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All Verified Stores (Marketplace)</option>
            {availableSellers.map((s) => (
              <option key={s.email} value={s.email}>
                {s.name} ({s.email.split('@')[0]})
              </option>
            ))}
          </select>
        </div>

        {/* Verification Toggle */}
        <div className="sm:col-span-2 lg:col-span-1 xl:col-span-3 flex items-center justify-end pt-2 sm:pt-6">
          <label className="flex items-center gap-2 cursor-pointer bg-slate-900/60 border border-slate-800 px-3 py-2 rounded-xl">
            <input
              type="checkbox"
              checked={filters.verifiedOnly}
              onChange={(e) => onChange({ verifiedOnly: e.target.checked })}
              className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-0"
            />
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Verified Stores Only</span>
            </span>
          </label>
        </div>
      </div>
    </div>
  );
};
