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
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        {/* Max Price Slider */}
        <div>
          <div className="flex items-center justify-between font-bold text-slate-300 mb-1.5">
            <span>Budget Ceiling</span>
            <span className="font-mono text-emerald-400 font-bold">
              ₹{filters.maxPrice.toLocaleString('en-IN')}
            </span>
          </div>
          <input
            type="range"
            min="2000"
            max="60000"
            step="1000"
            value={filters.maxPrice}
            onChange={(e) => onChange({ maxPrice: Number(e.target.value) })}
            className="w-full accent-emerald-500 cursor-pointer"
          />
        </div>

        {/* Sort By */}
        <div>
          <label className="block font-bold text-slate-300 mb-1.5">Sort Listings</label>
          <select
            value={filters.sortBy}
            onChange={(e) => onChange({ sortBy: e.target.value as any })}
            className="w-full rounded-xl border border-slate-800 bg-[#07090f] px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="featured">Featured First</option>
            <option value="recent">Recently Added</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="level-desc">Highest Account Level</option>
          </select>
        </div>

        {/* Filter by Specific Store */}
        <div>
          <label className="block font-bold text-slate-300 mb-1.5">Filter by Store</label>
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

        {/* Verification & Availability Toggles */}
        <div className="flex items-center gap-4 pt-4 sm:pt-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.verifiedOnly}
              onChange={(e) => onChange({ verifiedOnly: e.target.checked })}
              className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-0"
            />
            <span className="font-semibold text-slate-300 flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Verified Stores Only
            </span>
          </label>
        </div>
      </div>
    </div>
  );
};
