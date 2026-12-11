-- ==============================================================================
-- GAMING STORE - PHASE 1-3 AUDIT & SECURITY HARDENING MIGRATION
-- Migration: 20261211040000_phase1_3_audit_hardening.sql
--
-- Remediates all RLS, PII exposure, listing/order/conversation integrity,
-- and server-side RPC issues identified during the Phase 1-3 full audit.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. PROFILES PII PROTECTION (Prevent public exposure of private email & phone)
-- ------------------------------------------------------------------------------
-- Restrict column-level SELECT on public.profiles so anon and authenticated
-- callers can only read public storefront fields (allowing PostgREST joins on
-- seller_id/buyer_id without leaking private email or phone numbers).
REVOKE SELECT ON public.profiles FROM anon, authenticated;
GRANT SELECT (
  id,
  full_name,
  store_name,
  avatar_url,
  role,
  is_verified,
  verification_badge,
  rating,
  total_reviews,
  total_sales,
  status,
  created_at,
  updated_at
) ON public.profiles TO anon, authenticated;

-- Allow authenticated users to read their OWN full profile (including email & phone)
CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS TABLE (
  id UUID,
  email TEXT,
  full_name TEXT,
  store_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  role TEXT,
  is_verified BOOLEAN,
  verification_badge BOOLEAN,
  rating NUMERIC,
  total_reviews INT,
  total_sales INT,
  status TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    p.id, p.email, p.full_name, p.store_name, p.phone, p.avatar_url,
    p.role, p.is_verified, p.verification_badge, p.rating, p.total_reviews,
    p.total_sales, p.status, p.created_at, p.updated_at
  FROM public.profiles p
  WHERE p.id = auth.uid();
END;
$$;

-- Server-side verified admin profile directory (strictly checks public.is_admin())
CREATE OR REPLACE FUNCTION public.get_admin_profiles()
RETURNS TABLE (
  id UUID,
  email TEXT,
  full_name TEXT,
  store_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  role TEXT,
  is_verified BOOLEAN,
  verification_badge BOOLEAN,
  rating NUMERIC,
  total_reviews INT,
  total_sales INT,
  status TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin privileges required.';
  END IF;

  RETURN QUERY
  SELECT
    p.id, p.email, p.full_name, p.store_name, p.phone, p.avatar_url,
    p.role, p.is_verified, p.verification_badge, p.rating, p.total_reviews,
    p.total_sales, p.status, p.created_at, p.updated_at
  FROM public.profiles p
  ORDER BY p.created_at DESC;
END;
$$;

-- Server-side admin check RPC
CREATE OR REPLACE FUNCTION public.verify_current_user_is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  RETURN public.is_admin();
END;
$$;

-- Allow admins to update any user's verification badge or account status
DROP POLICY IF EXISTS "Admins can update any profile" ON public.profiles;
CREATE POLICY "Admins can update any profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Prevent users from modifying their own status/rating/sales via profile UPDATE
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id AND (
      public.is_admin() OR (
        role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()) AND
        is_verified = (SELECT p.is_verified FROM public.profiles p WHERE p.id = auth.uid()) AND
        verification_badge = (SELECT p.verification_badge FROM public.profiles p WHERE p.id = auth.uid()) AND
        status = (SELECT p.status FROM public.profiles p WHERE p.id = auth.uid())
      )
    )
  );

-- ------------------------------------------------------------------------------
-- 2. LISTINGS INTEGRITY (Prevent sellers from self-approving or self-featuring)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Sellers can create listings" ON public.listings;
CREATE POLICY "Sellers can create listings"
  ON public.listings FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = seller_id
    AND (
      public.is_admin() OR (
        status IN ('pending_approval', 'draft')
        AND is_featured = false
        AND is_verified = false
        AND approval_notes IS NULL
      )
    )
  );

DROP POLICY IF EXISTS "Sellers can update their own listings" ON public.listings;
CREATE POLICY "Sellers can update their own listings"
  ON public.listings FOR UPDATE
  TO authenticated
  USING (auth.uid() = seller_id OR public.is_admin())
  WITH CHECK (
    public.is_admin() OR (
      auth.uid() = seller_id
      AND status IN ('draft', 'pending_approval', 'suspended', 'sold')
    )
  );

