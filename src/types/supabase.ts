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
    };
  };
}
