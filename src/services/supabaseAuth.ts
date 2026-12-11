import { getSupabase, isSupabaseConfigured } from '../lib/supabase.ts';
import { UserAccountProfile } from '../types/marketplace.ts';
import { MarketplaceStore, SUPER_ADMIN_EMAIL } from './marketplaceStore.ts';

export interface SignUpOptions {
  fullName?: string;
  storeName?: string;
  phone?: string;
}

export class SupabaseAuthService {
  /**
   * Register a new user with Supabase Auth
   */
  static async signUp(email: string, password: string, options?: SignUpOptions) {
    const supabase = getSupabase();
    if (!supabase) {
      // Local fallback for offline/preview without Supabase credentials
      const profile = MarketplaceStore.loginAsEmail(email, options?.fullName);
      return { user: profile, session: null, error: null, isMock: true };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: options?.fullName || email.split('@')[0],
          store_name: options?.storeName || `${email.split('@')[0].toUpperCase()} Gaming Store`,
          phone: options?.phone || '',
        },
      },
    });

    if (error) {
      throw error;
    }

    return { user: data.user, session: data.session, error: null, isMock: false };
  }

  /**
   * Sign In with Email & Password
   */
  static async signIn(email: string, password: string) {
    const supabase = getSupabase();
    if (!supabase) {
      const profile = MarketplaceStore.loginAsEmail(email);
      return { user: profile, session: null, error: null, isMock: true };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      throw error;
    }

    // Fetch user profile from database
    const profile = await this.getUserProfile(data.user.id, data.user.email!);
    if (profile) {
      MarketplaceStore.setCurrentUser(profile);
    }

    return { user: data.user, session: data.session, profile, error: null, isMock: false };
  }

  /**
   * Sign In with Google OAuth
   */
  static async signInWithGoogle() {
    const supabase = getSupabase();
    if (!supabase) {
      throw new Error('Supabase client is not configured.');
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });

    if (error) throw error;
    return data;
  }

  /**
   * Sign Out
   */
  static async signOut() {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.auth.signOut();
    }
    // Switch to guest user locally
    const guest = MarketplaceStore.loginAsEmail('gamer.buyer@gmail.com', 'Gamer Guest');
    MarketplaceStore.setCurrentUser(guest);
  }

  /**
   * Send Password Reset Email
   */
  static async resetPasswordForEmail(email: string) {
    const supabase = getSupabase();
    if (!supabase) {
      return { message: 'Password reset simulation: reset link sent to ' + email, isMock: true };
    }

    const { data, error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/#reset-password`,
    });

    if (error) throw error;
    return { data, isMock: false };
  }

  /**
   * Update password (e.g. after receiving reset link)
   */
  static async updatePassword(newPassword: string) {
    const supabase = getSupabase();
    if (!supabase) {
      return { message: 'Password updated successfully (preview mode).', isMock: true };
    }

    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) throw error;
    return { data, isMock: false };
  }

  /**
   * Get Active Session
   */
  static async getSession() {
    const supabase = getSupabase();
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session;
  }

  /**
   * Get Profile from public.profiles
   */
  static async getUserProfile(userId: string, email: string): Promise<UserAccountProfile | null> {
    const supabase = getSupabase();
    if (!supabase) {
      return MarketplaceStore.getCurrentUser();
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error || !data) {
        // If profile row hasn't triggered yet, create fallback
        const isSuper = email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
        return {
          uid: userId,
          email,
          name: email.split('@')[0],
          storeName: `${email.split('@')[0].toUpperCase()} Gaming Store`,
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

      return {
        uid: data.id,
        email: data.email,
        name: data.full_name || data.email.split('@')[0],
        storeName: data.store_name || `${data.email.split('@')[0].toUpperCase()} Gaming Store`,
        phone: data.phone || '',
        role: data.role as any,
        verified: data.is_verified,
        verificationBadge: data.verification_badge,
        rating: Number(data.rating) || 5.0,
        totalReviews: data.total_reviews || 0,
        totalSales: data.total_sales || 0,
        joinedDate: new Date(data.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        wishlist: [],
        status: data.status as any,
      };
    } catch {
      return null;
    }
  }

  /**
   * Listen to Auth state changes
   */
  static onAuthStateChange(callback: (user: UserAccountProfile | null) => void) {
    const supabase = getSupabase();
    if (!supabase) return () => {};

    const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const profile = await this.getUserProfile(session.user.id, session.user.email!);
        if (profile) {
          MarketplaceStore.setCurrentUser(profile);
          callback(profile);
        }
      } else {
        callback(null);
      }
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }
}
