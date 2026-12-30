-- =========================================================
-- EXPERIENCIA COMPLETA DEL CLIENTE
-- Direcciones guardadas, pedidos reales de tienda, pagos/comprobantes,
-- calificaciones e incidencias, notificaciones en dispositivo, familia,
-- citas recurrentes, urgencias 24h, lista de espera, lealtad/membresía,
-- recordatorios de medicamentos y seguimiento/carnet compartibles.
-- =========================================================

BEGIN;

-- 0. Utilidades existentes
-- touch_updated_at() y helpers de rol ya existen en migraciones previas.

-- =========================================================
-- 1. COLUMNAS NUEVAS
-- =========================================================
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS share_token UUID NOT NULL DEFAULT gen_random_uuid();

DO $$
BEGIN
  BEGIN
    ALTER TABLE public.appointments
      ADD CONSTRAINT appointments_payment_status_check
      CHECK (payment_status IN ('pending', 'paid', 'refunded'));
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS appointments_share_token_key ON public.appointments(share_token);

ALTER TABLE public.pets
  ADD COLUMN IF NOT EXISTS share_token UUID NOT NULL DEFAULT gen_random_uuid();

CREATE UNIQUE INDEX IF NOT EXISTS pets_share_token_key ON public.pets(share_token);

ALTER TABLE public.branches
  ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0);

-- =========================================================
-- 2. DIRECCIONES GUARDADAS (Casa / Trabajo / Sucursal / Otra)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.saved_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Casa',
  icon TEXT NOT NULL DEFAULT 'home',
  address TEXT NOT NULL CHECK (length(trim(address)) > 0),
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  notes TEXT,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_addresses_user ON public.saved_addresses(user_id, created_at);

ALTER TABLE public.saved_addresses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "saved_addresses_own" ON public.saved_addresses;
CREATE POLICY "saved_addresses_own" ON public.saved_addresses
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

REVOKE ALL ON TABLE public.saved_addresses FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.saved_addresses TO authenticated;

-- =========================================================
-- 7. MODO FAMILIA
-- =========================================================
CREATE TABLE IF NOT EXISTS public.family_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'accepted' CHECK (status IN ('pending', 'accepted', 'revoked')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(owner_id, member_id),
  CHECK (owner_id <> member_id)
);

ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "family_members_select" ON public.family_members;
CREATE POLICY "family_members_select" ON public.family_members
  FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR member_id = auth.uid() OR public.is_staff());

REVOKE ALL ON TABLE public.family_members FROM anon;
GRANT SELECT ON TABLE public.family_members TO authenticated;

CREATE OR REPLACE FUNCTION public.is_family_of(p_owner UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p_owner = auth.uid() OR EXISTS (
    SELECT 1 FROM public.family_members fm
    WHERE fm.owner_id = p_owner
      AND fm.member_id = auth.uid()
      AND fm.status = 'accepted'
  );
$$;

REVOKE ALL ON FUNCTION public.is_family_of(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_family_of(UUID) TO authenticated;

-- =========================================================
-- 3. PEDIDOS REALES DE TIENDA
-- =========================================================
CREATE TABLE IF NOT EXISTS public.customer_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled')),
  fulfillment TEXT NOT NULL DEFAULT 'pickup' CHECK (fulfillment IN ('pickup', 'delivery')),
  payment_method TEXT NOT NULL DEFAULT 'cash',
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded')),
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  address TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  notes TEXT,
  share_token UUID NOT NULL DEFAULT gen_random_uuid(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customer_orders_client ON public.customer_orders(client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customer_orders_branch ON public.customer_orders(branch_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS customer_orders_share_token_key ON public.customer_orders(share_token);

CREATE TABLE IF NOT EXISTS public.customer_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.customer_orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL DEFAULT 0,
  quantity INT NOT NULL CHECK (quantity > 0),
  has_tax BOOLEAN NOT NULL DEFAULT FALSE,
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  line_subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
  line_tax NUMERIC(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customer_order_items_order ON public.customer_order_items(order_id);

ALTER TABLE public.customer_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "customer_orders_select" ON public.customer_orders;
CREATE POLICY "customer_orders_select" ON public.customer_orders
  FOR SELECT TO authenticated
  USING (
    client_id = auth.uid()
    OR public.is_family_of(client_id)
    OR public.is_staff()
  );

DROP POLICY IF EXISTS "customer_order_items_select" ON public.customer_order_items;
CREATE POLICY "customer_order_items_select" ON public.customer_order_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customer_orders o
      WHERE o.id = customer_order_items.order_id
        AND (o.client_id = auth.uid() OR public.is_family_of(o.client_id) OR public.is_staff())
    )
  );

REVOKE ALL ON TABLE public.customer_orders FROM anon;
REVOKE ALL ON TABLE public.customer_order_items FROM anon;
GRANT SELECT ON TABLE public.customer_orders TO authenticated;
GRANT SELECT ON TABLE public.customer_order_items TO authenticated;

DROP TRIGGER IF EXISTS touch_customer_orders_updated_at ON public.customer_orders;
CREATE TRIGGER touch_customer_orders_updated_at
  BEFORE UPDATE ON public.customer_orders
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- =========================================================
-- 4. COMPROBANTES DE PAGO
-- =========================================================
CREATE TABLE IF NOT EXISTS public.payment_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  order_id UUID REFERENCES public.customer_orders(id) ON DELETE SET NULL,
  concept TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  method TEXT NOT NULL DEFAULT 'online',
  status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'refunded')),
  reference TEXT NOT NULL UNIQUE,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  paid_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_receipts_user ON public.payment_receipts(user_id, paid_at DESC);

ALTER TABLE public.payment_receipts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payment_receipts_select" ON public.payment_receipts;
CREATE POLICY "payment_receipts_select" ON public.payment_receipts
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_family_of(user_id) OR public.is_staff());

REVOKE ALL ON TABLE public.payment_receipts FROM anon;
GRANT SELECT ON TABLE public.payment_receipts TO authenticated;

-- =========================================================
-- 5. CALIFICACIONES E INCIDENCIAS
-- =========================================================
CREATE TABLE IF NOT EXISTS public.appointment_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID NOT NULL UNIQUE REFERENCES public.appointments(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  driver_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  driver_rating INT CHECK (driver_rating BETWEEN 1 AND 5),
  service_rating INT CHECK (service_rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.appointment_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "appointment_reviews_select" ON public.appointment_reviews;
CREATE POLICY "appointment_reviews_select" ON public.appointment_reviews
  FOR SELECT TO authenticated
  USING (client_id = auth.uid() OR public.is_family_of(client_id) OR public.is_staff());

REVOKE ALL ON TABLE public.appointment_reviews FROM anon;
GRANT SELECT ON TABLE public.appointment_reviews TO authenticated;

CREATE TABLE IF NOT EXISTS public.appointment_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'otro',
  description TEXT NOT NULL CHECK (length(trim(description)) > 0),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.appointment_incidents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "appointment_incidents_select" ON public.appointment_incidents;
CREATE POLICY "appointment_incidents_select" ON public.appointment_incidents
  FOR SELECT TO authenticated
  USING (client_id = auth.uid() OR public.is_family_of(client_id) OR public.is_staff());

REVOKE ALL ON TABLE public.appointment_incidents FROM anon;
GRANT SELECT ON TABLE public.appointment_incidents TO authenticated;

-- =========================================================
-- 6. NOTIFICACIONES EN DISPOSITIVO (tokens + preferencias)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.push_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'web',
  device_label TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, token)
);

ALTER TABLE public.push_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "push_tokens_own" ON public.push_tokens;
CREATE POLICY "push_tokens_own" ON public.push_tokens
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

REVOKE ALL ON TABLE public.push_tokens FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.push_tokens TO authenticated;

DROP TRIGGER IF EXISTS touch_push_tokens_updated_at ON public.push_tokens;
CREATE TRIGGER touch_push_tokens_updated_at
  BEFORE UPDATE ON public.push_tokens
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  push_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  reminders_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  orders_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  promotions_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notification_preferences_own" ON public.notification_preferences;
CREATE POLICY "notification_preferences_own" ON public.notification_preferences
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

REVOKE ALL ON TABLE public.notification_preferences FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.notification_preferences TO authenticated;

-- =========================================================
-- 8. RECORDATORIOS DE MEDICAMENTOS
-- =========================================================
CREATE TABLE IF NOT EXISTS public.medication_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pet_id UUID REFERENCES public.pets(id) ON DELETE CASCADE,
  prescription_id UUID REFERENCES public.prescriptions(id) ON DELETE SET NULL,
  medication_name TEXT NOT NULL,
  dosage TEXT,
  reminder_time TIME NOT NULL DEFAULT '09:00',
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_medication_reminders_user ON public.medication_reminders(user_id, active);

ALTER TABLE public.medication_reminders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "medication_reminders_own" ON public.medication_reminders;
CREATE POLICY "medication_reminders_own" ON public.medication_reminders
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

REVOKE ALL ON TABLE public.medication_reminders FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.medication_reminders TO authenticated;

-- =========================================================
-- 9. CITAS RECURRENTES
-- =========================================================
CREATE TABLE IF NOT EXISTS public.recurring_appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  source_appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  service_ids UUID[] NOT NULL DEFAULT '{}',
  duration_minutes INT NOT NULL DEFAULT 30,
  location_type public.appointment_type NOT NULL DEFAULT 'clinic',
  address TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  frequency TEXT NOT NULL DEFAULT 'monthly' CHECK (frequency IN ('weekly', 'biweekly', 'monthly')),
  weekday INT NOT NULL DEFAULT 1 CHECK (weekday BETWEEN 1 AND 7),
  start_time TIME NOT NULL DEFAULT '10:00',
  next_run_date DATE NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'cash',
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recurring_client ON public.recurring_appointments(client_id, is_active);

ALTER TABLE public.recurring_appointments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "recurring_appointments_own" ON public.recurring_appointments;
CREATE POLICY "recurring_appointments_own" ON public.recurring_appointments
  FOR ALL TO authenticated
  USING (client_id = auth.uid())
  WITH CHECK (client_id = auth.uid());

REVOKE ALL ON TABLE public.recurring_appointments FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.recurring_appointments TO authenticated;

DROP TRIGGER IF EXISTS touch_recurring_appointments_updated_at ON public.recurring_appointments;
CREATE TRIGGER touch_recurring_appointments_updated_at
  BEFORE UPDATE ON public.recurring_appointments
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- =========================================================
-- 10. URGENCIAS 24H
-- =========================================================
CREATE TABLE IF NOT EXISTS public.urgent_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pet_id UUID REFERENCES public.pets(id) ON DELETE SET NULL,
  branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
  symptoms TEXT NOT NULL CHECK (length(trim(symptoms)) > 0),
  phone TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'contacted', 'resolved', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_urgent_requests_client ON public.urgent_requests(client_id, created_at DESC);

ALTER TABLE public.urgent_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "urgent_requests_select" ON public.urgent_requests;
CREATE POLICY "urgent_requests_select" ON public.urgent_requests
  FOR SELECT TO authenticated
  USING (client_id = auth.uid() OR public.is_family_of(client_id) OR public.is_staff());

DROP POLICY IF EXISTS "urgent_requests_update_client" ON public.urgent_requests;
CREATE POLICY "urgent_requests_update_client" ON public.urgent_requests
  FOR UPDATE TO authenticated
  USING (client_id = auth.uid())
  WITH CHECK (client_id = auth.uid() AND status IN ('open', 'cancelled'));

REVOKE ALL ON TABLE public.urgent_requests FROM anon;
GRANT SELECT, UPDATE ON TABLE public.urgent_requests TO authenticated;

DROP TRIGGER IF EXISTS touch_urgent_requests_updated_at ON public.urgent_requests;
CREATE TRIGGER touch_urgent_requests_updated_at
  BEFORE UPDATE ON public.urgent_requests
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- =========================================================
-- 11. LISTA DE ESPERA
-- =========================================================
CREATE TABLE IF NOT EXISTS public.waitlist_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pet_id UUID REFERENCES public.pets(id) ON DELETE SET NULL,
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  service_id UUID REFERENCES public.services_catalog(id) ON DELETE SET NULL,
  preferred_date DATE,
  preferred_time_start TIME,
  preferred_time_end TIME,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'notified', 'booked', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_waitlist_client ON public.waitlist_entries(client_id, created_at DESC);

ALTER TABLE public.waitlist_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "waitlist_entries_select" ON public.waitlist_entries;
CREATE POLICY "waitlist_entries_select" ON public.waitlist_entries
  FOR SELECT TO authenticated
  USING (client_id = auth.uid() OR public.is_family_of(client_id) OR public.is_staff());

DROP POLICY IF EXISTS "waitlist_entries_update_client" ON public.waitlist_entries;
CREATE POLICY "waitlist_entries_update_client" ON public.waitlist_entries
  FOR UPDATE TO authenticated
  USING (client_id = auth.uid())
  WITH CHECK (client_id = auth.uid());

REVOKE ALL ON TABLE public.waitlist_entries FROM anon;
GRANT SELECT, UPDATE ON TABLE public.waitlist_entries TO authenticated;

-- =========================================================
-- 12. LEALTAD Y MEMBRESÍA
-- =========================================================
CREATE TABLE IF NOT EXISTS public.loyalty_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  points INT NOT NULL,
  reason TEXT NOT NULL,
  ref_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS loyalty_ledger_unique_ref
  ON public.loyalty_ledger(user_id, reason, ref_id) WHERE ref_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_loyalty_user ON public.loyalty_ledger(user_id, created_at DESC);

ALTER TABLE public.loyalty_ledger ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "loyalty_ledger_select" ON public.loyalty_ledger;
CREATE POLICY "loyalty_ledger_select" ON public.loyalty_ledger
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_staff());