-- Trigger ensures non-admins can NEVER tamper with protected moderation columns
-- or self-approve a listing even when updating an already-approved listing.
CREATE OR REPLACE FUNCTION public.enforce_listing_update_security()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.seller_id != OLD.seller_id THEN
    RAISE EXCEPTION 'Unauthorized: Cannot reassign listing ownership.';
  END IF;

  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    RAISE EXCEPTION 'Unauthorized: Sellers cannot approve their own listings.';
  END IF;

  IF NEW.is_featured IS DISTINCT FROM OLD.is_featured THEN
    RAISE EXCEPTION 'Unauthorized: Only admins can feature listings.';
  END IF;

  IF NEW.is_verified IS DISTINCT FROM OLD.is_verified THEN
    RAISE EXCEPTION 'Unauthorized: Only admins can modify listing verification status.';
  END IF;

  IF NEW.approval_notes IS DISTINCT FROM OLD.approval_notes THEN
    RAISE EXCEPTION 'Unauthorized: Only admins can modify moderation notes.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_listing_update_security ON public.listings;
CREATE TRIGGER trg_enforce_listing_update_security
  BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_listing_update_security();

-- ------------------------------------------------------------------------------
-- 3. CONVERSATIONS & CHAT HARDENING
-- ------------------------------------------------------------------------------
-- Restrict direct UPDATE on public.conversations to admins only;
-- participants mutate unread counts, last_message, block, and report via RPCs.
DROP POLICY IF EXISTS "Participants can update conversation status" ON public.conversations;
CREATE POLICY "Only admins can update conversations directly"
  ON public.conversations FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Prevent creating conversations between blocked users
DROP POLICY IF EXISTS "Authenticated users can create conversations" ON public.conversations;
CREATE POLICY "Authenticated buyers can create unblocked conversations"
  ON public.conversations FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = buyer_id
    AND buyer_id != seller_id
    AND status = 'active'
    AND NOT EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE (b.blocker_id = buyer_id AND b.blocked_id = seller_id)
         OR (b.blocker_id = seller_id AND b.blocked_id = buyer_id)
    )
  );

-- Strengthen send_chat_message: validate offer amounts & ensure only buyers send offer cards
CREATE OR REPLACE FUNCTION public.send_chat_message(
  p_conversation_id UUID,
  p_message_text TEXT,
  p_is_offer BOOLEAN DEFAULT false,
  p_offer_amount NUMERIC DEFAULT NULL,
  p_attachment_url TEXT DEFAULT NULL
)
RETURNS public.messages
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_conv public.conversations;
  v_msg public.messages;
  v_clean_text TEXT := trim(coalesce(p_message_text, ''));
  v_recipient UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to send messages.';
  END IF;

  IF char_length(v_clean_text) < 1 OR char_length(v_clean_text) > 2000 THEN
    RAISE EXCEPTION 'Message must be between 1 and 2000 characters.';
  END IF;

  IF p_attachment_url IS NOT NULL AND p_attachment_url !~* '^(https://|/)' THEN
    RAISE EXCEPTION 'Invalid attachment URL scheme.';
  END IF;

  SELECT * INTO v_conv FROM public.conversations WHERE id = p_conversation_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conversation not found.';
  END IF;

  IF v_uid != v_conv.buyer_id AND v_uid != v_conv.seller_id THEN
    RAISE EXCEPTION 'Unauthorized: You are not a participant in this conversation.';
  END IF;

  IF v_conv.status != 'active' THEN
    RAISE EXCEPTION 'This conversation is % and cannot receive new messages.', v_conv.status;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_blocks b
    WHERE (b.blocker_id = v_conv.buyer_id AND b.blocked_id = v_conv.seller_id)
       OR (b.blocker_id = v_conv.seller_id AND b.blocked_id = v_conv.buyer_id)
  ) THEN
    RAISE EXCEPTION 'Messaging is disabled because one participant has blocked the other.';
  END IF;

  IF coalesce(p_is_offer, false) THEN
    IF v_uid != v_conv.buyer_id THEN
      RAISE EXCEPTION 'Only the buyer can send an offer card in this conversation.';
    END IF;
    IF p_offer_amount IS NULL OR p_offer_amount < 100 THEN
      RAISE EXCEPTION 'Offer amount must be at least ₹100.';
    END IF;
  END IF;

  INSERT INTO public.messages (
    conversation_id,
    sender_id,
    message_text,
    is_offer,
    offer_amount,
    offer_status,
    attachment_url
  )
  VALUES (
    p_conversation_id,
    v_uid,
    v_clean_text,
    coalesce(p_is_offer, false),
    CASE WHEN coalesce(p_is_offer, false) THEN p_offer_amount ELSE NULL END,
    CASE WHEN coalesce(p_is_offer, false) THEN 'pending' ELSE NULL END,
    p_attachment_url
  )
  RETURNING * INTO v_msg;

  IF v_uid = v_conv.buyer_id THEN
    v_recipient := v_conv.seller_id;
    UPDATE public.conversations
    SET last_message = left(v_clean_text, 160),
        last_message_at = NOW(),
        seller_unread = seller_unread + 1,
        updated_at = NOW()
    WHERE id = p_conversation_id;
  ELSE
    v_recipient := v_conv.buyer_id;
    UPDATE public.conversations
    SET last_message = left(v_clean_text, 160),
        last_message_at = NOW(),
        buyer_unread = buyer_unread + 1,
        updated_at = NOW()
    WHERE id = p_conversation_id;
  END IF;

  INSERT INTO public.notifications (user_id, title, message, type, link)
  VALUES (
    v_recipient,
    'New Live Chat Message',
    left(v_clean_text, 120),
    'chat',
    'chats'
  );

  RETURN v_msg;
