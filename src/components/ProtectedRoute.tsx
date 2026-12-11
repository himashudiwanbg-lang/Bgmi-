import React, { useEffect, useState } from 'react';
import { UserAccountProfile } from '../types/marketplace.ts';
import { SUPER_ADMIN_EMAIL } from '../services/marketplaceStore.ts';
import { isSupabaseConfigured } from '../lib/supabase.ts';
import { SupabaseProfileService } from '../services/supabaseProfile.ts';
import { ShieldAlert, Lock, ArrowRight, Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  currentUser: UserAccountProfile | null;
  allowedRoles?: ('user' | 'seller' | 'admin')[];
  requireAuth?: boolean;
  onOpenAuthModal: () => void;
  onNavigateHome: () => void;
  featureTitle?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  currentUser,
  allowedRoles = ['user', 'seller', 'admin'],
  requireAuth = true,
  onOpenAuthModal,
  onNavigateHome,
  featureTitle = 'Protected Feature',
}) => {
  const requiresStrictAdmin = allowedRoles.length === 1 && allowedRoles[0] === 'admin';
  const liveSupabase = isSupabaseConfigured();

  const [checkingAdmin, setCheckingAdmin] = useState<boolean>(requiresStrictAdmin && liveSupabase);
  const [serverVerifiedAdmin, setServerVerifiedAdmin] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    if (!requiresStrictAdmin || !liveSupabase) {
      setCheckingAdmin(false);
      return;
    }
    if (!currentUser?.uid) {
      setServerVerifiedAdmin(false);
      setCheckingAdmin(false);
      return;
    }

    setCheckingAdmin(true);
    SupabaseProfileService.verifyAdmin(currentUser.uid, currentUser.email)
      .then((ok) => {
        if (active) {
          setServerVerifiedAdmin(ok);
          setCheckingAdmin(false);
        }
      })
      .catch(() => {
        if (active) {
          setServerVerifiedAdmin(false);
          setCheckingAdmin(false);
        }
      });

    return () => {
      active = false;
    };
  }, [requiresStrictAdmin, liveSupabase, currentUser?.uid, currentUser?.email]);

  // If no auth requirement, allow access
  if (!requireAuth) {
    return <>{children}</>;
  }

  // Check if user is present and not guest
  const isGuest = !currentUser || !currentUser.email || currentUser.email === 'gamer.buyer@gmail.com';

  if (isGuest) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0d0f18] p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 mb-4">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-black text-white uppercase">{featureTitle}</h2>
          <p className="mt-2 text-xs text-slate-400 leading-relaxed">
            Please log in or create an account with Supabase to access this section, manage your game listings, and
            negotiate in private chat.
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              onClick={onOpenAuthModal}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 py-3 text-xs font-bold text-black hover:from-emerald-400 hover:to-emerald-500 cursor-pointer shadow-lg shadow-emerald-500/20"
            >
              <span>Sign In / Create Account</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={onNavigateHome}
              className="rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              Back to Marketplace
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (checkingAdmin) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#0d0f18] px-5 py-3.5 text-xs font-bold text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
          <span>Verifying server-side permissions...</span>
        </div>
      </div>
    );
  }

  // Role authorization: strict server verification when Supabase is live for admin routes
  const isOfflineSuperAdmin =
    !liveSupabase && currentUser.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
  const hasAllowedRole = requiresStrictAdmin
    ? liveSupabase
      ? serverVerifiedAdmin
      : isOfflineSuperAdmin || currentUser.role === 'admin'
    : isOfflineSuperAdmin || allowedRoles.includes(currentUser.role);

  if (!hasAllowedRole) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-rose-900/50 bg-[#0e0c16] p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/30 mb-4">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-black text-white uppercase">Access Restricted</h2>
          <p className="mt-2 text-xs text-slate-300 leading-relaxed">
            This module requires <strong className="text-rose-400 uppercase">{allowedRoles.join(' or ')}</strong> privileges.
            Your current account role is{' '}
            <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300 font-mono">{currentUser.role}</span>.
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              onClick={onNavigateHome}
              className="w-full rounded-xl bg-slate-800 py-2.5 text-xs font-bold text-white hover:bg-slate-700 cursor-pointer"
            >
              Return to Marketplace Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