REVOKE ALL ON TABLE public.loyalty_ledger FROM anon;
GRANT SELECT ON TABLE public.loyalty_ledger TO authenticated;

CREATE TABLE IF NOT EXISTS public.customer_memberships (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan TEXT NOT NULL DEFAULT 'prime' CHECK (plan IN ('prime')),
  active_until TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.customer_memberships ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "customer_memberships_select" ON public.customer_memberships;
CREATE POLICY "customer_memberships_select" ON public.customer_memberships
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_staff());

REVOKE ALL ON TABLE public.customer_memberships FROM anon;
GRANT SELECT ON TABLE public.customer_memberships TO authenticated;

-- =========================================================
-- 13. RLS DE MASCOTAS / EXPEDIENTE CON MODO FAMILIA
-- =========================================================
DROP POLICY IF EXISTS "pets_select_owner_or_staff" ON public.pets;
CREATE POLICY "pets_select_owner_or_staff" ON public.pets
  FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR public.is_family_of(owner_id) OR public.is_staff());

DROP POLICY IF EXISTS "pets_update_owner_or_staff" ON public.pets;
CREATE POLICY "pets_update_owner_or_staff" ON public.pets
  FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() OR public.is_family_of(owner_id) OR public.is_staff())
  WITH CHECK (owner_id = auth.uid() OR public.is_family_of(owner_id) OR public.is_staff());

DROP POLICY IF EXISTS "pet_vaccines_select_owner_or_staff" ON public.pet_vaccines;
CREATE POLICY "pet_vaccines_select_owner_or_staff" ON public.pet_vaccines
  FOR SELECT TO authenticated
  USING (
    public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.pets p
      WHERE p.id = pet_vaccines.pet_id AND public.is_family_of(p.owner_id)
    )
  );

DROP POLICY IF EXISTS "pet_dewormings_select_owner_or_staff" ON public.pet_dewormings;
CREATE POLICY "pet_dewormings_select_owner_or_staff" ON public.pet_dewormings
  FOR SELECT TO authenticated
  USING (
    public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.pets p
      WHERE p.id = pet_dewormings.pet_id AND public.is_family_of(p.owner_id)
    )
  );

DROP POLICY IF EXISTS "consultations_select_staff_or_owner" ON public.consultations;
CREATE POLICY "consultations_select_staff_or_owner" ON public.consultations
  FOR SELECT TO authenticated
  USING (
    public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.pets p
      WHERE p.id = consultations.pet_id AND public.is_family_of(p.owner_id)
    )
  );

DROP POLICY IF EXISTS "prescriptions_select_staff_or_owner" ON public.prescriptions;
CREATE POLICY "prescriptions_select_staff_or_owner" ON public.prescriptions
  FOR SELECT TO authenticated
  USING (
    public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.pets p
      WHERE p.id = prescriptions.pet_id AND public.is_family_of(p.owner_id)
    )
  );