END;
$$;

-- ------------------------------------------------------------------------------
-- 4. OFFER TRANSITION AUDIT FIX (Preserve exact previous_status)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.transition_offer_status(
  p_offer_id UUID,
  p_new_status TEXT,
  p_note TEXT DEFAULT NULL
)
RETURNS public.offers
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_offer public.offers;
  v_prev_status TEXT;
  v_listing_title TEXT;
  v_listing_status TEXT;
  v_target_user UUID;
  v_notif_title TEXT;
  v_notif_msg TEXT;
  v_notif_link TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF p_new_status NOT IN ('accepted', 'declined', 'withdrawn') THEN
    RAISE EXCEPTION 'Unsupported offer status transition: %', p_new_status;
  END IF;

  SELECT * INTO v_offer FROM public.offers WHERE id = p_offer_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Offer not found.';
  END IF;

  v_prev_status := v_offer.status;

  IF v_prev_status NOT IN ('pending', 'countered') THEN
    RAISE EXCEPTION 'Offer is already finalized (%) and cannot be changed.', v_prev_status;
  END IF;

  SELECT title, status INTO v_listing_title, v_listing_status
  FROM public.listings
  WHERE id = v_offer.listing_id;

  IF p_new_status IN ('accepted', 'declined') THEN
    IF v_uid != v_offer.seller_id AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only the listing seller can accept or reject this offer.';
    END IF;
    IF p_new_status = 'accepted' AND v_listing_status IS DISTINCT FROM 'approved' THEN
      RAISE EXCEPTION 'Cannot accept an offer because this listing is no longer active.';
    END IF;
  ELSIF p_new_status = 'withdrawn' THEN
    IF v_uid != v_offer.buyer_id AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only the buyer who submitted this offer can withdraw it.';
    END IF;
    IF v_prev_status != 'pending' THEN
      RAISE EXCEPTION 'Only pending offers can be withdrawn.';
    END IF;
  END IF;

  UPDATE public.offers
  SET status = p_new_status,
      updated_at = NOW()
  WHERE id = p_offer_id
  RETURNING * INTO v_offer;

  INSERT INTO public.offer_events (offer_id, actor_id, previous_status, new_status, note)
  VALUES (
    v_offer.id,
    v_uid,
    v_prev_status,
    p_new_status,
    coalesce(nullif(trim(p_note), ''), 'Offer marked as ' || p_new_status)
  );

  IF p_new_status = 'withdrawn' THEN
    v_target_user := v_offer.seller_id;
    v_notif_title := 'Offer Withdrawn by Buyer';
    v_notif_msg := 'The buyer withdrew their ₹' || v_offer.offered_price::TEXT || ' offer on "' || coalesce(v_listing_title, 'your listing') || '".';
    v_notif_link := 'seller_offers';
  ELSE
    v_target_user := v_offer.buyer_id;
    v_notif_title := CASE WHEN p_new_status = 'accepted' THEN 'Offer Accepted!' ELSE 'Offer Declined' END;
    v_notif_msg := 'Your ₹' || v_offer.offered_price::TEXT || ' offer on "' || coalesce(v_listing_title, 'a listing') || '" was ' || p_new_status || '.';
    v_notif_link := 'buyer_offers';
  END IF;

  INSERT INTO public.notifications (user_id, title, message, type, link)
  VALUES (v_target_user, v_notif_title, v_notif_msg, 'offer', v_notif_link);

  RETURN v_offer;
