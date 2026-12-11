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
        emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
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

    let profile: UserAccountProfile | null = null;
    if (data.session?.user) {
      profile = await this.getUserProfile(data.session.user.id, data.session.user.email || email.trim());
      if (profile) {
        MarketplaceStore.setCurrentUser(profile);
      }
    }

    return {
      user: data.user,
      session: data.session,
      profile,
      requiresEmailVerification: !data.session,
      error: null,
      isMock: false,
    };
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
   * Get authenticated user's own profile from Supabase (via get_my_profile RPC
   * with safe public-column fallback so private PII columns remain protected).
   */
  static async getUserProfile(userId: string, email: string): Promise<UserAccountProfile | null> {
    const supabase = getSupabase();
    if (!supabase) {
      return MarketplaceStore.getCurrentUser();
    }

    try {
      let row: any = null;

      // Primary: SECURITY DEFINER RPC returns caller's own email/phone safely
      const { data: rpcRows, error: rpcError } = await (supabase as any).rpc('get_my_profile');
      if (!rpcError && Array.isArray(rpcRows) && rpcRows.length > 0) {
        row = rpcRows[0];
      } else {
        // Fallback: query only safe non-PII columns if audit migration isn't applied yet
        const { data } = await supabase
          .from('profiles')
          .select(
            'id, full_name, store_name, avatar_url, role, is_verified, verification_badge, rating, total_reviews, total_sales, status, created_at'
          )
          .eq('id', userId)
          .single();
        row = data;
      }

      if (!row) {
        // Least-privilege default role ('user') if DB trigger hasn't settled yet
        return {
          uid: userId,
          email,
          name: email.split('@')[0],
          storeName: `${email.split('@')[0].toUpperCase()} Gaming Store`,
          phone: '',
          role: 'user',
          verified: false,
          verificationBadge: false,
          rating: 5.0,
          totalReviews: 0,
          totalSales: 0,
          joinedDate: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          wishlist: [],
          status: 'active',
        };
      }

      const resolvedEmail = row.email || email;
      return {
        uid: row.id,
        email: resolvedEmail,
        name: row.full_name || resolvedEmail.split('@')[0],
        storeName: row.store_name || `${resolvedEmail.split('@')[0].toUpperCase()} Gaming Store`,
        phone: row.phone || '',
        role: (row.role || 'user') as UserAccountProfile['role'],
        verified: Boolean(row.is_verified),
        verificationBadge: Boolean(row.verification_badge),
        rating: Number(row.rating) || 5.0,
        totalReviews: row.total_reviews || 0,
        totalSales: row.total_sales || 0,
        joinedDate: new Date(row.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        wishlist: [],
        status: (row.status || 'active') as UserAccountProfile['status'],
      };
    } catch {
      return null;
    }
  }

  /**
   * Listen to Auth state changes (including PASSWORD_RECOVERY events)
   */
  static onAuthStateChange(
    callback: (user: UserAccountProfile | null, event?: string) => void
  ) {
    const supabase = getSupabase();
    if (!supabase) return () => {};

    const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const profile = await this.getUserProfile(session.user.id, session.user.email || '');
        if (profile) {
          MarketplaceStore.setCurrentUser(profile);
          callback(profile, event);
        }
      } else {
        callback(null, event);
      }
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }
}