-- =========================================================
-- 14. RPC: DIRECCIONES / LEALTAD / MEMBRESÍA
-- =========================================================
CREATE OR REPLACE FUNCTION public.award_points(
  p_user_id UUID,
  p_points INT,
  p_reason TEXT,
  p_ref_id UUID DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS NULL OR p_points IS NULL OR p_points <= 0 THEN
    RETURN;
  END IF;
  INSERT INTO public.loyalty_ledger (user_id, points, reason, ref_id)
  VALUES (p_user_id, p_points, p_reason, p_ref_id)
  ON CONFLICT DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.award_points(UUID, INT, TEXT, UUID) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.get_my_loyalty()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_points INT := 0;
  v_membership public.customer_memberships%ROWTYPE;
  v_ledger JSONB;
  v_tier TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  SELECT COALESCE(SUM(points), 0)::int INTO v_points
  FROM public.loyalty_ledger WHERE user_id = v_uid;

  SELECT * INTO v_membership FROM public.customer_memberships WHERE user_id = v_uid;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', l.id,
    'points', l.points,
    'reason', l.reason,
    'created_at', l.created_at
  ) ORDER BY l.created_at DESC), '[]'::jsonb)
  INTO v_ledger
  FROM (
    SELECT * FROM public.loyalty_ledger
    WHERE user_id = v_uid
    ORDER BY created_at DESC
    LIMIT 20
  ) l;

  v_tier := CASE
    WHEN v_points >= 1000 THEN 'platino'
    WHEN v_points >= 300 THEN 'oro'
    WHEN v_points >= 100 THEN 'plata'
    ELSE 'estandar'
  END;

  RETURN jsonb_build_object(
    'points', v_points,
    'tier', v_tier,
    'is_prime', COALESCE(v_membership.active_until > NOW(), FALSE),
    'membership_plan', v_membership.plan,
    'membership_active_until', v_membership.active_until,
    'ledger', v_ledger
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_loyalty() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_loyalty() TO authenticated;

-- =========================================================
-- 15. RPC: PAGOS Y COMPROBANTES
-- =========================================================
CREATE OR REPLACE FUNCTION public.pay_appointment(p_appointment_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_appt public.appointments%ROWTYPE;
  v_amount NUMERIC(10,2) := 0;
  v_receipt JSONB;
  v_reference TEXT;
  v_pet_name TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  SELECT * INTO v_appt FROM public.appointments WHERE id = p_appointment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cita no existe.';
  END IF;
  IF v_appt.client_id <> v_uid AND NOT public.is_family_of(v_appt.client_id) AND NOT public.is_staff() THEN
    RAISE EXCEPTION 'No puedes pagar esta cita.';
  END IF;
  IF v_appt.status = 'cancelled' THEN
    RAISE EXCEPTION 'La cita está cancelada.';
  END IF;

  SELECT to_jsonb(r) INTO v_receipt
  FROM public.payment_receipts r
  WHERE r.appointment_id = p_appointment_id AND r.status = 'paid'
  ORDER BY r.created_at DESC LIMIT 1;
  IF v_receipt IS NOT NULL THEN
    RETURN v_receipt;
  END IF;

  v_amount := ROUND(COALESCE(v_appt.final_cost, v_appt.estimated_cost, 0), 2);
  v_reference := 'VET-' || to_char(NOW(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  SELECT name INTO v_pet_name FROM public.pets WHERE id = v_appt.pet_id;

  UPDATE public.appointments
  SET payment_status = 'paid', payment_method = 'online'
  WHERE id = p_appointment_id;

  INSERT INTO public.payment_receipts (user_id, appointment_id, concept, amount, method, status, reference, details)
  VALUES (
    v_appt.client_id,
    p_appointment_id,
    'Cita veterinaria · ' || COALESCE(v_pet_name, 'Mascota'),
    v_amount,
    'online',
    'paid',
    v_reference,
    jsonb_build_object(
      'appointment_id', p_appointment_id,
      'scheduled_date', v_appt.scheduled_date,
      'scheduled_start_time', v_appt.scheduled_start_time
    )
  )
  RETURNING to_jsonb(payment_receipts.*) INTO v_receipt;

  INSERT INTO public.notifications (user_id, title, body, kind, link, appointment_id, pet_id)
  VALUES (
    v_appt.client_id,
    'Pago confirmado',
    'Tu cita de ' || COALESCE(v_pet_name, 'tu mascota') || ' quedó pagada. Comprobante ' || v_reference || '.',
    'payment',
    '/client/payments',
    p_appointment_id,
    v_appt.pet_id
  );

  RETURN v_receipt;
END;
$$;

REVOKE ALL ON FUNCTION public.pay_appointment(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.pay_appointment(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.pay_order(p_order_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_order public.customer_orders%ROWTYPE;
  v_receipt JSONB;
  v_reference TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  SELECT * INTO v_order FROM public.customer_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El pedido no existe.';
  END IF;
  IF v_order.client_id <> v_uid AND NOT public.is_family_of(v_order.client_id) AND NOT public.is_staff() THEN
    RAISE EXCEPTION 'No puedes pagar este pedido.';
  END IF;
  IF v_order.status = 'cancelled' THEN
    RAISE EXCEPTION 'El pedido está cancelado.';
  END IF;

  SELECT to_jsonb(r) INTO v_receipt
  FROM public.payment_receipts r
  WHERE r.order_id = p_order_id AND r.status = 'paid'
  ORDER BY r.created_at DESC LIMIT 1;
  IF v_receipt IS NOT NULL THEN
    RETURN v_receipt;
  END IF;

  v_reference := 'PED-' || to_char(NOW(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  UPDATE public.customer_orders
  SET payment_status = 'paid', payment_method = 'online'
  WHERE id = p_order_id;

  INSERT INTO public.payment_receipts (user_id, order_id, concept, amount, method, status, reference, details)
  VALUES (
    v_order.client_id,
    p_order_id,
    'Pedido de tienda',
    v_order.total,
    'online',
    'paid',
    v_reference,
    jsonb_build_object('order_id', p_order_id, 'fulfillment', v_order.fulfillment)
  )
  RETURNING to_jsonb(payment_receipts.*) INTO v_receipt;

  INSERT INTO public.notifications (user_id, title, body, kind, link)
  VALUES (
    v_order.client_id,
    'Pago confirmado',
    'Tu pedido quedó pagado. Comprobante ' || v_reference || '.',
    'payment',
    '/client/orders/' || p_order_id
  );

  RETURN v_receipt;
END;
$$;

REVOKE ALL ON FUNCTION public.pay_order(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.pay_order(UUID) TO authenticated;

-- =========================================================
-- 16. RPC: PEDIDOS DE TIENDA
-- =========================================================
CREATE OR REPLACE FUNCTION public.create_store_order(
  p_branch_id UUID,
  p_items JSONB,
  p_fulfillment TEXT DEFAULT 'pickup',
  p_payment_method TEXT DEFAULT 'cash',
  p_address TEXT DEFAULT NULL,
  p_lat DOUBLE PRECISION DEFAULT NULL,
  p_lng DOUBLE PRECISION DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_branch public.branches%ROWTYPE;
  v_prod public.products%ROWTYPE;
  v_item RECORD;
  v_order_id UUID;
  v_line JSONB;
  v_lines JSONB := '[]'::jsonb;
  v_subtotal NUMERIC(10,2) := 0;
  v_tax NUMERIC(10,2) := 0;
  v_delivery NUMERIC(10,2) := 0;
  v_total NUMERIC(10,2) := 0;
  v_line_sub NUMERIC(10,2);
  v_line_tax NUMERIC(10,2);
  v_fulfillment TEXT := CASE WHEN p_fulfillment = 'delivery' THEN 'delivery' ELSE 'pickup' END;
  v_method TEXT := COALESCE(NULLIF(trim(COALESCE(p_payment_method, '')), ''), 'cash');
  v_paid BOOLEAN := (COALESCE(NULLIF(trim(COALESCE(p_payment_method, '')), ''), 'cash') = 'online');
  v_reference TEXT;
  v_client public.profiles%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión para hacer un pedido.';
  END IF;

  SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id AND is_active = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La sucursal seleccionada no está disponible.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'El carrito está vacío.';
  END IF;

  IF v_fulfillment = 'delivery' AND (p_address IS NULL OR length(trim(p_address)) = 0) THEN
    RAISE EXCEPTION 'Selecciona la dirección de entrega.';
  END IF;

  FOR v_item IN
    SELECT * FROM jsonb_to_recordset(p_items) AS x(product_id UUID, quantity INT)
  LOOP
    IF v_item.product_id IS NULL OR COALESCE(v_item.quantity, 0) <= 0 THEN
      RAISE EXCEPTION 'Hay un producto inválido en tu carrito.';
    END IF;

    SELECT * INTO v_prod FROM public.products WHERE id = v_item.product_id FOR UPDATE;
    IF NOT FOUND OR NOT v_prod.is_active THEN
      RAISE EXCEPTION 'Uno de los productos ya no está disponible.';
    END IF;
    IF v_prod.branch_id <> p_branch_id THEN
      RAISE EXCEPTION 'El producto "%" pertenece a otra sucursal.', v_prod.name;
    END IF;
    IF v_prod.stock < v_item.quantity THEN
      RAISE EXCEPTION 'No hay suficiente inventario de "%" (disponible: %).', v_prod.name, v_prod.stock;
    END IF;

    UPDATE public.products SET stock = stock - v_item.quantity WHERE id = v_prod.id;

    v_line_sub := ROUND(v_prod.price * v_item.quantity, 2);
    v_line_tax := CASE
      WHEN v_prod.has_tax THEN ROUND(v_prod.price * v_item.quantity * v_prod.tax_rate / 100, 2)
      ELSE 0
    END;
    v_subtotal := v_subtotal + v_line_sub;
    v_tax := v_tax + v_line_tax;

    v_lines := v_lines || jsonb_build_object(
      'product_id', v_prod.id,
      'name', v_prod.name,
      'unit_price', v_prod.price,
      'quantity', v_item.quantity,
      'has_tax', v_prod.has_tax,
      'tax_rate', v_prod.tax_rate,
      'line_subtotal', v_line_sub,
      'line_tax', v_line_tax
    );
  END LOOP;

  IF v_fulfillment = 'delivery' THEN
    v_delivery := COALESCE(v_branch.delivery_fee, 0);
  END IF;

  v_total := ROUND(v_subtotal + v_tax + v_delivery, 2);

  INSERT INTO public.customer_orders (
    client_id, branch_id, status, fulfillment, payment_method, payment_status,
    subtotal, tax_amount, delivery_fee, total, address, lat, lng, notes
  ) VALUES (
    v_uid, p_branch_id, 'pending', v_fulfillment, v_method,
    CASE WHEN v_paid THEN 'paid' ELSE 'pending' END,
    v_subtotal, v_tax, v_delivery, v_total,
    CASE WHEN v_fulfillment = 'delivery' THEN p_address ELSE NULL END,
    CASE WHEN v_fulfillment = 'delivery' THEN p_lat ELSE NULL END,
    CASE WHEN v_fulfillment = 'delivery' THEN p_lng ELSE NULL END,
    NULLIF(trim(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_order_id;

  FOR v_line IN SELECT * FROM jsonb_array_elements(v_lines)
  LOOP
    INSERT INTO public.customer_order_items (
      order_id, product_id, name, unit_price, quantity, has_tax, tax_rate, line_subtotal, line_tax
    ) VALUES (
      v_order_id,
      (v_line->>'product_id')::uuid,
      v_line->>'name',
      (v_line->>'unit_price')::numeric,
      (v_line->>'quantity')::int,
      (v_line->>'has_tax')::boolean,
      (v_line->>'tax_rate')::numeric,
      (v_line->>'line_subtotal')::numeric,
      (v_line->>'line_tax')::numeric
    );
  END LOOP;

  SELECT * INTO v_client FROM public.profiles WHERE id = v_uid;

  IF v_paid THEN
    v_reference := 'PED-' || to_char(NOW(), 'YYMMDD') || '-' || upper(substr(replace(v_order_id::text, '-', ''), 1, 8));
    INSERT INTO public.payment_receipts (user_id, order_id, concept, amount, method, status, reference, details)
    VALUES (
      v_uid, v_order_id, 'Pedido de tienda · ' || v_branch.name, v_total, 'online', 'paid', v_reference,
      jsonb_build_object('order_id', v_order_id, 'fulfillment', v_fulfillment)
    );
  END IF;

  INSERT INTO public.notifications (user_id, title, body, kind, link)
  VALUES (
    v_uid,
    'Pedido recibido',
    'Tu pedido en ' || v_branch.name || ' por ' || to_char(v_total, 'FM$999999990.00') ||
      CASE WHEN v_paid THEN ' ya está pagado y en preparación.' ELSE ' está siendo preparado.' END,
    'order',
    '/client/orders/' || v_order_id
  );

  INSERT INTO public.notifications (user_id, title, body, kind, link)
  SELECT
    pr.id,
    'Nuevo pedido de tienda',
    COALESCE(v_client.full_name, 'Un cliente') || ' pidió ' ||
      CASE WHEN v_fulfillment = 'delivery' THEN 'entrega a domicilio' ELSE 'recoger en sucursal' END ||
      ' · ' || to_char(v_total, 'FM$999999990.00'),
    'order',
    '/admin/orders'
  FROM public.profiles pr
  WHERE pr.role IN ('admin', 'manager', 'vet', 'groomer')
    AND (pr.branch_id = p_branch_id OR pr.branch_id IS NULL);

  RETURN v_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_store_order(UUID, JSONB, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_store_order(UUID, JSONB, TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.update_store_order_status(
  p_order_id UUID,
  p_status TEXT
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.customer_orders%ROWTYPE;
  v_label TEXT;
  v_reference TEXT;
  v_points INT;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Solo el personal puede actualizar pedidos.';
  END IF;
  IF p_status NOT IN ('pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled') THEN
    RAISE EXCEPTION 'Estado de pedido inválido.';
  END IF;

  SELECT * INTO v_order FROM public.customer_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El pedido no existe.';
  END IF;
  IF v_order.status = p_status THEN
    RETURN;
  END IF;
  IF v_order.status = 'cancelled' THEN
    RAISE EXCEPTION 'El pedido ya fue cancelado.';
  END IF;

  IF p_status = 'cancelled' THEN
    UPDATE public.products p
    SET stock = p.stock + oi.quantity
    FROM public.customer_order_items oi
    WHERE oi.order_id = p_order_id AND oi.product_id = p.id;

    UPDATE public.payment_receipts SET status = 'refunded'
    WHERE order_id = p_order_id AND status = 'paid';

    UPDATE public.customer_orders
    SET status = 'cancelled',
        payment_status = CASE WHEN payment_status = 'paid' THEN 'refunded' ELSE payment_status END
    WHERE id = p_order_id;
  ELSE
    UPDATE public.customer_orders SET status = p_status WHERE id = p_order_id;

    IF p_status = 'delivered' AND v_order.payment_status = 'pending' THEN
      v_reference := 'PED-' || to_char(NOW(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
      INSERT INTO public.payment_receipts (user_id, order_id, concept, amount, method, status, reference, details)
      VALUES (
        v_order.client_id, p_order_id, 'Pedido de tienda', v_order.total,
        v_order.payment_method, 'paid', v_reference,
        jsonb_build_object('order_id', p_order_id, 'fulfillment', v_order.fulfillment)
      );
      UPDATE public.customer_orders SET payment_status = 'paid' WHERE id = p_order_id;
    END IF;

    IF p_status = 'delivered' THEN
      v_points := GREATEST(1, FLOOR(v_order.total / 10)::int);
      PERFORM public.award_points(v_order.client_id, v_points, 'order_delivered', p_order_id);
    END IF;
  END IF;

  v_label := CASE p_status
    WHEN 'confirmed' THEN 'confirmado'
    WHEN 'preparing' THEN 'en preparación'
    WHEN 'ready' THEN 'listo para recoger'
    WHEN 'out_for_delivery' THEN 'en camino'
    WHEN 'delivered' THEN 'entregado'
    WHEN 'cancelled' THEN 'cancelado'
    ELSE 'recibido'
  END;

  INSERT INTO public.notifications (user_id, title, body, kind, link)
  VALUES (
    v_order.client_id,
    'Tu pedido está ' || v_label,
    'Pedido de tienda actualizado: ' || v_label || '.',
    'order',
    '/client/orders/' || p_order_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.update_store_order_status(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_store_order_status(UUID, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.cancel_store_order(p_order_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.customer_orders%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;
  SELECT * INTO v_order FROM public.customer_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El pedido no existe.';
  END IF;
  IF v_order.client_id <> auth.uid() AND NOT public.is_family_of(v_order.client_id) AND NOT public.is_staff() THEN
    RAISE EXCEPTION 'No puedes cancelar este pedido.';
  END IF;
  IF v_order.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'El pedido ya está en preparación o fue completado; no se puede cancelar.';
  END IF;

  UPDATE public.products p
  SET stock = p.stock + oi.quantity
  FROM public.customer_order_items oi
  WHERE oi.order_id = p_order_id AND oi.product_id = p.id;

  UPDATE public.payment_receipts SET status = 'refunded'
  WHERE order_id = p_order_id AND status = 'paid';

  UPDATE public.customer_orders
  SET status = 'cancelled',
      payment_status = CASE WHEN payment_status = 'paid' THEN 'refunded' ELSE payment_status END
  WHERE id = p_order_id;

  INSERT INTO public.notifications (user_id, title, body, kind, link)
  VALUES (
    v_order.client_id,
    'Pedido cancelado',
    'Tu pedido de tienda fue cancelado.',
    'order',
    '/client/orders'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_store_order(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_store_order(UUID) TO authenticated;

-- =========================================================
-- 17. RPC: CALIFICACIONES E INCIDENCIAS
-- =========================================================
CREATE OR REPLACE FUNCTION public.submit_appointment_review(
  p_appointment_id UUID,
  p_driver_rating INT DEFAULT NULL,
  p_service_rating INT DEFAULT NULL,
  p_comment TEXT DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_appt public.appointments%ROWTYPE;
  v_row public.appointment_reviews%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;
  SELECT * INTO v_appt FROM public.appointments WHERE id = p_appointment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cita no existe.';
  END IF;
  IF v_appt.client_id <> v_uid AND NOT public.is_family_of(v_appt.client_id) THEN
    RAISE EXCEPTION 'No puedes calificar esta cita.';
  END IF;
  IF v_appt.status <> 'completed' THEN
    RAISE EXCEPTION 'Solo puedes calificar una cita completada.';
  END IF;
  IF (p_driver_rating IS NOT NULL AND p_driver_rating NOT BETWEEN 1 AND 5)
     OR (p_service_rating IS NOT NULL AND p_service_rating NOT BETWEEN 1 AND 5) THEN
    RAISE EXCEPTION 'La calificación debe estar entre 1 y 5 estrellas.';
  END IF;
  IF p_driver_rating IS NULL AND p_service_rating IS NULL THEN
    RAISE EXCEPTION 'Selecciona al menos una calificación.';
  END IF;

  INSERT INTO public.appointment_reviews (
    appointment_id, client_id, driver_id, staff_id, driver_rating, service_rating, comment
  ) VALUES (
    p_appointment_id, v_appt.client_id, v_appt.assigned_driver_id, v_appt.assigned_staff_id,
    p_driver_rating, p_service_rating, NULLIF(trim(COALESCE(p_comment, '')), '')
  )
  ON CONFLICT (appointment_id) DO UPDATE SET
    driver_rating = EXCLUDED.driver_rating,
    service_rating = EXCLUDED.service_rating,
    comment = EXCLUDED.comment
  RETURNING * INTO v_row;

  RETURN to_jsonb(v_row);
END;
$$;

REVOKE ALL ON FUNCTION public.submit_appointment_review(UUID, INT, INT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_appointment_review(UUID, INT, INT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_driver_public_rating(p_driver_id UUID)
RETURNS NUMERIC
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ROUND(AVG(driver_rating)::numeric, 1)
  FROM public.appointment_reviews
  WHERE driver_id = p_driver_id AND driver_rating IS NOT NULL;
$$;

REVOKE ALL ON FUNCTION public.get_driver_public_rating(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_driver_public_rating(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_appointment_incident(
  p_appointment_id UUID,
  p_category TEXT,
  p_description TEXT
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_appt public.appointments%ROWTYPE;
  v_id UUID;
  v_pet TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;
  IF p_description IS NULL OR length(trim(p_description)) < 5 THEN
    RAISE EXCEPTION 'Describe la incidencia con un poco más de detalle.';
  END IF;
  SELECT * INTO v_appt FROM public.appointments WHERE id = p_appointment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cita no existe.';
  END IF;
  IF v_appt.client_id <> v_uid AND NOT public.is_family_of(v_appt.client_id) THEN
    RAISE EXCEPTION 'No puedes reportar una incidencia de esta cita.';
  END IF;

  INSERT INTO public.appointment_incidents (appointment_id, client_id, category, description)
  VALUES (
    p_appointment_id, v_appt.client_id,
    COALESCE(NULLIF(trim(p_category), ''), 'otro'),
    trim(p_description)
  )
  RETURNING id INTO v_id;

  SELECT name INTO v_pet FROM public.pets WHERE id = v_appt.pet_id;

  INSERT INTO public.notifications (user_id, title, body, kind, link, appointment_id, pet_id)
  SELECT
    pr.id,
    'Nueva incidencia reportada',
    COALESCE(v_pet, 'Mascota') || ' · ' || COALESCE(NULLIF(trim(p_category), ''), 'otro') || ': ' || left(trim(p_description), 90),
    'incident',
    '/admin/appointments',
    p_appointment_id,
    v_appt.pet_id
  FROM public.profiles pr
  WHERE pr.role IN ('admin', 'manager', 'vet');

  INSERT INTO public.notifications (user_id, title, body, kind, link, appointment_id, pet_id)
  VALUES (
    v_uid,
    'Incidencia recibida',
    'El equipo revisará tu reporte y te contactará.',
    'incident',
    '/client/tracking/' || p_appointment_id,
    p_appointment_id,
    v_appt.pet_id
  );

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_appointment_incident(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_appointment_incident(UUID, TEXT, TEXT) TO authenticated;

-- =========================================================
-- 18. RPC: MEMBRESÍA
-- =========================================================
CREATE OR REPLACE FUNCTION public.activate_membership(p_plan TEXT DEFAULT 'prime')
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_until TIMESTAMP WITH TIME ZONE;
  v_receipt JSONB;
  v_reference TEXT;
  v_membership public.customer_memberships%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;
  IF COALESCE(p_plan, 'prime') <> 'prime' THEN
    RAISE EXCEPTION 'Plan no disponible.';
  END IF;

  SELECT * INTO v_membership FROM public.customer_memberships WHERE user_id = v_uid FOR UPDATE;
  IF FOUND AND v_membership.active_until > NOW() THEN
    v_until := v_membership.active_until + INTERVAL '30 days';
  ELSE
    v_until := NOW() + INTERVAL '30 days';
  END IF;

  INSERT INTO public.customer_memberships (user_id, plan, active_until, updated_at)
  VALUES (v_uid, 'prime', v_until, NOW())
  ON CONFLICT (user_id) DO UPDATE
    SET plan = 'prime', active_until = EXCLUDED.active_until, updated_at = NOW();

  v_reference := 'MEM-' || to_char(NOW(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  INSERT INTO public.payment_receipts (user_id, concept, amount, method, status, reference, details)
  VALUES (
    v_uid, 'Membresía Vet3D Prime (30 días)', 99, 'online', 'paid', v_reference,
    jsonb_build_object('plan', 'prime', 'active_until', v_until)
  )
  RETURNING to_jsonb(payment_receipts.*) INTO v_receipt;

  INSERT INTO public.notifications (user_id, title, body, kind, link)
  VALUES (
    v_uid,
    '¡Bienvenido a Vet3D Prime!',
    'Tu membresía está activa hasta ' || to_char(v_until AT TIME ZONE 'America/Mexico_City', 'DD/MM/YYYY') || '.',
    'membership',
    '/client/profile'
  );

  RETURN jsonb_build_object('receipt', v_receipt, 'active_until', v_until);
END;
$$;

REVOKE ALL ON FUNCTION public.activate_membership(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.activate_membership(TEXT) TO authenticated;

-- =========================================================
-- 19. RPC: MODO FAMILIA
-- =========================================================
CREATE OR REPLACE FUNCTION public.add_family_member(p_email TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_member public.profiles%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;
  IF p_email IS NULL OR length(trim(p_email)) = 0 THEN
    RAISE EXCEPTION 'Escribe el correo de tu familiar.';
  END IF;

  SELECT * INTO v_member FROM public.profiles
  WHERE lower(email) = lower(trim(p_email)) AND role = 'client'
  LIMIT 1;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No encontramos una cuenta de cliente con ese correo.';
  END IF;
  IF v_member.id = v_uid THEN
    RAISE EXCEPTION 'No puedes agregarte a ti mismo.';
  END IF;

  INSERT INTO public.family_members (owner_id, member_id, status)
  VALUES (v_uid, v_member.id, 'accepted')
  ON CONFLICT (owner_id, member_id) DO UPDATE SET status = 'accepted';

  INSERT INTO public.family_members (owner_id, member_id, status)
  VALUES (v_member.id, v_uid, 'accepted')
  ON CONFLICT (owner_id, member_id) DO UPDATE SET status = 'accepted';

  INSERT INTO public.notifications (user_id, title, body, kind, link)
  VALUES (
    v_member.id,
    'Te agregaron a un grupo familiar',
    'Ahora puedes ver y gestionar las mascotas y citas compartidas.',
    'family',
    '/client/pets'
  );

  RETURN jsonb_build_object(
    'id', v_member.id,
    'full_name', v_member.full_name,
    'email', v_member.email,
    'avatar_url', v_member.avatar_url,
    'phone', v_member.phone
  );
END;
$$;

REVOKE ALL ON FUNCTION public.add_family_member(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_family_member(TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.remove_family_member(p_member_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;
  DELETE FROM public.family_members
  WHERE (owner_id = auth.uid() AND member_id = p_member_id)
     OR (owner_id = p_member_id AND member_id = auth.uid());
END;
$$;

REVOKE ALL ON FUNCTION public.remove_family_member(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.remove_family_member(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_family()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', p.id,
    'full_name', p.full_name,
    'email', p.email,
    'avatar_url', p.avatar_url,
    'phone', p.phone
  ) ORDER BY p.full_name), '[]'::jsonb)
  FROM public.family_members fm
  JOIN public.profiles p ON p.id = fm.member_id
  WHERE fm.owner_id = auth.uid() AND fm.status = 'accepted';
$$;

REVOKE ALL ON FUNCTION public.get_my_family() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_family() TO authenticated;

-- =========================================================
-- 20. RPC: CITAS RECURRENTES
-- =========================================================
CREATE OR REPLACE FUNCTION public.recurring_next_date(p_date DATE, p_frequency TEXT)
RETURNS DATE
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_frequency
    WHEN 'weekly' THEN p_date + 7
    WHEN 'biweekly' THEN p_date + 14
    WHEN 'monthly' THEN (p_date + INTERVAL '1 month')::date
    ELSE p_date + 30
  END;
$$;

REVOKE ALL ON FUNCTION public.recurring_next_date(DATE, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recurring_next_date(DATE, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_recurring_from_appointment(
  p_appointment_id UUID,
  p_frequency TEXT
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_appt public.appointments%ROWTYPE;
  v_freq TEXT := CASE WHEN p_frequency IN ('weekly', 'biweekly', 'monthly') THEN p_frequency ELSE 'monthly' END;
  v_services UUID[];
  v_duration INT;
  v_next DATE;
  v_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;
  SELECT * INTO v_appt FROM public.appointments WHERE id = p_appointment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cita no existe.';
  END IF;
  IF v_appt.client_id <> v_uid THEN
    RAISE EXCEPTION 'No puedes programar recurrencia para esta cita.';
  END IF;
  IF v_appt.status = 'cancelled' THEN
    RAISE EXCEPTION 'No puedes repetir una cita cancelada.';
  END IF;

  SELECT COALESCE(array_agg(service_id) FILTER (WHERE service_id IS NOT NULL), '{}'::uuid[])
    INTO v_services
  FROM public.appointment_services WHERE appointment_id = p_appointment_id;

  IF array_length(v_services, 1) IS NULL THEN
    RAISE EXCEPTION 'La cita no tiene servicios para repetir.';
  END IF;

  v_duration := GREATEST(15, (
    EXTRACT(EPOCH FROM (v_appt.scheduled_end_time - v_appt.scheduled_start_time)) / 60
  )::int);
  v_next := public.recurring_next_date(v_appt.scheduled_date, v_freq);

  SELECT id INTO v_id FROM public.recurring_appointments
  WHERE source_appointment_id = p_appointment_id AND client_id = v_uid
  LIMIT 1;

  IF v_id IS NOT NULL THEN
    UPDATE public.recurring_appointments
    SET frequency = v_freq,
        next_run_date = v_next,
        is_active = TRUE,
        duration_minutes = v_duration,
        updated_at = NOW()
    WHERE id = v_id;
    RETURN v_id;
  END IF;

  INSERT INTO public.recurring_appointments (
    client_id, pet_id, branch_id, source_appointment_id, service_ids, duration_minutes,
    location_type, address, lat, lng, frequency, weekday, start_time, next_run_date,
    payment_method, notes
  ) VALUES (
    v_uid, v_appt.pet_id, v_appt.branch_id, p_appointment_id, v_services, v_duration,
    v_appt.location_type, v_appt.address, v_appt.lat, v_appt.lng, v_freq,
    EXTRACT(ISODOW FROM v_appt.scheduled_date)::int, v_appt.scheduled_start_time, v_next,
    v_appt.payment_method, v_appt.notes
  )
  RETURNING id INTO v_id;

  INSERT INTO public.notifications (user_id, title, body, kind, link)
  VALUES (
    v_uid,
    'Cita recurrente activada',
    'Programamos tu próxima cita para el ' || to_char(v_next, 'DD/MM/YYYY') || '. Puedes pausarla cuando quieras.',
    'recurring',
    '/client/recurring'
  );

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_recurring_from_appointment(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_recurring_from_appointment(UUID, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.process_my_recurring_appointments()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_today DATE := (NOW() AT TIME ZONE 'America/Mexico_City')::date;
  v_local_time TIME := (NOW() AT TIME ZONE 'America/Mexico_City')::time;
  v_rule public.recurring_appointments%ROWTYPE;
  v_guard INT;
  v_new_id UUID;
  v_end_time TIME;
  v_created INT := 0;
  v_pet_name TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  FOR v_rule IN
    SELECT * FROM public.recurring_appointments
    WHERE client_id = v_uid AND is_active = TRUE
    ORDER BY next_run_date
    FOR UPDATE
  LOOP
    v_guard := 0;
    WHILE v_rule.next_run_date <= v_today + 14 AND v_guard < 4 LOOP
      v_guard := v_guard + 1;

      IF v_rule.next_run_date < v_today
         OR (v_rule.next_run_date = v_today AND v_rule.start_time <= v_local_time) THEN
        v_rule.next_run_date := public.recurring_next_date(v_rule.next_run_date, v_rule.frequency);
        UPDATE public.recurring_appointments SET next_run_date = v_rule.next_run_date WHERE id = v_rule.id;
        CONTINUE;
      END IF;

      v_end_time := (v_rule.start_time + (GREATEST(15, v_rule.duration_minutes) || ' minutes')::interval)::time;

      BEGIN
        v_new_id := public.create_appointment(
          v_rule.pet_id, v_rule.branch_id, v_rule.service_ids, v_rule.location_type,
          v_rule.address, v_rule.lat, v_rule.lng, NULL,
          v_rule.next_run_date, v_rule.start_time, v_end_time,
          v_rule.notes, v_rule.payment_method, NULL
        );
        v_created := v_created + 1;
        SELECT name INTO v_pet_name FROM public.pets WHERE id = v_rule.pet_id;

        INSERT INTO public.notifications (user_id, title, body, kind, link, appointment_id, pet_id)
        VALUES (
          v_uid,
          'Cita recurrente programada',
          COALESCE(v_pet_name, 'Tu mascota') || ' · ' || to_char(v_rule.next_run_date, 'DD/MM/YYYY') ||
            ' a las ' || to_char(v_rule.start_time, 'HH24:MI'),
          'appointment',
          '/client/tracking/' || v_new_id,
          v_new_id,
          v_rule.pet_id
        );
      EXCEPTION WHEN OTHERS THEN
        -- Sin cupo disponible: se conserva la fecha para reintentar después.
        EXIT;
      END;

      v_rule.next_run_date := public.recurring_next_date(v_rule.next_run_date, v_rule.frequency);
      UPDATE public.recurring_appointments
      SET next_run_date = v_rule.next_run_date
      WHERE id = v_rule.id;
    END LOOP;
  END LOOP;

  RETURN jsonb_build_object('created', v_created);
END;
$$;

REVOKE ALL ON FUNCTION public.process_my_recurring_appointments() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.process_my_recurring_appointments() TO authenticated;

-- =========================================================
-- 21. RPC: URGENCIAS 24H Y LISTA DE ESPERA
-- =========================================================
CREATE OR REPLACE FUNCTION public.create_urgent_request(
  p_pet_id UUID,
  p_branch_id UUID,
  p_symptoms TEXT,
  p_phone TEXT
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_id UUID;
  v_pet public.pets%ROWTYPE;
  v_branch public.branches%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;
  IF p_symptoms IS NULL OR length(trim(p_symptoms)) < 5 THEN
    RAISE EXCEPTION 'Describe los síntomas de tu mascota.';
  END IF;
  IF p_pet_id IS NOT NULL THEN
    SELECT * INTO v_pet FROM public.pets WHERE id = p_pet_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'La mascota no existe.';
    END IF;
    IF NOT public.is_family_of(v_pet.owner_id) AND NOT public.is_staff() THEN
      RAISE EXCEPTION 'La mascota no pertenece a tu cuenta.';
    END IF;
  END IF;
  IF p_branch_id IS NOT NULL THEN
    SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id;
  END IF;

  INSERT INTO public.urgent_requests (client_id, pet_id, branch_id, symptoms, phone)
  VALUES (
    v_uid, p_pet_id, p_branch_id, trim(p_symptoms),
    NULLIF(trim(COALESCE(p_phone, '')), '')
  )
  RETURNING id INTO v_id;

  INSERT INTO public.notifications (user_id, title, body, kind, link)
  VALUES (
    v_uid,
    'Solicitud de urgencia recibida',
    'El equipo de guardia te contactará lo antes posible. Mantén tu teléfono disponible.',
    'urgent',
    '/client/urgent'
  );

  INSERT INTO public.notifications (user_id, title, body, kind, link)
  SELECT
    pr.id,
    'URGENCIA 24H',
    COALESCE(v_pet.name, 'Mascota') || ': ' || left(trim(p_symptoms), 100) ||
      COALESCE(' · Tel: ' || NULLIF(trim(COALESCE(p_phone, '')), ''), ''),
    'urgent',
    '/admin/appointments'
  FROM public.profiles pr
  WHERE pr.role IN ('admin', 'manager', 'vet')
    AND (p_branch_id IS NULL OR pr.branch_id = p_branch_id OR pr.branch_id IS NULL);

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_urgent_request(UUID, UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_urgent_request(UUID, UUID, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.join_waitlist(
  p_branch_id UUID,
  p_pet_id UUID DEFAULT NULL,
  p_service_id UUID DEFAULT NULL,
  p_preferred_date DATE DEFAULT NULL,
  p_preferred_time_start TIME DEFAULT NULL,
  p_preferred_time_end TIME DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_id UUID;
  v_branch public.branches%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;
  SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id AND is_active = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La sucursal no está disponible.';
  END IF;
  IF p_pet_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.pets p WHERE p.id = p_pet_id AND public.is_family_of(p.owner_id)
  ) THEN
    RAISE EXCEPTION 'La mascota no pertenece a tu cuenta.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.waitlist_entries w
    WHERE w.client_id = v_uid AND w.branch_id = p_branch_id
      AND COALESCE(w.preferred_date, CURRENT_DATE) = COALESCE(p_preferred_date, CURRENT_DATE)
      AND w.status = 'waiting'
  ) THEN
    RAISE EXCEPTION 'Ya estás en la lista de espera para esa sucursal y fecha.';
  END IF;

  INSERT INTO public.waitlist_entries (
    client_id, pet_id, branch_id, service_id, preferred_date,
    preferred_time_start, preferred_time_end, notes
  ) VALUES (
    v_uid, p_pet_id, p_branch_id, p_service_id, COALESCE(p_preferred_date, CURRENT_DATE),
    p_preferred_time_start, p_preferred_time_end, NULLIF(trim(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_id;

  INSERT INTO public.notifications (user_id, title, body, kind, link)
  VALUES (
    v_uid,
    'Estás en la lista de espera',
    'Te avisaremos en cuanto se libere un horario en ' || v_branch.name || '.',
    'waitlist',
    '/client/request-service'
  );

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.join_waitlist(UUID, UUID, UUID, DATE, TIME, TIME, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.join_waitlist(UUID, UUID, UUID, DATE, TIME, TIME, TEXT) TO authenticated;

-- =========================================================
-- 22. RPC DE LECTURA: SEGUIMIENTO Y CARNET COMPARTIBLES (PUBLICOS)
-- =========================================================
CREATE OR REPLACE FUNCTION public.get_shared_tracking(p_token UUID)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'id', a.id,
    'status', a.status::text,
    'location_type', a.location_type::text,
    'scheduled_date', a.scheduled_date,
    'scheduled_start_time', a.scheduled_start_time,
    'scheduled_end_time', a.scheduled_end_time,
    'address', a.address,
    'lat', a.lat,
    'lng', a.lng,
    'pet_name', p.name,
    'pet_photo', p.photo_url,
    'species', p.species::text,
    'service_summary', COALESCE((
      SELECT string_agg(aps.service_name, ' + ' ORDER BY aps.created_at)
      FROM public.appointment_services aps
      WHERE aps.appointment_id = a.id
    ), 'Servicio veterinario'),
    'branch_name', b.name,
    'branch_address', b.address,
    'branch_phone', b.phone,
    'branch_lat', b.lat,
    'branch_lng', b.lng,
    'driver_name', d.full_name,
    'driver_photo', d.avatar_url,
    'driver_vehicle', d.vehicle_model,
    'driver_plate', d.license_plate,
    'driver_lat', ts.current_lat,
    'driver_lng', ts.current_lng,
    'driver_heading', ts.heading,
    'tracking_updated_at', ts.updated_at,
    'assigned_driver_id', a.assigned_driver_id
  )
  FROM public.appointments a
  LEFT JOIN public.pets p ON p.id = a.pet_id
  LEFT JOIN public.branches b ON b.id = a.branch_id
  LEFT JOIN public.profiles d ON d.id = a.assigned_driver_id
  LEFT JOIN public.tracking_sessions ts ON ts.appointment_id = a.id
  WHERE a.share_token = p_token
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_shared_tracking(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_shared_tracking(UUID) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_shared_pet_carnet(p_token UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pet public.pets%ROWTYPE;
  v_owner TEXT;
BEGIN
  SELECT * INTO v_pet FROM public.pets WHERE share_token = p_token;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  SELECT split_part(full_name, ' ', 1) INTO v_owner FROM public.profiles WHERE id = v_pet.owner_id;

  RETURN jsonb_build_object(
    'pet', jsonb_build_object(
      'id', v_pet.id,
      'name', v_pet.name,
      'species', v_pet.species::text,
      'breed', v_pet.breed,
      'birth_date', v_pet.birth_date,
      'age', v_pet.age,
      'weight', v_pet.weight,
      'photo_url', v_pet.photo_url,
      'allergies', v_pet.allergies,
      'medical_notes', v_pet.medical_notes,
      'owner_first_name', v_owner,
      'share_token', v_pet.share_token
    ),
    'vaccines', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', v.id,
        'name', v.name,
        'applied_at', v.applied_at,
        'next_due_date', v.next_due_date,
        'notes', v.notes,
        'vet_name', pr.full_name
      ) ORDER BY v.applied_at DESC)
      FROM public.pet_vaccines v
      LEFT JOIN public.profiles pr ON pr.id = v.vet_id
      WHERE v.pet_id = v_pet.id
    ), '[]'::jsonb),
    'dewormings', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', d.id,
        'product_name', d.product_name,
        'applied_at', d.applied_at,
        'next_due_date', d.next_due_date,
        'weight_kg', d.weight_kg,
        'notes', d.notes,
        'vet_name', pr.full_name
      ) ORDER BY d.applied_at DESC)
      FROM public.pet_dewormings d
      LEFT JOIN public.profiles pr ON pr.id = d.vet_id
      WHERE d.pet_id = v_pet.id
    ), '[]'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_shared_pet_carnet(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_shared_pet_carnet(UUID) TO anon, authenticated;

-- =========================================================
-- 23. FUNCIONES EXISTENTES ACTUALIZADAS (FAMILIA + LEALTAD)
-- =========================================================
CREATE OR REPLACE FUNCTION public.get_consultations_feed(p_pet_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'pet_id', c.pet_id,
        'vet_id', c.vet_id,
        'branch_id', c.branch_id,
        'date', c.date,
        'reason', c.reason,
        'diagnosis', c.diagnosis,
        'temperature', c.temperature,
        'weight', c.weight,
        'notes', c.notes,
        'cost', c.cost,
        'vet_name', v.full_name,
        'vet_photo', v.avatar_url
      )
      ORDER BY c.date DESC
    ),
    '[]'::jsonb
  )
  FROM public.consultations c
  LEFT JOIN public.profiles v ON v.id = c.vet_id
  WHERE (p_pet_id IS NULL OR c.pet_id = p_pet_id)
    AND auth.uid() IS NOT NULL
    AND (
      public.is_staff()
      OR EXISTS (
        SELECT 1 FROM public.pets p
        WHERE p.id = c.pet_id AND public.is_family_of(p.owner_id)
      )
    );
$$;

REVOKE ALL ON FUNCTION public.get_consultations_feed(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_consultations_feed(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_pet_carnet(p_pet_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  SELECT owner_id INTO v_owner FROM public.pets WHERE id = p_pet_id;
  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'La mascota no existe.';
  END IF;
  IF NOT public.is_family_of(v_owner) AND NOT public.is_staff() THEN
    RAISE EXCEPTION 'No puedes ver el carnet de esta mascota.';
  END IF;

  RETURN jsonb_build_object(
    'vaccines', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', v.id,
        'pet_id', v.pet_id,
        'name', v.name,
        'applied_at', v.applied_at,
        'next_due_date', v.next_due_date,
        'notes', v.notes,
        'vet_id', v.vet_id,
        'vet_name', pr.full_name,
        'created_at', v.created_at
      ) ORDER BY v.applied_at DESC, v.created_at DESC)
      FROM public.pet_vaccines v
      LEFT JOIN public.profiles pr ON pr.id = v.vet_id
      WHERE v.pet_id = p_pet_id
    ), '[]'::jsonb),
    'dewormings', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', d.id,
        'pet_id', d.pet_id,
        'product_name', d.product_name,
        'applied_at', d.applied_at,
        'next_due_date', d.next_due_date,
        'weight_kg', d.weight_kg,
        'notes', d.notes,
        'vet_id', d.vet_id,
        'vet_name', pr.full_name,
        'created_at', d.created_at
      ) ORDER BY d.applied_at DESC, d.created_at DESC)
      FROM public.pet_dewormings d
      LEFT JOIN public.profiles pr ON pr.id = d.vet_id
      WHERE d.pet_id = p_pet_id
    ), '[]'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_pet_carnet(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_pet_carnet(UUID) TO authenticated;

-- create_appointment con acceso de familia (mismo cálculo de tarifa que la versión vigente)
CREATE OR REPLACE FUNCTION public.create_appointment(
  p_pet_id UUID,
  p_branch_id UUID,
  p_service_ids UUID[],
  p_location_type public.appointment_type,
  p_address TEXT,
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION,
  p_distance_km DOUBLE PRECISION DEFAULT NULL,
  p_scheduled_date DATE DEFAULT NULL,
  p_scheduled_start_time TIME DEFAULT NULL,
  p_scheduled_end_time TIME DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_payment_method TEXT DEFAULT 'cash',
  p_assigned_staff_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_owner UUID;
  v_appointment_id UUID;
  v_subtotal NUMERIC(10,2);
  v_tax NUMERIC(10,2);
  v_fee NUMERIC(10,2) := 0;
  v_distance NUMERIC(10,3) := NULL;
  v_home_mode TEXT := NULL;
  v_home_km_included NUMERIC(6,1) := NULL;
  v_home_extra INT := NULL;
  v_count INT;
  v_staff_role public.user_role;
  v_local_now TIMESTAMP := (NOW() AT TIME ZONE 'America/Mexico_City');
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión para agendar una cita.';
  END IF;

  SELECT owner_id INTO v_owner FROM public.pets WHERE id = p_pet_id;
  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'La mascota seleccionada no existe.';
  END IF;
  IF NOT public.is_family_of(v_owner) AND NOT public.is_staff() THEN
    RAISE EXCEPTION 'No puedes agendar una cita para una mascota que no es tuya.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.branches WHERE id = p_branch_id AND is_active = TRUE) THEN
    RAISE EXCEPTION 'La sucursal seleccionada no está disponible.';
  END IF;

  IF p_service_ids IS NULL OR array_length(p_service_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'Selecciona al menos un servicio.';
  END IF;

  SELECT COUNT(*) INTO v_count
  FROM public.services_catalog
  WHERE id = ANY(p_service_ids) AND is_active = TRUE;
  IF v_count <> array_length(p_service_ids, 1) THEN
    RAISE EXCEPTION 'Uno de los servicios seleccionados no está disponible.';
  END IF;

  IF p_scheduled_date IS NULL OR p_scheduled_start_time IS NULL OR p_scheduled_end_time IS NULL
    OR p_scheduled_end_time <= p_scheduled_start_time THEN
    RAISE EXCEPTION 'El horario seleccionado no es válido.';
  END IF;

  IF (p_scheduled_date + p_scheduled_start_time) <= v_local_now THEN
    RAISE EXCEPTION 'No puedes agendar en un horario que ya pasó.';
  END IF;

  IF NOT public.slot_within_branch_hours(p_branch_id, p_scheduled_date, p_scheduled_start_time, p_scheduled_end_time) THEN
    RAISE EXCEPTION 'El horario está fuera del horario de atención de la sucursal.';
  END IF;

  IF p_assigned_staff_id IS NOT NULL THEN
    SELECT role INTO v_staff_role FROM public.profiles WHERE id = p_assigned_staff_id;
    IF v_staff_role IS NULL OR v_staff_role NOT IN ('admin', 'manager', 'vet', 'groomer') THEN
      RAISE EXCEPTION 'El personal seleccionado no es válido para atender la cita.';
    END IF;
  END IF;

  IF p_location_type = 'home_visit' THEN
    IF p_lat IS NULL OR p_lng IS NULL THEN
      RAISE EXCEPTION 'Selecciona tu dirección en el mapa para calcular la visita a domicilio.';
    END IF;
    SELECT hc.distance_km, hc.fee, hc.mode, hc.km_included, hc.extra_km
      INTO v_distance, v_fee, v_home_mode, v_home_km_included, v_home_extra
    FROM public.home_visit_calc(p_branch_id, p_lat, p_lng, p_distance_km) hc;
    v_fee := COALESCE(v_fee, 0);
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(p_branch_id::text || p_scheduled_date::text));

  IF p_assigned_staff_id IS NOT NULL THEN
    IF NOT public.staff_slot_available(
      p_assigned_staff_id, p_scheduled_date, p_scheduled_start_time, p_scheduled_end_time, p_branch_id, NULL
    ) THEN
      RAISE EXCEPTION 'Ese horario ya no está disponible con el personal seleccionado. Elige otro.';
    END IF;
  ELSE
    IF NOT public.branch_slot_available(
      p_branch_id, p_scheduled_date, p_scheduled_start_time, p_scheduled_end_time, NULL
    ) THEN
      RAISE EXCEPTION 'Ese horario ya no está disponible. Elige otro.';
    END IF;
  END IF;

  SELECT COALESCE(SUM(base_price), 0),
         COALESCE(SUM(CASE WHEN has_tax THEN base_price * tax_rate / 100 ELSE 0 END), 0)
    INTO v_subtotal, v_tax
  FROM public.services_catalog
  WHERE id = ANY(p_service_ids);

  v_subtotal := v_subtotal + v_fee;
  v_tax := ROUND(v_tax + (v_fee * 0.16), 2);

  INSERT INTO public.appointments (
    client_id, pet_id, branch_id, assigned_staff_id, location_type, address, lat, lng,
    scheduled_date, scheduled_start_time, scheduled_end_time, status,
    subtotal, tax_amount, estimated_cost, payment_method, notes, contact_phone,
    home_visit_fee, home_visit_distance_km, home_visit_mode, home_visit_km_included, home_visit_extra_km
  )
  SELECT
    v_owner, p_pet_id, p_branch_id, p_assigned_staff_id, p_location_type, p_address, p_lat, p_lng,
    p_scheduled_date, p_scheduled_start_time, p_scheduled_end_time, 'pending',
    v_subtotal, v_tax, v_subtotal + v_tax, COALESCE(NULLIF(p_payment_method, ''), 'cash'), p_notes, pr.phone,
    v_fee, v_distance, v_home_mode, v_home_km_included, v_home_extra
  FROM public.profiles pr
  WHERE pr.id = v_owner
  RETURNING id INTO v_appointment_id;

  INSERT INTO public.appointment_services (appointment_id, service_id, service_name, price)
  SELECT v_appointment_id, sc.id, sc.title, sc.base_price
  FROM public.services_catalog sc
  WHERE sc.id = ANY(p_service_ids);

  RETURN v_appointment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_appointment(
  UUID, UUID, UUID[], public.appointment_type, TEXT, DOUBLE PRECISION, DOUBLE PRECISION,
  DOUBLE PRECISION, DATE, TIME, TIME, TEXT, TEXT, UUID
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_appointment(
  UUID, UUID, UUID[], public.appointment_type, TEXT, DOUBLE PRECISION, DOUBLE PRECISION,
  DOUBLE PRECISION, DATE, TIME, TIME, TEXT, TEXT, UUID
) TO authenticated;

-- get_appointments_feed con familia, estado de pago, share_token y rating del chofer
CREATE OR REPLACE FUNCTION public.get_appointments_feed()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(item ORDER BY item->>'created_at' DESC), '[]'::jsonb)
  FROM (
    SELECT jsonb_build_object(
      'id', a.id,
      'client_id', a.client_id,
      'pet_id', a.pet_id,
      'branch_id', a.branch_id,
      'branch_name', b.name,
      'branch_address', b.address,
      'branch_lat', b.lat,
      'branch_lng', b.lng,
      'assigned_staff_id', a.assigned_staff_id,
      'assigned_driver_id', a.assigned_driver_id,
      'driver_accepted_at', a.driver_accepted_at,
      'location_type', a.location_type::text,
      'address', a.address,
      'lat', a.lat,
      'lng', a.lng,
      'scheduled_date', a.scheduled_date,
      'scheduled_start_time', a.scheduled_start_time,
      'scheduled_end_time', a.scheduled_end_time,
      'status', a.status::text,
      'subtotal', a.subtotal,
      'tax_amount', a.tax_amount,
      'estimated_cost', a.estimated_cost,
      'final_cost', a.final_cost,
      'home_visit_fee', a.home_visit_fee,
      'home_visit_distance_km', a.home_visit_distance_km,
      'home_visit_mode', a.home_visit_mode,
      'home_visit_km_included', a.home_visit_km_included,
      'home_visit_extra_km', a.home_visit_extra_km,
      'payment_method', a.payment_method,
      'payment_status', a.payment_status,
      'share_token', a.share_token,
      'notes', a.notes,
      'cancelled_reason', a.cancelled_reason,
      'created_at', a.created_at,
      'started_at', a.started_at,
      'completed_at', a.completed_at
    ) || jsonb_build_object(
      'pet_name', p.name,
      'pet_photo', p.photo_url,
      'species', p.species::text,
      'breed', p.breed,
      'pet_age', p.age,
      'pet_weight', p.weight,
      'pet_allergies', p.allergies,
      'owner_name', c.full_name,
      'owner_phone', COALESCE(a.contact_phone, c.phone),
      'owner_photo', c.avatar_url,
      'owner_address', COALESCE(a.address, c.address),
      'assigned_vet_name', s.full_name,
      'assigned_vet_photo', s.avatar_url,
      'driver_name', d.full_name,
      'driver_phone', d.phone,
      'driver_photo', d.avatar_url,
      'driver_vehicle', d.vehicle_model,
      'driver_plate', d.license_plate,
      'driver_rating', (
        SELECT ROUND(AVG(r.driver_rating)::numeric, 1)
        FROM public.appointment_reviews r
        WHERE r.driver_id = a.assigned_driver_id AND r.driver_rating IS NOT NULL
      ),
      'driver_lat', ts.current_lat,
      'driver_lng', ts.current_lng,
      'driver_heading', ts.heading,
      'driver_speed', ts.speed,
      'tracking_updated_at', ts.updated_at,
      'services', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'id', aps.service_id,
          'name', aps.service_name,
          'price', aps.price,
          'category', sc.category::text,
          'icon', sc.icon,
          'duration_minutes', sc.duration_minutes
        ) ORDER BY aps.created_at)
        FROM public.appointment_services aps
        LEFT JOIN public.services_catalog sc ON sc.id = aps.service_id
        WHERE aps.appointment_id = a.id
      ), '[]'::jsonb),
      'service_summary', COALESCE((
        SELECT string_agg(aps.service_name, ' + ' ORDER BY aps.created_at)
        FROM public.appointment_services aps
        WHERE aps.appointment_id = a.id
      ), 'Servicio veterinario'),
      'status_history', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'status', h.status::text,
          'note', h.note,
          'created_at', h.created_at,
          'changed_by', h.changed_by
        ) ORDER BY h.created_at DESC)
        FROM public.appointment_status_history h
        WHERE h.appointment_id = a.id
      ), '[]'::jsonb)
    ) AS item
    FROM public.appointments a
    LEFT JOIN public.pets p ON p.id = a.pet_id
    LEFT JOIN public.profiles c ON c.id = a.client_id
    LEFT JOIN public.profiles s ON s.id = a.assigned_staff_id
    LEFT JOIN public.profiles d ON d.id = a.assigned_driver_id
    LEFT JOIN public.branches b ON b.id = a.branch_id
    LEFT JOIN public.tracking_sessions ts ON ts.appointment_id = a.id
    WHERE auth.uid() IS NOT NULL
      AND (
        public.is_staff()
        OR a.client_id = auth.uid()
        OR public.is_family_of(a.client_id)
        OR a.assigned_driver_id = auth.uid()
        OR a.assigned_staff_id = auth.uid()
      )
  ) sub;
$$;

REVOKE ALL ON FUNCTION public.get_appointments_feed() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_appointments_feed() TO authenticated;

-- =========================================================
-- 24. TRIGGER DE PUNTOS AL COMPLETAR CITA
-- =========================================================
CREATE OR REPLACE FUNCTION public.award_points_on_appointment_complete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
    PERFORM public.award_points(
      NEW.client_id,
      GREATEST(1, FLOOR(COALESCE(NEW.final_cost, NEW.estimated_cost, 0) / 10)::int),
      'appointment_completed',
      NEW.id
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS award_points_appointment_complete ON public.appointments;
CREATE TRIGGER award_points_appointment_complete
  AFTER UPDATE OF status ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.award_points_on_appointment_complete();

-- =========================================================
-- 25. REALTIME
-- =========================================================
DO $$
DECLARE
  t TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH t IN ARRAY ARRAY[
      'customer_orders', 'customer_order_items', 'payment_receipts',
      'appointment_reviews', 'appointment_incidents', 'recurring_appointments',
      'urgent_requests', 'waitlist_entries'
    ]
    LOOP
      IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
      ) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
      END IF;
    END LOOP;
  END IF;
END $$;

COMMIT;
