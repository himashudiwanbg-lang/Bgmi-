import React from 'react';
import { GameType } from '../types/marketplace.ts';
import {
  ShieldCheck,
  Lock,
  CheckCircle,
  Mail,
  Gamepad2,
  AlertTriangle,
  FileText,
  Phone,
  HelpCircle,
} from 'lucide-react';

interface FooterProps {
  onOpenAdmin: () => void;
  onOpenTrackOrder: () => void;
  onSelectGame: (game: GameType | 'all') => void;
  onNavigatePage: (page: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenAdmin,
  onOpenTrackOrder,
  onSelectGame,
  onNavigatePage,
}) => {
  return (
    <footer className="border-t border-slate-800 bg-[#050608] text-slate-400 text-xs">
      {/* Top Escrow Summary Strip */}
      <div className="border-b border-slate-900 bg-[#08090d] py-6 px-4 sm:px-6">
        <div className="mx-auto max-w-7xl grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-xs">100% Escrow Protection</h4>
              <p className="text-[11px] text-slate-400">Buyer funds secured until login & unlinks verified.</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <CheckCircle className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-xs">Anti-Fraud Scammer Wall</h4>
              <p className="text-[11px] text-slate-400">Public registry of audited blacklisted traders.</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-xs">Anti-Recovery Guarantee</h4>
              <p className="text-[11px] text-slate-400">Full money-back warranty if credentials pulled back.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
        {/* Col 1: Brand */}
        <div className="col-span-2 md:col-span-1 space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-black font-black text-sm shadow-md shadow-emerald-500/20">
              <Gamepad2 className="h-5 w-5 text-black" />
            </div>
            <span className="font-black text-white text-base tracking-wider">
              GAMING<span className="text-emerald-400">STORE</span>
            </span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            India&apos;s ultimate verified marketplace for buying and selling BGMI, Free Fire MAX, Valorant,
            Clash of Clans, and COD Mobile IDs with safe middleman escrow protection.
          </p>
          <div className="pt-1 text-[11px] text-emerald-400 font-mono">
            Support: support@gamingstore.in
          </div>
        </div>

        {/* Col 2: Games */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Games Marketplace</h4>
          <ul className="space-y-1.5 text-[11px]">
            <li>
              <button
                onClick={() => {
                  onSelectGame('bgmi');
                  onNavigatePage('browse');
                }}
                className="hover:text-emerald-400 transition-colors cursor-pointer"
              >
                BGMI (Battlegrounds Mobile)
              </button>
            </li>
            <li>
              <button
                onClick={() => {
                  onSelectGame('freefire');
                  onNavigatePage('browse');
                }}
                className="hover:text-emerald-400 transition-colors cursor-pointer"
              >
                Free Fire MAX IDs
              </button>
            </li>
            <li>
              <button
                onClick={() => {
                  onSelectGame('valorant');
                  onNavigatePage('browse');
                }}
                className="hover:text-emerald-400 transition-colors cursor-pointer"
              >
                Valorant Accounts
              </button>
            </li>
            <li>
              <button
                onClick={() => {
                  onSelectGame('clashofclans');
                  onNavigatePage('browse');
                }}
                className="hover:text-emerald-400 transition-colors cursor-pointer"
              >
                Clash of Clans (TH16/TH15)
              </button>
            </li>
            <li>
              <button
                onClick={() => {
                  onSelectGame('codm');
                  onNavigatePage('browse');
                }}
                className="hover:text-emerald-400 transition-colors cursor-pointer"
              >
                Call of Duty Mobile
              </button>
            </li>
          </ul>
        </div>

        {/* Col 3: Trust & Safety */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Trust &amp; Community</h4>
          <ul className="space-y-1.5 text-[11px]">
            <li>
              <button
                onClick={() => onNavigatePage('scammer_wall')}
                className="text-rose-400 font-bold hover:text-rose-300 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <AlertTriangle className="h-3 w-3" />
                <span>Public Scammer Wall</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => onNavigatePage('how_it_works')}
                className="hover:text-emerald-400 transition-colors cursor-pointer"
              >
                How Escrow Works
              </button>
            </li>
            <li>
              <button
                onClick={() => onNavigatePage('safety')}
                className="hover:text-emerald-400 transition-colors cursor-pointer"
              >
                Safety &amp; Verification Guide
              </button>
            </li>
            <li>
              <button
                onClick={() => onNavigatePage('about')}
                className="hover:text-emerald-400 transition-colors cursor-pointer"
              >
                About GAMING STORE
              </button>
            </li>
            <li>
              <button
                onClick={() => onNavigatePage('contact')}
                className="hover:text-emerald-400 transition-colors cursor-pointer"
              >
                Helpdesk &amp; Support Ticket
              </button>
            </li>
          </ul>
        </div>

        {/* Col 4: Legal & Policies */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Policies &amp; Access</h4>
          <ul className="space-y-1.5 text-[11px]">
            <li>
              <button
                onClick={() => onNavigatePage('terms')}
                className="hover:text-emerald-400 transition-colors cursor-pointer"
              >
                Terms &amp; Conditions
              </button>
            </li>
            <li>
              <button
                onClick={() => onNavigatePage('privacy')}
                className="hover:text-emerald-400 transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
            </li>
            <li>
              <button
                onClick={() => onNavigatePage('refund')}
                className="hover:text-emerald-400 transition-colors cursor-pointer"
              >
                100% Refund Policy
              </button>
            </li>
            <li>
              <button
                onClick={onOpenTrackOrder}
                className="hover:text-emerald-400 transition-colors cursor-pointer"
              >
                Track Escrow Order Status
              </button>
            </li>
            <li>
              <button
                onClick={onOpenAdmin}
                className="text-slate-400 hover:text-amber-400 font-semibold transition-colors cursor-pointer flex items-center gap-1"
              >
                <span>Seller &amp; Admin Hub</span>
              </button>
            </li>
          </ul>
        </div>
      </div>

      {/* Copyright Disclaimer Bar */}
      <div className="border-t border-slate-900 bg-[#030406] py-4 px-4 sm:px-6 text-[10px] text-slate-400 text-center">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © 2026 GAMING STORE India. All rights reserved. GAMING STORE is an independent escrow and trading network.
          </span>
          <span className="text-slate-400">
            BGMI, Free Fire, Valorant, Clash of Clans, and CODM are registered trademarks of their respective publishers.
          </span>
        </div>
      </div>
    </footer>
  );
};
