import { useState, useEffect, useCallback } from 'react';
import { UserAccountProfile } from '../types/marketplace.ts';
import { SupabaseAuthService, SignUpOptions } from '../services/supabaseAuth.ts';
import { SupabaseProfileService } from '../services/supabaseProfile.ts';
import { isSupabaseConfigured } from '../lib/supabase.ts';
import { MarketplaceStore, SUPER_ADMIN_EMAIL } from '../services/marketplaceStore.ts';

export function useAuth() {
  const [user, setUser] = useState<UserAccountProfile | null>(() => MarketplaceStore.getCurrentUser());
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isConfigured, setIsConfigured] = useState<boolean>(() => isSupabaseConfigured());
  const [passwordRecoveryRequested, setPasswordRecoveryRequested] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.location.hash.includes('reset-password') ||
      window.location.hash.includes('type=recovery')
    );
  });

  // Refresh profile from Supabase or local store
  const refreshProfile = useCallback(async () => {
    try {
      const activeSession = await SupabaseAuthService.getSession();
      setSession(activeSession);

      if (activeSession?.user) {
        const profile = await SupabaseProfileService.getProfile(activeSession.user.id);
        if (profile) {
          setUser(profile);
          MarketplaceStore.setCurrentUser(profile);
          return profile;
        }
      }
      const localUser = MarketplaceStore.getCurrentUser();
      setUser(localUser);
      return localUser;
    } catch (err: any) {
      console.warn('Profile refresh warning:', err);
      const localUser = MarketplaceStore.getCurrentUser();
      setUser(localUser);
      return localUser;
    }
  }, []);

  // Initialize and attach auth state listener
  useEffect(() => {
    let mounted = true;

    async function init() {
      setIsConfigured(isSupabaseConfigured());
      try {
        const activeSession = await SupabaseAuthService.getSession();
        if (mounted) {
          setSession(activeSession);
          if (activeSession?.user) {
            const profile = await SupabaseProfileService.getProfile(activeSession.user.id);
            if (profile && mounted) {
              setUser(profile);
              MarketplaceStore.setCurrentUser(profile);
            }
          }
        }
      } catch (err: any) {
        if (mounted) setError(err.message || 'Session init error');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    init();

    // Subscribe to auth state changes (login, logout, token refresh, password recovery)
    const unsubscribe = SupabaseAuthService.onAuthStateChange(async (updatedProfile, event) => {
      if (mounted) {
        if (event === 'PASSWORD_RECOVERY') {
          setPasswordRecoveryRequested(true);
        }
        setUser(updatedProfile);
        const currentSession = await SupabaseAuthService.getSession();
        setSession(currentSession);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  // Login with Email & Password
  const login = async (email: string, pass: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await SupabaseAuthService.signIn(email, pass);
      setSession(res.session);
      if (res.profile) {
        setUser(res.profile);
      }
      return res;
    } catch (err: any) {
      const msg = err.message || 'Failed to sign in. Please verify your email and password.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Register a new user (Enforces normal user role; no self-selected admin)
  const register = async (email: string, pass: string, options?: SignUpOptions) => {
    setLoading(true);
    setError(null);
    try {
      const res = await SupabaseAuthService.signUp(email, pass, options);
      setSession(res.session);
      return res;
    } catch (err: any) {
      const msg = err.message || 'Registration failed. Please try again.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Sign In with Google OAuth
  const loginWithGoogle = async () => {
    setError(null);
    try {
      return await SupabaseAuthService.signInWithGoogle();
    } catch (err: any) {
      const msg = err.message || 'Google OAuth failed.';
      setError(msg);
      throw new Error(msg);
    }
  };

  // Logout
  const logout = async () => {
    setLoading(true);
    setError(null);
    try {
      await SupabaseAuthService.signOut();
      setSession(null);
      setUser(MarketplaceStore.getCurrentUser());
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Send Password Reset Link
  const resetPassword = async (email: string) => {
    setError(null);
    try {
      return await SupabaseAuthService.resetPasswordForEmail(email);
    } catch (err: any) {
      const msg = err.message || 'Password reset request failed.';
      setError(msg);
      throw new Error(msg);
    }
  };

  // Update Password
  const updatePassword = async (newPass: string) => {
    setError(null);
    try {
      return await SupabaseAuthService.updatePassword(newPass);
    } catch (err: any) {
      const msg = err.message || 'Failed to update password.';
      setError(msg);
      throw new Error(msg);
    }
  };

  // Role Checks (when Supabase is live, strictly check DB role rather than client email)
  const isAdmin = Boolean(
    user &&
      (user.role === 'admin' ||
        (!isConfigured && user.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()))
  );
  const isSeller = Boolean(user && (user.role === 'seller' || isAdmin));
  const isBuyer = Boolean(user);

  const clearPasswordRecovery = useCallback(() => {
    setPasswordRecoveryRequested(false);
  }, []);

  return {
    user,
    session,
    loading,
    error,
    isConfigured,
    passwordRecoveryRequested,
    clearPasswordRecovery,
    login,
    register,
    loginWithGoogle,
    logout,
    resetPassword,
    updatePassword,
    refreshProfile,
    isAdmin,
    isSeller,
    isBuyer,
  };
}
