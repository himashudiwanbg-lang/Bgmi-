import React, { useState, useRef, useEffect } from 'react';
import { GameType, UserAccountProfile } from '../types/marketplace.ts';
import {
  Shield,
  Search,
  PlusCircle,
  Menu,
  X,
  ChevronDown,
  Gamepad2,
  AlertTriangle,
  User,
  Heart,
  MessageSquare,
  Package,
  Layers,
  LogOut,
  Flame,
  Lock,
  Tag,
  Crosshair,
  Swords,
  Castle,
  Crown,
  Bell,
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase.ts';

interface NavbarProps {
  currentUser: UserAccountProfile;
  activeGame: GameType | 'all';
  onSelectGame: (game: GameType | 'all') => void;
  onNavigatePage: (page: string) => void;
  currentPage: string;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onOpenAuthModal: () => void;
  onLogout: () => void;
  unreadChatCount: number;
  unreadNotificationCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  activeGame,
  onSelectGame,
  onNavigatePage,
  currentPage,
  searchQuery,
  onSearchChange,
  onOpenAuthModal,
  onLogout,
  unreadChatCount,
  unreadNotificationCount = 0,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [gamesDropdownOpen, setGamesDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setGamesDropdownOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const gamesList: { id: GameType; name: string; tag: string; icon: any }[] = [
    { id: 'bgmi', name: 'BGMI (Battlegrounds Mobile)', tag: 'Glacier & X-Suits', icon: Crosshair },
    { id: 'freefire', name: 'Free Fire MAX', tag: 'Sakura & Evo Guns', icon: Flame },
    { id: 'valorant', name: 'Valorant', tag: 'Immortal & Champions', icon: Swords },
    { id: 'clashofclans', name: 'Clash of Clans', tag: 'TH16 & Max Heroes', icon: Castle },
    { id: 'codm', name: 'Call of Duty Mobile', tag: 'Mythic M13 & Ghost', icon: Crown },
    { id: 'pubg', name: 'PUBG Mobile', tag: 'Global & Korea IDs', icon: Gamepad2 },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-emerald-950/40 bg-[#07080c]/95 backdrop-blur-md">
      {/* Top Scammer Alert & Trust Strip */}
      <div className="border-b border-slate-900 bg-[#040508] px-4 py-1.5 text-xs text-slate-400">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="flex items-center gap-1.5 text-emerald-400 font-bold tracking-wide">
              <Shield className="h-3.5 w-3.5 text-emerald-400" />
              <span>GAMING STORE ESCROW VERIFIED</span>
            </span>
            <span className="hidden sm:inline text-slate-700">·</span>
            <button
              onClick={onOpenAuthModal}
              className="hidden sm:flex items-center gap-1 text-[11px] font-mono text-emerald-400/90 bg-emerald-950/40 hover:bg-emerald-950/70 border border-emerald-500/30 px-2 py-0.5 rounded cursor-pointer transition-colors"
              title="Supabase Auth Status & Settings"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>⚡ Supabase Auth {isSupabaseConfigured() ? 'Live' : 'Ready'}</span>
            </button>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 text-xs">
            <button
              onClick={() => onNavigatePage('scammer_wall')}
              className="flex items-center gap-1 text-rose-400 hover:text-rose-300 font-semibold transition-colors"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
              <span>Scammer Wall (Blacklist)</span>
            </button>
            <span className="text-slate-700">|</span>
            <button
              onClick={() => onNavigatePage('how_it_works')}
              className="text-slate-400 hover:text-emerald-400 transition-colors"
            >
              How It Works
            </button>
          </div>
        </div>
      </div>

      {/* Main Bar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Brand Zone */}
        <button
          onClick={() => {
            onNavigatePage('home');
            onSelectGame('all');
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group text-left cursor-pointer"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 via-emerald-500/10 to-purple-500/20 border border-emerald-500/40 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-transform group-hover:scale-105">
            <Gamepad2 className="h-5 w-5" />
          </div>
          <div>
            <div className="text-lg font-black tracking-wider text-white flex items-center">
              GAMING<span className="text-emerald-400">STORE</span>
            </div>
            <div className="text-[10px] uppercase tracking-widest text-slate-400 -mt-1 font-mono">
              Marketplace · India
            </div>
          </div>
        </button>

        {/* Global Search Bar (Desktop) */}
        <div className="hidden lg:flex items-center relative flex-1 max-w-md mx-2">
          <Search className="absolute left-3.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search BGMI, Free Fire, Valorant, TH16, skins..."
            className="w-full rounded-xl border border-slate-800 bg-[#0d0e14] py-2 pl-9 pr-4 text-xs text-slate-200 placeholder-slate-500 transition-all focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 text-xs text-slate-500 hover:text-slate-300"
            >
              Clear
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-slate-300">
          <button
            onClick={() => onNavigatePage('home')}
            className={`transition-colors whitespace-nowrap shrink-0 hover:text-emerald-400 cursor-pointer ${
              currentPage === 'home' ? 'text-emerald-400 border-b border-emerald-400 pb-0.5' : ''
            }`}
          >
            Home
          </button>

          {/* Games Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setGamesDropdownOpen(!gamesDropdownOpen)}
              className="flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 hover:text-emerald-400 cursor-pointer"
            >
              <span>Games</span>
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${gamesDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {gamesDropdownOpen && (
              <div className="absolute left-0 mt-3 w-64 rounded-xl border border-slate-800 bg-[#0c0d15] p-2 shadow-2xl backdrop-blur-xl animate-in fade-in duration-100 z-50">
                <div className="text-[10px] uppercase font-bold text-slate-500 px-3 py-1 font-mono">
                  Supported Games
                </div>
                {gamesList.map((g) => {
                  const Icon = g.icon;
                  return (
                    <button
                      key={g.id}
                      onClick={() => {
                        onSelectGame(g.id);
                        onNavigatePage('browse');
                        setGamesDropdownOpen(false);
                      }}
                      className="flex items-center gap-2.5 w-full rounded-lg px-3 py-2 text-left hover:bg-slate-900 transition-colors group cursor-pointer"
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-slate-800 group-hover:bg-emerald-500/20 group-hover:text-emerald-400 text-slate-400">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="truncate">
                        <div className="font-bold text-white text-xs group-hover:text-emerald-300 truncate">
                          {g.name}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">{g.tag}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            onClick={() => {
              onSelectGame('all');
              onNavigatePage('browse');
            }}
            className={`transition-colors whitespace-nowrap shrink-0 hover:text-emerald-400 cursor-pointer ${
              currentPage === 'browse' ? 'text-emerald-400 border-b border-emerald-400 pb-0.5' : ''
            }`}
          >
            Browse Accounts
          </button>

          <button
            onClick={() => onNavigatePage('scammer_wall')}
            className={`transition-colors whitespace-nowrap shrink-0 hover:text-rose-400 flex items-center gap-1 cursor-pointer ${
              currentPage === 'scammer_wall' ? 'text-rose-400 border-b border-rose-400 pb-0.5' : ''
            }`}
          >
            <AlertTriangle className="h-3 w-3 text-rose-400" />
            <span>Scammer Wall</span>
          </button>
        </nav>

        {/* Action Buttons & User Profile */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Sell Account Button */}
          <button
            onClick={() => onNavigatePage('sell')}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-black text-black hover:bg-emerald-400 transition-all shadow-[0_0_15px_rgba(16,185,129,0.35)] active:scale-95 whitespace-nowrap cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Sell Account</span>
          </button>

          {/* User Profile / Auth Area */}
          {currentUser ? (
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0d0f16] px-3 py-1.5 text-xs text-white hover:border-slate-700 transition-colors cursor-pointer"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-[10px]">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                <span className="hidden sm:inline font-bold max-w-[100px] truncate">{currentUser.name}</span>
                {(unreadChatCount + unreadNotificationCount) > 0 && (
                  <span className="flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                    {unreadChatCount + unreadNotificationCount}
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-800 bg-[#0c0d15] p-2 shadow-2xl backdrop-blur-xl animate-in fade-in duration-100 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-slate-800/80 mb-1">
                    <div className="font-bold text-white truncate">{currentUser.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono truncate">{currentUser.email}</div>
                    <div className="text-[10px] font-semibold mt-1">
                      {currentUser.role === 'admin' ? (
                        <span className="text-amber-400 bg-amber-950/40 border border-amber-500/30 px-1.5 py-0.5 rounded">
                          ★ Super Admin
                        </span>
                      ) : currentUser.role === 'seller' ? (
                        <span className="text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                          🎮 Verified Seller
                        </span>
                      ) : (
                        <span className="text-cyan-400 bg-cyan-950/40 border border-cyan-500/30 px-1.5 py-0.5 rounded">
                          🛡️ Buyer Member
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      onOpenAuthModal();
                      setProfileDropdownOpen(false);
                    }}
                    className="flex items-center gap-2 w-full rounded-lg px-3 py-2 text-emerald-400 hover:bg-emerald-950/30 hover:text-emerald-300 transition-colors cursor-pointer border border-emerald-500/20 mb-1"
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>Supabase Auth / Switch</span>
                  </button>

                  <button
                    onClick={() => {
                      onNavigatePage('dashboard');
                      setProfileDropdownOpen(false);
                    }}
                    className="flex items-center gap-2 w-full rounded-lg px-3 py-2 text-slate-300 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer"
                  >
                    <Layers className="h-3.5 w-3.5 text-emerald-400" />
                    <span>My Dashboard</span>
                  </button>

                  <button
                    onClick={() => {
                      onNavigatePage('dashboard_chats');
                      setProfileDropdownOpen(false);
                    }}
                    className="flex items-center justify-between w-full rounded-lg px-3 py-2 text-slate-300 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-3.5 w-3.5 text-cyan-400" />
                      <span>My Chats</span>
                    </div>
                    {unreadChatCount > 0 && (
                      <span className="rounded bg-rose-500/20 text-rose-400 text-[10px] font-bold px-1.5 py-0.2">
                        {unreadChatCount} new
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      onNavigatePage('dashboard_offers');
                      setProfileDropdownOpen(false);
                    }}
                    className="flex items-center gap-2 w-full rounded-lg px-3 py-2 text-slate-300 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer"
                  >
                    <Tag className="h-3.5 w-3.5 text-amber-400" />
                    <span>My Offers</span>
                  </button>

                  <button
                    onClick={() => {
                      onNavigatePage('wishlist');
                      setProfileDropdownOpen(false);
                    }}
                    className="flex items-center gap-2 w-full rounded-lg px-3 py-2 text-slate-300 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer"
                  >
                    <Heart className="h-3.5 w-3.5 text-pink-400" />
                    <span>Wishlist ({currentUser.wishlist.length})</span>
                  </button>

                  <button
                    onClick={() => {
                      onNavigatePage('notifications');
                      setProfileDropdownOpen(false);
                    }}
                    className="flex items-center justify-between w-full rounded-lg px-3 py-2 text-slate-300 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Bell className="h-3.5 w-3.5 text-purple-400" />
                      <span>Notifications</span>
                    </div>
                    {unreadNotificationCount > 0 && (
                      <span className="rounded bg-purple-500/20 text-purple-300 text-[10px] font-bold px-1.5 py-0.2">
                        {unreadNotificationCount} new
                      </span>
                    )}
                  </button>

                  {currentUser.role === 'admin' && (
                    <button
                      onClick={() => {
                        onNavigatePage('admin');
                        setProfileDropdownOpen(false);
                      }}
                      className="flex items-center gap-2 w-full rounded-lg px-3 py-2 text-amber-300 bg-amber-950/20 hover:bg-amber-950/40 transition-colors cursor-pointer mt-1"
                    >
                      <Lock className="h-3.5 w-3.5 text-amber-400" />
                      <span>Admin Control Panel</span>
                    </button>
                  )}

                  <div className="border-t border-slate-800/80 my-1 pt-1">
                    <button
                      onClick={() => {
                        onLogout();
                        setProfileDropdownOpen(false);
                      }}
                      className="flex items-center gap-2 w-full rounded-lg px-3 py-2 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenAuthModal}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:border-emerald-500 hover:text-emerald-400 transition-colors cursor-pointer"
            >
              Sign In
            </button>
          )}

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-slate-400 hover:text-white"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-[#090b12] px-4 py-4 space-y-3">
          <div className="relative mb-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search game, skin, rank..."
              className="w-full rounded-lg border border-slate-800 bg-[#12141c] py-2 pl-9 pr-3 text-xs text-white"
            />
          </div>

          <div className="text-[10px] uppercase font-bold text-slate-500 font-mono">Popular Game Categories</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {gamesList.map((g) => (
              <button
                key={g.id}
                onClick={() => {
                  onSelectGame(g.id);
                  onNavigatePage('browse');
                  setMobileMenuOpen(false);
                }}
                className="rounded-lg bg-slate-900/90 border border-slate-800 p-2 text-left text-slate-300 hover:text-emerald-400"
              >
                {g.name.split('(')[0]}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
            <button
              onClick={() => {
                onNavigatePage('scammer_wall');
                setMobileMenuOpen(false);
              }}
              className="text-rose-400 flex items-center gap-1 font-semibold"
            >
              <AlertTriangle className="h-3.5 w-3.5" /> Scammer Wall
            </button>
            <button
              onClick={() => {
                onNavigatePage('dashboard');
                setMobileMenuOpen(false);
              }}
              className="text-emerald-400 flex items-center gap-1 font-bold"
            >
              <User className="h-3.5 w-3.5" /> My Account
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
