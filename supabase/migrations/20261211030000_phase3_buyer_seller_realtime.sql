-- ==============================================================================
-- GAMING STORE - PHASE 3: BUYER & SELLER DASHBOARDS, SECURE OFFERS & LIVE CHAT
-- Migration: 20261211030000_phase3_buyer_seller_realtime.sql
-- ==============================================================================

-- 1. Extend OFFERS table to support 'withdrawn' status & offer history audit trail
ALTER TABLE public.offers
  DROP CONSTRAINT IF EXISTS offers_status_check;

ALTER TABLE public.offers
  ADD CONSTRAINT offers_status_check
  CHECK (status IN ('pending', 'accepted', 'declined', 'countered', 'withdrawn'));

ALTER TABLE public.offers
  DROP CONSTRAINT IF EXISTS offers_buyer_seller_distinct;

ALTER TABLE public.offers
  ADD CONSTRAINT offers_buyer_seller_distinct
  CHECK (buyer_id != seller_id);

CREATE TABLE IF NOT EXISTS public.offer_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id UUID NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  actor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL CHECK (new_status IN ('pending', 'accepted', 'declined', 'countered', 'withdrawn')),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_offer_events_offer_id ON public.offer_events(offer_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_offers_buyer_seller ON public.offers(buyer_id, seller_id, created_at DESC);

-- 2. Extend CONVERSATIONS & add USER BLOCKS / USER REPORTS for secure live chat
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS blocked_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.user_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (blocker_id, blocked_id),
  CHECK (blocker_id != blocked_id)
);

CREATE TABLE IF NOT EXISTS public.user_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reported_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE SET NULL,
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) >= 3),
  details TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'action_taken', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (reporter_id != reported_user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_blocks_pair ON public.user_blocks(blocker_id, blocked_id);
CREATE INDEX IF NOT EXISTS idx_user_reports_status ON public.user_reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read, created_at DESC);

-- 3. Enable RLS on new tables
ALTER TABLE public.offer_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_reports ENABLE ROW LEVEL SECURITY;

-- 4. Tighten OFFERS RLS: prevent unauthorized direct mutations of offer amount, participants, or status
DROP POLICY IF EXISTS "Buyers can create offers" ON public.offers;
DROP POLICY IF EXISTS "Participants can update offer status" ON public.offers;

CREATE POLICY "Buyers can create valid pending offers"
  ON public.offers FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = buyer_id
    AND buyer_id != seller_id
    AND status = 'pending'
    AND offered_price > 0
  );

-- Direct UPDATE on public.offers is restricted to admins only;
-- Buyers and Sellers MUST transition offer status through public.transition_offer_status() RPC.
CREATE POLICY "Admins can manage offers directly"
  ON public.offers FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Offer History RLS
CREATE POLICY "Offer participants and admins can view offer history"
  ON public.offer_events FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.offers o
      WHERE o.id = offer_events.offer_id
        AND (o.buyer_id = auth.uid() OR o.seller_id = auth.uid())
    )
    OR public.is_admin()
  );

-- User Blocks RLS
CREATE POLICY "Users can view their own block relationships"
  ON public.user_blocks FOR SELECT
  TO authenticated
  USING (auth.uid() = blocker_id OR auth.uid() = blocked_id OR public.is_admin());

CREATE POLICY "Users can block another user"
  ON public.user_blocks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = blocker_id AND blocker_id != blocked_id);

CREATE POLICY "Users can unblock users they blocked"
  ON public.user_blocks FOR DELETE
  TO authenticated
  USING (auth.uid() = blocker_id OR public.is_admin());

-- User Reports RLS
CREATE POLICY "Reporters and admins can view user reports"
  ON public.user_reports FOR SELECT
  TO authenticated
  USING (auth.uid() = reporter_id OR public.is_admin());

CREATE POLICY "Authenticated users can report another user"
  ON public.user_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id AND reporter_id != reported_user_id);

CREATE POLICY "Only admins can update user reports"
  ON public.user_reports FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5. Tighten MESSAGES INSERT RLS to block messages in blocked conversations or between blocked users
DROP POLICY IF EXISTS "Only conversation participants can send messages" ON public.messages;

CREATE POLICY "Only authorized active participants can send messages"
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND char_length(trim(message_text)) BETWEEN 1 AND 2000
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND c.status = 'active'
        AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
        AND NOT EXISTS (
          SELECT 1 FROM public.user_blocks b
          WHERE (b.blocker_id = c.buyer_id AND b.blocked_id = c.seller_id)
             OR (b.blocker_id = c.seller_id AND b.blocked_id = c.buyer_id)
        )
    )
  );

-- ==============================================================================
-- 6. SECURE SERVER-SIDE RPC FUNCTIONS (SECURITY DEFINER)
-- ==============================================================================