END;
$$;

-- ------------------------------------------------------------------------------
-- 5. SECURE ESCROW ORDER CREATION RPC & ORDERS / SCAM REPORTS / DISPUTES RLS
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Seller or admin can update order status" ON public.orders;
CREATE POLICY "Only admins can update orders directly"
  ON public.orders FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.create_escrow_order(
  p_listing_id UUID,
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_customer_phone TEXT,
  p_in_game_ign TEXT DEFAULT 'Player_IGN',
  p_payment_method TEXT DEFAULT 'upi',
  p_transaction_id TEXT DEFAULT '',
  p_notes TEXT DEFAULT ''
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_listing RECORD;
  v_order public.orders;
  v_order_ref TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to place an escrow order.';
  END IF;

  IF p_payment_method NOT IN ('upi', 'razorpay', 'card', 'netbanking', 'crypto') THEN
    RAISE EXCEPTION 'Invalid payment method.';
  END IF;

  SELECT id, title, price, seller_id, status
  INTO v_listing
  FROM public.listings
  WHERE id = p_listing_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Listing not found.';
  END IF;

  IF v_listing.status != 'approved' THEN
    RAISE EXCEPTION 'This listing is no longer available for purchase.';
  END IF;

  IF v_listing.seller_id = v_uid THEN
    RAISE EXCEPTION 'Sellers cannot purchase their own listing.';
  END IF;

  v_order_ref := 'GS-ORD-' || lpad((floor(random() * 90000) + 10000)::INT::TEXT, 5, '0');

  INSERT INTO public.orders (
    order_reference,
    listing_id,
    buyer_id,
    seller_id,
    price,
    customer_name,
    customer_email,
    customer_phone,
    in_game_ign,
    payment_method,
    payment_status,
    order_status,
    transaction_id,
    notes
  )
  VALUES (
    v_order_ref,
    v_listing.id,
    v_uid,
    v_listing.seller_id,
    v_listing.price,
    left(trim(p_customer_name), 120),
    left(trim(p_customer_email), 160),
    left(trim(p_customer_phone), 40),
    left(trim(coalesce(p_in_game_ign, 'Player_IGN')), 80),
    p_payment_method,
    'pending',
    'verification_pending',
    left(trim(coalesce(nullif(p_transaction_id, ''), 'TXN-' || extract(epoch from NOW())::BIGINT::TEXT)), 120),
    left(trim(coalesce(p_notes, '')), 500)
  )
  RETURNING * INTO v_order;

  UPDATE public.listings
  SET status = 'sold',
      updated_at = NOW()
  WHERE id = v_listing.id;

  INSERT INTO public.notifications (user_id, title, message, type, link)
  VALUES (
    v_listing.seller_id,
    'New Escrow Order Received!',
    'Order ' || v_order_ref || ' placed for "' || v_listing.title || '" (₹' || v_listing.price::TEXT || ').',
    'order',
    'seller_listings'
  );

  RETURN v_order;
END;
$$;

-- Tighten SCAM REPORTS INSERT RLS: non-admins can ONLY submit status = 'pending_review'
DROP POLICY IF EXISTS "Anyone can submit a scam report" ON public.scam_reports;
CREATE POLICY "Users can submit pending scam reports"
  ON public.scam_reports FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (
      public.is_admin() OR (
        status = 'pending_review'
        AND admin_notes IS NULL
        AND verified_at IS NULL
        AND (reporter_id IS NULL OR reporter_id = auth.uid())
      )
    )
  );

-- Explicit RLS policies on DISPUTES table (was enabled with no policies)
DROP POLICY IF EXISTS "Order participants and admins can view disputes" ON public.disputes;
CREATE POLICY "Order participants and admins can view disputes"
  ON public.disputes FOR SELECT
  TO authenticated
  USING (
    initiator_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = disputes.order_id AND (o.buyer_id = auth.uid() OR o.seller_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Order participants can open disputes" ON public.disputes;
CREATE POLICY "Order participants can open disputes"
  ON public.disputes FOR INSERT
  TO authenticated
  WITH CHECK (
    initiator_id = auth.uid()
    AND status = 'open'
    AND EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = disputes.order_id AND (o.buyer_id = auth.uid() OR o.seller_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Only admins can resolve disputes" ON public.disputes;
CREATE POLICY "Only admins can resolve disputes"
  ON public.disputes FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
