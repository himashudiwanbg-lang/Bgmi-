import { getSupabase } from '../lib/supabase.ts';
import { UserAccountProfile } from '../types/marketplace.ts';
import { MarketplaceStore, SUPER_ADMIN_EMAIL } from './marketplaceStore.ts';

export interface ProfileUpdateInput {
  fullName?: string;
  storeName?: string;
  phone?: string;
  avatarUrl?: string;
}

export class SupabaseProfileService {
  /**
   * Fetch authenticated user's profile via get_my_profile RPC (or safe public columns fallback)
   */
  static async getProfile(userId: string): Promise<UserAccountProfile | null> {
    const supabase = getSupabase();
    if (!supabase) {
      return MarketplaceStore.getCurrentUser();
    }

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const sessionUser = sessionData.session?.user;
      let row: any = null;

      if (sessionUser && sessionUser.id === userId) {
        const { data: rpcRows, error: rpcError } = await (supabase as any).rpc('get_my_profile');
        if (!rpcError && Array.isArray(rpcRows) && rpcRows.length > 0) {
          row = rpcRows[0];
        }
      }

      if (!row) {
        const { data, error } = await supabase
          .from('profiles')
          .select(
            'id, full_name, store_name, avatar_url, role, is_verified, verification_badge, rating, total_reviews, total_sales, status, created_at'
          )
          .eq('id', userId)
          .single();

        if (error || !data) {
          return null;
        }
        row = data;
      }

      const resolvedEmail = row.email || (sessionUser?.id === userId ? sessionUser.email || '' : '');

      return {
        uid: row.id,
        email: resolvedEmail,
        name: row.full_name || (resolvedEmail ? resolvedEmail.split('@')[0] : 'Member'),
        storeName: row.store_name || `${(row.full_name || 'GAMER').toUpperCase()} Gaming Store`,
        phone: row.phone || '',
        role: (row.role || 'user') as UserAccountProfile['role'],
        verified: Boolean(row.is_verified),
        verificationBadge: Boolean(row.verification_badge),
        rating: Number(row.rating) || 5.0,
        totalReviews: row.total_reviews || 0,
        totalSales: row.total_sales || 0,
        joinedDate: new Date(row.created_at).toLocaleDateString('en-US', {
          month: 'long',
          year: 'numeric',
        }),
        wishlist: [],
        status: (row.status || 'active') as UserAccountProfile['status'],
      };
    } catch {
      return null;
    }
  }

  /**
   * Update authenticated user's own profile information (never touches role/badges)
   */
  static async updateProfile(userId: string, updates: ProfileUpdateInput): Promise<UserAccountProfile> {
    const supabase = getSupabase();
    const currentUser = MarketplaceStore.getCurrentUser();

    if (!supabase) {
      const updatedUser: UserAccountProfile = {
        ...currentUser,
        name: updates.fullName || currentUser.name,
        storeName: updates.storeName || currentUser.storeName,
        phone: updates.phone !== undefined ? updates.phone : currentUser.phone,
      };
      MarketplaceStore.setCurrentUser(updatedUser);
      return updatedUser;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const authUid = sessionData.session?.user?.id;
    if (!authUid || authUid !== userId) {
      throw new Error('Authentication required to update your profile.');
    }

    const payload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };
    if (updates.fullName !== undefined) payload.full_name = updates.fullName.trim().slice(0, 120);
    if (updates.storeName !== undefined) payload.store_name = updates.storeName.trim().slice(0, 120);
    if (updates.phone !== undefined) payload.phone = updates.phone.trim().slice(0, 30);
    if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl;

    const { error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', authUid);

    if (error) {
      throw error;
    }

    const refreshed = await this.getProfile(authUid);
    const updatedProfile: UserAccountProfile = refreshed || {
      ...currentUser,
      uid: authUid,
      name: updates.fullName || currentUser.name,
      storeName: updates.storeName || currentUser.storeName,
      phone: updates.phone !== undefined ? updates.phone : currentUser.phone,
    };

    MarketplaceStore.setCurrentUser(updatedProfile);
    return updatedProfile;
  }

  /**
   * Server-side admin verification check (NEVER trusts client email when Supabase is live)
   */
  static async verifyAdmin(userId: string, email: string): Promise<boolean> {
    const supabase = getSupabase();
    if (!supabase) {
      return email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
    }

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUid = sessionData.session?.user?.id;
      if (!authUid || authUid !== userId) {
        return false;
      }

      // Primary: server-side RPC check
      const { data: rpcIsAdmin, error: rpcError } = await (supabase as any).rpc(
        'verify_current_user_is_admin'
      );
      if (!rpcError && typeof rpcIsAdmin === 'boolean') {
        return rpcIsAdmin;
      }

      // Fallback: RLS-protected admin_roles + profiles.role check
      const { data: adminRole } = await supabase
        .from('admin_roles')
        .select('role_name')
        .eq('user_id', authUid)
        .maybeSingle();

      if (adminRole) return true;

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', authUid)
        .single();

      return profile?.role === 'admin';
    } catch {
      return false;
    }
  }
}