-- 6A. Submit Offer (Server-validated, logs offer history + notifies seller)
CREATE OR REPLACE FUNCTION public.submit_offer(
  p_listing_id UUID,
  p_offered_price NUMERIC,
  p_message TEXT DEFAULT ''
)
RETURNS public.offers
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_listing RECORD;
  v_offer public.offers;
  v_clean_message TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to submit an offer.';
  END IF;

  IF p_offered_price IS NULL OR p_offered_price <= 0 THEN
    RAISE EXCEPTION 'Offered price must be greater than zero.';
  END IF;

  SELECT id, title, price, seller_id, status
  INTO v_listing
  FROM public.listings
  WHERE id = p_listing_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Listing not found.';
  END IF;

  IF v_listing.status != 'approved' THEN
    RAISE EXCEPTION 'Offers can only be submitted on active approved listings.';
  END IF;

  IF v_listing.seller_id = v_uid THEN
    RAISE EXCEPTION 'Sellers cannot submit offers on their own listings.';
  END IF;

  v_clean_message := left(coalesce(trim(p_message), ''), 500);

  INSERT INTO public.offers (
    listing_id,
    buyer_id,
    seller_id,
    offered_price,
    message,
    status
  )
  VALUES (
    v_listing.id,
    v_uid,
    v_listing.seller_id,
    p_offered_price,
    CASE WHEN v_clean_message = '' THEN 'Submitted an offer of ₹' || p_offered_price::TEXT ELSE v_clean_message END,
    'pending'
  )
  RETURNING * INTO v_offer;

  INSERT INTO public.offer_events (offer_id, actor_id, previous_status, new_status, note)
  VALUES (v_offer.id, v_uid, NULL, 'pending', 'Offer created for ₹' || p_offered_price::TEXT);

  INSERT INTO public.notifications (user_id, title, message, type, link)
  VALUES (
    v_listing.seller_id,
    'New Buyer Offer Received',
    'You received an offer of ₹' || p_offered_price::TEXT || ' for "' || v_listing.title || '".',
    'offer',
    'seller_offers'
  );

  RETURN v_offer;
END;
$$;

-- 6B. Transition Offer Status (Server-enforced state machine; prevents tampering with price/participants)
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
  v_listing_title TEXT;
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

  IF v_offer.status NOT IN ('pending', 'countered') THEN
    RAISE EXCEPTION 'Offer is already finalized (%) and cannot be changed.', v_offer.status;
  END IF;

  -- Authorization rules per transition
  IF p_new_status IN ('accepted', 'declined') THEN
    IF v_uid != v_offer.seller_id AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only the listing seller can accept or reject this offer.';
    END IF;
  ELSIF p_new_status = 'withdrawn' THEN
    IF v_uid != v_offer.buyer_id AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only the buyer who submitted this offer can withdraw it.';
    END IF;
    IF v_offer.status != 'pending' THEN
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
    'pending',
    p_new_status,
    coalesce(nullif(trim(p_note), ''), 'Offer marked as ' || p_new_status)
  );

  SELECT title INTO v_listing_title FROM public.listings WHERE id = v_offer.listing_id;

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

-- 6C. Send Chat Message (Atomic unread increment, validation, block check & notification)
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
    p_offer_amount,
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

-- 6D. Mark Conversation Read (Resets only caller's unread counter)
CREATE OR REPLACE FUNCTION public.mark_conversation_read(p_conversation_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_conv public.conversations;
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  SELECT * INTO v_conv FROM public.conversations WHERE id = p_conversation_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_uid = v_conv.buyer_id THEN
    UPDATE public.conversations SET buyer_unread = 0, updated_at = NOW() WHERE id = p_conversation_id;
  ELSIF v_uid = v_conv.seller_id THEN
    UPDATE public.conversations SET seller_unread = 0, updated_at = NOW() WHERE id = p_conversation_id;
  END IF;
END;
$$;

-- 6E. Block Conversation Counterpart
CREATE OR REPLACE FUNCTION public.block_conversation_user(p_conversation_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_conv public.conversations;
  v_other UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_conv FROM public.conversations WHERE id = p_conversation_id;
  IF NOT FOUND OR (v_uid != v_conv.buyer_id AND v_uid != v_conv.seller_id) THEN
    RAISE EXCEPTION 'Unauthorized conversation access.';
  END IF;

  v_other := CASE WHEN v_uid = v_conv.buyer_id THEN v_conv.seller_id ELSE v_conv.buyer_id END;

  INSERT INTO public.user_blocks (blocker_id, blocked_id)
  VALUES (v_uid, v_other)
  ON CONFLICT (blocker_id, blocked_id) DO NOTHING;

  UPDATE public.conversations
  SET status = 'blocked',
      blocked_by = v_uid,
      updated_at = NOW()
  WHERE id = p_conversation_id;
END;
$$;

-- 6F. Report Conversation Counterpart
CREATE OR REPLACE FUNCTION public.report_conversation_user(
  p_conversation_id UUID,
  p_reason TEXT,
  p_details TEXT DEFAULT ''
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_conv public.conversations;
  v_other UUID;
  v_report_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_conv FROM public.conversations WHERE id = p_conversation_id;
  IF NOT FOUND OR (v_uid != v_conv.buyer_id AND v_uid != v_conv.seller_id) THEN
    RAISE EXCEPTION 'Unauthorized conversation access.';
  END IF;

  v_other := CASE WHEN v_uid = v_conv.buyer_id THEN v_conv.seller_id ELSE v_conv.buyer_id END;

  INSERT INTO public.user_reports (reporter_id, reported_user_id, conversation_id, reason, details)
  VALUES (v_uid, v_other, p_conversation_id, left(trim(p_reason), 200), left(trim(coalesce(p_details, '')), 1000))
  RETURNING id INTO v_report_id;

  UPDATE public.conversations
  SET status = 'reported',
      updated_at = NOW()
  WHERE id = p_conversation_id AND status = 'active';

  RETURN v_report_id;
END;
$$;

-- 7. Enable Supabase Realtime publication on chat, offers, and notifications tables
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.offers;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
