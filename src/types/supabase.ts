export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          store_name: string | null;
          phone: string | null;
          avatar_url: string | null;
          role: 'user' | 'seller' | 'admin';
          is_verified: boolean;
          verification_badge: boolean;
          rating: number;
          total_reviews: number;
          total_sales: number;
          status: 'active' | 'suspended' | 'banned';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          store_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          role?: 'user' | 'seller' | 'admin';
          is_verified?: boolean;
          verification_badge?: boolean;
          rating?: number;
          total_reviews?: number;
          total_sales?: number;
          status?: 'active' | 'suspended' | 'banned';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          store_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          role?: 'user' | 'seller' | 'admin';
          is_verified?: boolean;
          verification_badge?: boolean;
          rating?: number;
          total_reviews?: number;
          total_sales?: number;
          status?: 'active' | 'suspended' | 'banned';
          created_at?: string;
          updated_at?: string;
        };
      };
      listings: {
        Row: {
          id: string;
          game_id: string;
          title: string;
          price: number;
          original_price: number | null;
          description: string;
          account_age: string | null;
          linked_via: string;
          status: 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'sold' | 'suspended';
          approval_notes: string | null;
          is_featured: boolean;
          is_verified: boolean;
          seller_id: string;
          views_count: number;
          saves_count: number;
          tags: string[];
          bgmi_attributes: Json | null;
          freefire_attributes: Json | null;
          valorant_attributes: Json | null;
          clash_attributes: Json | null;
          codm_attributes: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          game_id: string;
          title: string;
          price: number;
          original_price?: number | null;
          description: string;
          account_age?: string | null;
          linked_via?: string;
          status?: 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'sold' | 'suspended';
          approval_notes?: string | null;
          is_featured?: boolean;
          is_verified?: boolean;
          seller_id: string;
          views_count?: number;
          saves_count?: number;
          tags?: string[];
          bgmi_attributes?: Json | null;
          freefire_attributes?: Json | null;
          valorant_attributes?: Json | null;
          clash_attributes?: Json | null;
          codm_attributes?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          game_id?: string;
          title?: string;
          price?: number;
          original_price?: number | null;
          description?: string;
          account_age?: string | null;
          linked_via?: string;
          status?: 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'sold' | 'suspended';
          approval_notes?: string | null;
          is_featured?: boolean;
          is_verified?: boolean;
          seller_id?: string;
          views_count?: number;
          saves_count?: number;
          tags?: string[];
          bgmi_attributes?: Json | null;
          freefire_attributes?: Json | null;
          valorant_attributes?: Json | null;
          clash_attributes?: Json | null;
          codm_attributes?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      orders: {
        Row: {
          id: string;
          order_reference: string;
          listing_id: string;
          buyer_id: string;
          seller_id: string;
          price: number;
          customer_name: string;
          customer_email: string;
          customer_phone: string;
          in_game_ign: string | null;
          payment_method: string;
          payment_status: string;
          order_status: string;
          transaction_id: string;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_reference: string;
          listing_id: string;
          buyer_id: string;
          seller_id: string;
          price: number;
          customer_name: string;
          customer_email: string;
          customer_phone: string;
          in_game_ign?: string | null;
          payment_method: string;
          payment_status?: string;
          order_status?: string;
          transaction_id: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_reference?: string;
          listing_id?: string;
          buyer_id?: string;
          seller_id?: string;
          price?: number;
          customer_name?: string;
          customer_email?: string;
          customer_phone?: string;
          in_game_ign?: string | null;
          payment_method?: string;
          payment_status?: string;
          order_status?: string;
          transaction_id?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_id: string;
          message_text: string;
          is_offer: boolean;
          offer_amount: number | null;
          offer_status: string | null;
          attachment_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sender_id: string;
          message_text: string;
          is_offer?: boolean;
          offer_amount?: number | null;
          offer_status?: string | null;
          attachment_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          sender_id?: string;
          message_text?: string;
          is_offer?: boolean;
          offer_amount?: number | null;
          offer_status?: string | null;
          attachment_url?: string | null;
          created_at?: string;
        };
      };
      scam_reports: {
        Row: {
          id: string;
          reported_username: string;
          reported_contact: string;
          game: string;
          description: string;
          evidence_details: string | null;
          screenshot_urls: string[] | null;
          reporter_id: string | null;
          reporter_email: string;
          reporter_name: string | null;
          status: 'pending_review' | 'verified' | 'rejected';
          admin_notes: string | null;
          verified_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          reported_username: string;
          reported_contact: string;
          game: string;
          description: string;
          evidence_details?: string | null;
          screenshot_urls?: string[] | null;
          reporter_id?: string | null;
          reporter_email: string;
          reporter_name?: string | null;
          status?: 'pending_review' | 'verified' | 'rejected';
          admin_notes?: string | null;
          verified_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          reported_username?: string;
          reported_contact?: string;
          game?: string;
          description?: string;
          evidence_details?: string | null;
          screenshot_urls?: string[] | null;
          reporter_id?: string | null;
          reporter_email?: string;
          reporter_name?: string | null;
          status?: 'pending_review' | 'verified' | 'rejected';
          admin_notes?: string | null;
          verified_at?: string | null;
          created_at?: string;
        };
      };
      listing_images: {
        Row: {
          id: string;
          listing_id: string;
          image_url: string;
          storage_path: string | null;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          image_url: string;
          storage_path?: string | null;
          display_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          image_url?: string;
          storage_path?: string | null;
          display_order?: number;
          created_at?: string;
        };
      };
      wishlists: {
        Row: {
          id: string;
          user_id: string;
          listing_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          listing_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          listing_id?: string;
          created_at?: string;
        };
      };
      conversations: {
        Row: {
          id: string;
          listing_id: string;
          buyer_id: string;
          seller_id: string;
          last_message: string | null;
          last_message_at: string;
          buyer_unread_count: number;
          seller_unread_count: number;
          status: 'active' | 'blocked' | 'archived';
          blocked_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          buyer_id: string;
          seller_id: string;
          last_message?: string | null;
          last_message_at?: string;
          buyer_unread_count?: number;
          seller_unread_count?: number;
          status?: 'active' | 'blocked' | 'archived';
          blocked_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          buyer_id?: string;
          seller_id?: string;
          last_message?: string | null;
          last_message_at?: string;
          buyer_unread_count?: number;
          seller_unread_count?: number;
          status?: 'active' | 'blocked' | 'archived';
          blocked_by?: string | null;
          created_at?: string;
        };
      };
      offers: {
        Row: {
          id: string;
          listing_id: string;
          buyer_id: string;
          seller_id: string;
          offer_price: number;
          status: 'pending' | 'accepted' | 'rejected' | 'withdrawn' | 'expired';
          message: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          buyer_id: string;
          seller_id: string;
          offer_price: number;
          status?: 'pending' | 'accepted' | 'rejected' | 'withdrawn' | 'expired';
          message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          buyer_id?: string;
          seller_id?: string;
          offer_price?: number;
          status?: 'pending' | 'accepted' | 'rejected' | 'withdrawn' | 'expired';
          message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      offer_events: {
        Row: {
          id: string;
          offer_id: string;
          actor_id: string;
          actor_role: 'buyer' | 'seller' | 'admin';
          previous_status: string | null;
          new_status: string;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          offer_id: string;
          actor_id: string;
          actor_role: 'buyer' | 'seller' | 'admin';
          previous_status?: string | null;
          new_status: string;
          note?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          offer_id?: string;
          actor_id?: string;
          actor_role?: 'buyer' | 'seller' | 'admin';
          previous_status?: string | null;
          new_status?: string;
          note?: string | null;
          created_at?: string;
        };
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          message: string;
          type: 'offer' | 'message' | 'order' | 'listing' | 'system';
          link_url: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          message: string;
          type?: 'offer' | 'message' | 'order' | 'listing' | 'system';
          link_url?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          message?: string;
          type?: 'offer' | 'message' | 'order' | 'listing' | 'system';
          link_url?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
      };
      reviews: {
        Row: {
          id: string;
          order_id: string | null;
          listing_id: string | null;
          buyer_id: string;
          seller_id: string;
          rating: number;
          comment: string;
          game_bought: string | null;
          is_verified_purchase: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id?: string | null;
          listing_id?: string | null;
          buyer_id: string;
          seller_id: string;
          rating: number;
          comment: string;
          game_bought?: string | null;
          is_verified_purchase?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string | null;
          listing_id?: string | null;
          buyer_id?: string;
          seller_id?: string;
          rating?: number;
          comment?: string;
          game_bought?: string | null;
          is_verified_purchase?: boolean;
          created_at?: string;
        };
      };
      user_blocks: {
        Row: {
          id: string;
          blocker_id: string;
          blocked_id: string;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          blocker_id: string;
          blocked_id: string;
          reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          blocker_id?: string;
          blocked_id?: string;
          reason?: string | null;
          created_at?: string;
        };
      };
      user_reports: {
        Row: {
          id: string;
          reporter_id: string;
          reported_user_id: string;
          conversation_id: string | null;
          listing_id: string | null;
          reason: string;
          details: string | null;
          status: 'pending_review' | 'reviewed' | 'action_taken' | 'dismissed';
          created_at: string;
        };
        Insert: {
          id?: string;
          reporter_id: string;
          reported_user_id: string;
          conversation_id?: string | null;
          listing_id?: string | null;
          reason: string;
          details?: string | null;
          status?: 'pending_review' | 'reviewed' | 'action_taken' | 'dismissed';
          created_at?: string;
        };
        Update: {
          id?: string;
          reporter_id?: string;
          reported_user_id?: string;
          conversation_id?: string | null;
          listing_id?: string | null;
          reason?: string;
          details?: string | null;
          status?: 'pending_review' | 'reviewed' | 'action_taken' | 'dismissed';
          created_at?: string;
        };
      };
    };
  };
}
