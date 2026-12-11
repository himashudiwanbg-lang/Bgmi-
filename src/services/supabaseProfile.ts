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
   * Fetch user profile from Supabase profiles table
   */
  static async getProfile(userId: string): Promise<UserAccountProfile | null> {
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
        return null;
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
        joinedDate: new Date(data.created_at).toLocaleDateString('en-US', {
          month: 'long',
          year: 'numeric',
        }),
        wishlist: [],
        status: data.status as any,
      };
    } catch {
      return null;
    }
  }

  /**
   * Update user profile information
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

    const payload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };
    if (updates.fullName !== undefined) payload.full_name = updates.fullName;
    if (updates.storeName !== undefined) payload.store_name = updates.storeName;
    if (updates.phone !== undefined) payload.phone = updates.phone;
    if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl;

    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      throw error;
    }

    const updatedProfile: UserAccountProfile = {
      ...currentUser,
      uid: data.id,
      email: data.email,
      name: data.full_name || currentUser.name,
      storeName: data.store_name || currentUser.storeName,
      phone: data.phone || currentUser.phone,
      role: data.role as any,
      verified: data.is_verified,
      verificationBadge: data.verification_badge,
    };

    MarketplaceStore.setCurrentUser(updatedProfile);
    return updatedProfile;
  }

  /**
   * Server-side admin verification check
   */
  static async verifyAdmin(userId: string, email: string): Promise<boolean> {
    // Immediate fallback for designated super admin
    if (email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
      return true;
    }

    const supabase = getSupabase();
    if (!supabase) {
      return email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
    }

    try {
      // Check admin_roles table
      const { data: adminRole } = await supabase
        .from('admin_roles')
        .select('role_name')
        .eq('user_id', userId)
        .maybeSingle();

      if (adminRole) return true;

      // Check profiles table role column
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();

      return profile?.role === 'admin';
    } catch {
      return false;
    }
  }
}
