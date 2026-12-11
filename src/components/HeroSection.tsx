import React from 'react';
import { GameType } from '../types/marketplace.ts';
import {
  ShieldCheck,
  Search,
  ArrowRight,
  Flame,
  Swords,
  Castle,
  Crown,
  Crosshair,
  Lock,
  PlusCircle,
  AlertTriangle,
} from 'lucide-react';

interface HeroSectionProps {
  onSearch: (q: string) => void;
  searchQuery: string;
  onSelectGame: (game: GameType | 'all') => void;
  activeGame: GameType | 'all';
  totalListingsCount: number;
  onNavigatePage: (page: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onSearch,
  searchQuery,
  onSelectGame,
  activeGame,
  totalListingsCount,
  onNavigatePage,
}) => {
  const gameHighlights: { id: GameType; name: string; tag: string; icon: any; count: string; color: string }[] = [
    {
      id: 'bgmi',
      name: 'BGMI',
      tag: 'Glacier M416 & X-Suits',
      icon: Crosshair,
      count: '60+ IDs',
      color: 'border-emerald-500/40 hover:border-emerald-400 bg-emerald-950/20',
    },
    {
      id: 'freefire',
      name: 'Free Fire MAX',
      tag: 'Sakura & Evo Guns',
      icon: Flame,
      count: '45+ IDs',
      color: 'border-orange-500/40 hover:border-orange-400 bg-orange-950/20',
    },
    {
      id: 'valorant',
      name: 'Valorant',
      tag: 'Immortal & Champions',
      icon: Swords,
      count: '30+ IDs',
      color: 'border-rose-500/40 hover:border-rose-400 bg-rose-950/20',
    },
    {
      id: 'clashofclans',
      name: 'Clash of Clans',
      tag: 'TH16 Max Heroes',
      icon: Castle,
      count: '25+ IDs',
      color: 'border-amber-500/40 hover:border-amber-400 bg-amber-950/20',
    },
    {
      id: 'codm',
      name: 'COD Mobile',
      tag: 'Mythic M13 & Ghost',
      icon: Crown,
      count: '20+ IDs',
      color: 'border-purple-500/40 hover:border-purple-400 bg-purple-950/20',
    },
  ];

  return (
    <section className="relative overflow-hidden border-b border-emerald-950/40 bg-[#06070a]">
      {/* Background Graphic Scrim */}
      <div className="absolute inset-0 pointer-events-none z-0 opacity-20">
        <img
          src="/src/assets/images/hero_bgmi_showcase_1796883008380.jpg"
          alt="Gaming Marketplace Arena"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center filter saturate-150"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06070a] via-[#06070a]/80 to-[#06070a]/40" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#06070a] via-transparent to-[#06070a]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
        <div className="max-w-3xl">
          {/* Trust Banner Badge */}
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            <span>INDIA&apos;S #1 GAMING STORE</span>
            <span className="text-emerald-700">·</span>
            <span className="text-slate-300 font-mono">{totalListingsCount} Live Verified Listings</span>
          </div>

          {/* Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight">
            BUY &amp; SELL <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">
              GAMING ACCOUNTS
            </span>
          </h1>

          <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            The Ultimate Gaming Store for verified accounts. Discover rare collections, Glacier M416, Sakura S1 Bundles,
            Immortal Valorant ranks, and connect with verified gaming sellers backed by 100% Escrow Protection.
          </p>

          {/* Action Buttons */}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => {
                onNavigatePage('browse');
                document.getElementById('marketplace-listings')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-3.5 text-sm font-black text-black shadow-lg shadow-emerald-500/20 hover:from-emerald-400 hover:to-emerald-500 transition-all cursor-pointer"
            >
              <span>Explore Accounts</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              onClick={() => onNavigatePage('sell')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-6 py-3.5 text-sm font-bold text-white hover:bg-slate-800 hover:border-slate-600 transition-all cursor-pointer"
            >
              <PlusCircle className="h-4 w-4 text-emerald-400" />
              <span>Sell Your Account</span>
            </button>

            <button
              onClick={() => onNavigatePage('scammer_wall')}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-900/60 bg-rose-950/30 px-4 py-3.5 text-xs font-bold text-rose-300 hover:bg-rose-950/60 transition-all cursor-pointer"
            >
              <AlertTriangle className="h-4 w-4 text-rose-400" />
              <span>Check Scammer Wall</span>
            </button>
          </div>

          {/* Quick Search */}
          <div className="mt-7 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearch(e.target.value)}
                placeholder="Search Glacier M416, Sakura, Immortal, TH16, or UID..."
                className="w-full rounded-xl border border-slate-800 bg-[#0c0e16]/95 py-3 pl-11 pr-4 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Game Categories Cards Grid */}
        <div className="mt-12">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center justify-between">
            <span>Browse by Game Category</span>
            <span className="text-emerald-400 font-mono text-[11px]">Instant Middleman Transfer</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {gameHighlights.map((game) => {
              const Icon = game.icon;
              const isSelected = activeGame === game.id;
              return (
                <div
                  key={game.id}
                  onClick={() => {
                    onSelectGame(game.id);
                    document.getElementById('marketplace-listings')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`group relative flex flex-col justify-between rounded-xl border p-3.5 sm:p-4 transition-all cursor-pointer ${
                    isSelected ? 'border-emerald-500 bg-emerald-950/40 shadow-lg shadow-emerald-500/20' : game.color
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/40 text-slate-200 group-hover:text-white transition-colors">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">{game.count}</span>
                  </div>

                  <div>
                    <h4 className="text-sm font-black text-white group-hover:text-emerald-300 transition-colors">
                      {game.name}
                    </h4>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{game.tag}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
