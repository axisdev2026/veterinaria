-- =========================================================
-- RRHH: esquemas de pago (sueldo, honorarios o mixto),
-- cálculo de comisiones desde citas completadas y pagos.
-- =========================================================

BEGIN;

-- Función de updated_at
CREATE OR REPLACE FUNCTION public.touch_hr_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.touch_hr_updated_at() FROM PUBLIC;

-- 1. Expediente de compensación del personal
CREATE TABLE IF NOT EXISTS public.staff_hr_profiles (
  staff_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  position_title TEXT,
  employment_type TEXT NOT NULL DEFAULT 'salary'
    CHECK (employment_type IN ('salary', 'honorarios', 'mixed')),
  base_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (base_amount >= 0),
  pay_frequency TEXT NOT NULL DEFAULT 'biweekly'
    CHECK (pay_frequency IN ('weekly', 'biweekly', 'monthly')),
  commission_rate NUMERIC(5,2) NOT NULL DEFAULT 0
    CHECK (commission_rate >= 0 AND commission_rate <= 100),
  per_service_fee NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (per_service_fee >= 0),
  hire_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT,
  payment_details TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_staff_hr_touch ON public.staff_hr_profiles;
CREATE TRIGGER trg_staff_hr_touch
  BEFORE UPDATE ON public.staff_hr_profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_hr_updated_at();

-- 2. Pagos de nómina/honorarios registrados
CREATE TABLE IF NOT EXISTS public.staff_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  base_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  services_count INT NOT NULL DEFAULT 0,
  sales_total NUMERIC(12,2) NOT NULL DEFAULT 0,
  commission_total NUMERIC(12,2) NOT NULL DEFAULT 0,
  service_fee_total NUMERIC(12,2) NOT NULL DEFAULT 0,
  bonus NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (bonus >= 0),
  deduction NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (deduction >= 0),
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid')),
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  payment_method TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT staff_payments_period_check CHECK (period_end >= period_start),
  CONSTRAINT staff_payments_unique_period UNIQUE (staff_id, period_start, period_end)
);

CREATE INDEX IF NOT EXISTS idx_staff_payments_staff_paid
  ON public.staff_payments (staff_id, paid_at DESC);
CREATE INDEX IF NOT EXISTS idx_appointments_payroll_completed
  ON public.appointments (scheduled_date)
  WHERE status = 'completed';

-- 3. RLS
ALTER TABLE public.staff_hr_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_hr_select_own_or_manager" ON public.staff_hr_profiles;
CREATE POLICY "staff_hr_select_own_or_manager" ON public.staff_hr_profiles
  FOR SELECT TO authenticated
  USING (staff_id = auth.uid() OR public.is_manager());

DROP POLICY IF EXISTS "staff_hr_write_manager" ON public.staff_hr_profiles;
CREATE POLICY "staff_hr_write_manager" ON public.staff_hr_profiles
  FOR ALL TO authenticated
  USING (public.is_manager())
  WITH CHECK (public.is_manager());

DROP POLICY IF EXISTS "staff_payments_select_own_or_manager" ON public.staff_payments;
CREATE POLICY "staff_payments_select_own_or_manager" ON public.staff_payments
  FOR SELECT TO authenticated
  USING (staff_id = auth.uid() OR public.is_manager());

DROP POLICY IF EXISTS "staff_payments_write_manager" ON public.staff_payments;
CREATE POLICY "staff_payments_write_manager" ON public.staff_payments
  FOR ALL TO authenticated
  USING (public.is_manager())
  WITH CHECK (public.is_manager());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff_hr_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff_payments TO authenticated;

-- 4. Helpers de cálculo
CREATE OR REPLACE FUNCTION public.hr_frequency_days(p_frequency TEXT)
RETURNS INT
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE p_frequency WHEN 'weekly' THEN 7 WHEN 'monthly' THEN 30 ELSE 15 END;
$$;

CREATE OR REPLACE FUNCTION public.hr_base_for_period(
  p_base NUMERIC,
  p_frequency TEXT,
  p_start DATE,
  p_end DATE
) RETURNS NUMERIC
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT ROUND(
    COALESCE(p_base, 0) * GREATEST(1, (p_end - p_start + 1))::numeric
      / public.hr_frequency_days(p_frequency),
    2
  );
$$;

REVOKE ALL ON FUNCTION public.hr_frequency_days(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.hr_base_for_period(NUMERIC, TEXT, DATE, DATE) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.hr_earnings_for_period(
  p_staff_id UUID,
  p_start DATE,
  p_end DATE
) RETURNS TABLE (
  services_count INT,
  sales_total NUMERIC,
  commission_total NUMERIC,
  service_fee_total NUMERIC
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rate NUMERIC := 0;
  v_fee NUMERIC := 0;
  v_type TEXT := 'salary';
  v_count INT := 0;
  v_sales NUMERIC := 0;
  v_comm NUMERIC := 0;
  v_fee_total NUMERIC := 0;
BEGIN
  SELECT COALESCE(hr.commission_rate, 0),
         COALESCE(hr.per_service_fee, 0),
         COALESCE(hr.employment_type, 'salary')
  INTO v_rate, v_fee, v_type
  FROM public.staff_hr_profiles hr
  WHERE hr.staff_id = p_staff_id;

  SELECT COUNT(*)::int,
         COALESCE(ROUND(SUM(COALESCE(a.final_cost, a.estimated_cost, 0)), 2), 0)
  INTO v_count, v_sales
  FROM public.appointments a
  WHERE a.status = 'completed'
    AND a.scheduled_date BETWEEN p_start AND p_end
    AND (a.assigned_staff_id = p_staff_id OR a.assigned_driver_id = p_staff_id);

  IF v_type IN ('honorarios', 'mixed') THEN
    v_comm := ROUND(COALESCE(v_sales, 0) * v_rate / 100, 2);
    v_fee_total := ROUND(COALESCE(v_count, 0) * v_fee, 2);
  ELSE
    v_comm := 0;
    v_fee_total := 0;
  END IF;

  services_count := COALESCE(v_count, 0);
  sales_total := COALESCE(v_sales, 0);
  commission_total := COALESCE(v_comm, 0);
  service_fee_total := COALESCE(v_fee_total, 0);
  RETURN NEXT;
  RETURN;
END;
$$;

REVOKE ALL ON FUNCTION public.hr_earnings_for_period(UUID, DATE, DATE) FROM PUBLIC;

-- 5. Vista previa de nómina para admin/gerente
CREATE OR REPLACE FUNCTION public.get_payroll_preview(
  p_period_start DATE,
  p_period_end DATE
) RETURNS TABLE (
  staff_id UUID,
  full_name TEXT,
  email TEXT,
  role public.user_role,
  branch_id UUID,
  position_title TEXT,
  employment_type TEXT,
  pay_frequency TEXT,
  base_amount NUMERIC,
  base_for_period NUMERIC,
  commission_rate NUMERIC,
  per_service_fee NUMERIC,
  services_count INT,
  sales_total NUMERIC,
  commission_total NUMERIC,
  service_fee_total NUMERIC,
  total_estimated NUMERIC,
  hr_status TEXT,
  payment_id UUID,
  payment_total NUMERIC,
  payment_paid_at TIMESTAMPTZ,
  payment_method TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_manager() THEN
    RAISE EXCEPTION 'Solo administradores y gerentes pueden consultar la nómina.';
  END IF;

  IF p_period_start IS NULL OR p_period_end IS NULL OR p_period_end < p_period_start THEN
    RAISE EXCEPTION 'Selecciona un rango de fechas válido.';
  END IF;

  RETURN QUERY
  SELECT
    pr.id,
    pr.full_name,
    pr.email,
    pr.role,
    pr.branch_id,
    hr.position_title,
    COALESCE(hr.employment_type, 'salary'),
    COALESCE(hr.pay_frequency, 'biweekly'),
    COALESCE(hr.base_amount, 0),
    CASE
      WHEN COALESCE(hr.employment_type, 'salary') IN ('salary', 'mixed')
      THEN public.hr_base_for_period(
        COALESCE(hr.base_amount, 0),
        COALESCE(hr.pay_frequency, 'biweekly'),
        p_period_start,
        p_period_end
      )
      ELSE 0
    END,
    COALESCE(hr.commission_rate, 0),
    COALESCE(hr.per_service_fee, 0),
    e.services_count,
    e.sales_total,
    e.commission_total,
    e.service_fee_total,
    CASE
      WHEN COALESCE(hr.employment_type, 'salary') IN ('salary', 'mixed')
      THEN public.hr_base_for_period(
        COALESCE(hr.base_amount, 0),
        COALESCE(hr.pay_frequency, 'biweekly'),
        p_period_start,
        p_period_end
      )
      ELSE 0
    END + e.commission_total + e.service_fee_total,
    COALESCE(hr.status, 'active'),
    pay.id,
    pay.total_amount,
    pay.paid_at,
    pay.payment_method
  FROM public.profiles pr
  LEFT JOIN public.staff_hr_profiles hr ON hr.staff_id = pr.id
  CROSS JOIN LATERAL public.hr_earnings_for_period(pr.id, p_period_start, p_period_end) e
  LEFT JOIN public.staff_payments pay
    ON pay.staff_id = pr.id
   AND pay.period_start = p_period_start
   AND pay.period_end = p_period_end
  WHERE pr.role IN ('admin', 'manager', 'vet', 'groomer', 'driver')
  ORDER BY pr.full_name;
END;
$$;

REVOKE ALL ON FUNCTION public.get_payroll_preview(DATE, DATE) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_payroll_preview(DATE, DATE) TO authenticated;

-- 6. Registrar pago de nómina (calcula montos desde la operación real)
CREATE OR REPLACE FUNCTION public.register_staff_payment(
  p_staff_id UUID,
  p_period_start DATE,
  p_period_end DATE,
  p_bonus NUMERIC DEFAULT 0,
  p_deduction NUMERIC DEFAULT 0,
  p_payment_method TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
) RETURNS public.staff_payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_hr public.staff_hr_profiles%ROWTYPE;
  v_e RECORD;
  v_type TEXT;
  v_base NUMERIC := 0;
  v_total NUMERIC;
  v_row public.staff_payments%ROWTYPE;
BEGIN
  IF NOT public.is_manager() THEN
    RAISE EXCEPTION 'Solo administradores y gerentes pueden registrar pagos.';
  END IF;

  IF p_period_start IS NULL OR p_period_end IS NULL OR p_period_end < p_period_start THEN
    RAISE EXCEPTION 'Selecciona un rango de fechas válido.';
  END IF;

  IF COALESCE(p_bonus, 0) < 0 OR COALESCE(p_deduction, 0) < 0 THEN
    RAISE EXCEPTION 'Bonos y deducciones deben ser montos positivos.';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = p_staff_id;
  IF NOT FOUND OR v_profile.role NOT IN ('admin', 'manager', 'vet', 'groomer', 'driver') THEN
    RAISE EXCEPTION 'El integrante del personal no existe.';
  END IF;

  SELECT * INTO v_hr FROM public.staff_hr_profiles WHERE staff_id = p_staff_id;
  v_type := COALESCE(v_hr.employment_type, 'salary');

  IF v_type IN ('salary', 'mixed') THEN
    v_base := public.hr_base_for_period(
      COALESCE(v_hr.base_amount, 0),
      COALESCE(v_hr.pay_frequency, 'biweekly'),
      p_period_start,
      p_period_end
    );
  END IF;

  SELECT * INTO v_e FROM public.hr_earnings_for_period(p_staff_id, p_period_start, p_period_end);

  v_total := GREATEST(
    0,
    ROUND(
      v_base
      + COALESCE(v_e.commission_total, 0)
      + COALESCE(v_e.service_fee_total, 0)
      + COALESCE(p_bonus, 0)
      - COALESCE(p_deduction, 0),
      2
    )
  );

  INSERT INTO public.staff_payments (
    staff_id, period_start, period_end, base_amount, services_count, sales_total,
    commission_total, service_fee_total, bonus, deduction, total_amount,
    paid_at, payment_method, notes, created_by
  ) VALUES (
    p_staff_id, p_period_start, p_period_end, v_base,
    COALESCE(v_e.services_count, 0), COALESCE(v_e.sales_total, 0),
    COALESCE(v_e.commission_total, 0), COALESCE(v_e.service_fee_total, 0),
    COALESCE(p_bonus, 0), COALESCE(p_deduction, 0), v_total,
    NOW(),
    NULLIF(TRIM(COALESCE(p_payment_method, '')), ''),
    NULLIF(TRIM(COALESCE(p_notes, '')), ''),
    auth.uid()
  )
  ON CONFLICT (staff_id, period_start, period_end) DO UPDATE SET
    base_amount = EXCLUDED.base_amount,
    services_count = EXCLUDED.services_count,
    sales_total = EXCLUDED.sales_total,
    commission_total = EXCLUDED.commission_total,
    service_fee_total = EXCLUDED.service_fee_total,
    bonus = EXCLUDED.bonus,
    deduction = EXCLUDED.deduction,
    total_amount = EXCLUDED.total_amount,
    paid_at = NOW(),
    payment_method = EXCLUDED.payment_method,
    notes = EXCLUDED.notes,
    created_by = auth.uid()
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.register_staff_payment(UUID, DATE, DATE, NUMERIC, NUMERIC, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_staff_payment(UUID, DATE, DATE, NUMERIC, NUMERIC, TEXT, TEXT) TO authenticated;

-- 7. Panel de ingresos del propio integrante
CREATE OR REPLACE FUNCTION public.get_my_hr_dashboard()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_today DATE := (NOW() AT TIME ZONE 'America/Mexico_City')::date;
  v_hr public.staff_hr_profiles%ROWTYPE;
  v_freq TEXT := 'biweekly';
  v_type TEXT := 'salary';
  v_start DATE;
  v_end DATE;
  v_e RECORD;
  v_base NUMERIC := 0;
  v_est NUMERIC := 0;
  v_pay public.staff_payments%ROWTYPE;
  v_payments JSONB;
  v_month_start DATE := date_trunc('month', v_today)::date;
  v_month_end DATE := (date_trunc('month', v_today) + interval '1 month - 1 day')::date;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  SELECT * INTO v_hr FROM public.staff_hr_profiles WHERE staff_id = v_uid;
  IF FOUND THEN
    v_freq := COALESCE(v_hr.pay_frequency, 'biweekly');
    v_type := COALESCE(v_hr.employment_type, 'salary');
  END IF;

  IF v_freq = 'weekly' THEN
    v_start := date_trunc('week', v_today)::date;
    v_end := v_start + 6;
  ELSIF v_freq = 'monthly' THEN
    v_start := v_month_start;
    v_end := v_month_end;
  ELSE
    IF EXTRACT(DAY FROM v_today) <= 15 THEN
      v_start := v_month_start;
      v_end := v_month_start + 14;
    ELSE
      v_start := v_month_start + 15;
      v_end := v_month_end;
    END IF;
  END IF;

  SELECT * INTO v_e FROM public.hr_earnings_for_period(v_uid, v_start, v_end);

  IF v_type IN ('salary', 'mixed') THEN
    v_base := public.hr_base_for_period(
      COALESCE(v_hr.base_amount, 0),
      v_freq,
      v_start,
      v_end
    );
  END IF;

  v_est := COALESCE(v_base, 0)
    + COALESCE(v_e.commission_total, 0)
    + COALESCE(v_e.service_fee_total, 0);

  SELECT * INTO v_pay
  FROM public.staff_payments
  WHERE staff_id = v_uid AND period_start = v_start AND period_end = v_end;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', p.id,
    'period_start', p.period_start,
    'period_end', p.period_end,
    'base_amount', p.base_amount,
    'services_count', p.services_count,
    'commission_total', p.commission_total,
    'service_fee_total', p.service_fee_total,
    'bonus', p.bonus,
    'deduction', p.deduction,
    'total_amount', p.total_amount,
    'payment_method', p.payment_method,
    'paid_at', p.paid_at,
    'notes', p.notes
  ) ORDER BY p.paid_at DESC), '[]'::jsonb)
  INTO v_payments
  FROM (
    SELECT * FROM public.staff_payments
    WHERE staff_id = v_uid
    ORDER BY paid_at DESC
    LIMIT 12
  ) p;

  RETURN jsonb_build_object(
    'profile', CASE WHEN v_hr.staff_id IS NULL THEN NULL ELSE to_jsonb(v_hr) END,
    'role', (SELECT role FROM public.profiles WHERE id = v_uid),
    'period_start', v_start,
    'period_end', v_end,
    'base_for_period', v_base,
    'services_count', COALESCE(v_e.services_count, 0),
    'sales_total', COALESCE(v_e.sales_total, 0),
    'commission_total', COALESCE(v_e.commission_total, 0),
    'service_fee_total', COALESCE(v_e.service_fee_total, 0),
    'total_estimated', v_est,
    'paid_in_period', v_pay.total_amount,
    'paid_at', v_pay.paid_at,
    'payments', v_payments,
    'lifetime_services', (
      SELECT COUNT(*)
      FROM public.appointments a
      WHERE a.status = 'completed'
        AND (a.assigned_staff_id = v_uid OR a.assigned_driver_id = v_uid)
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_hr_dashboard() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_hr_dashboard() TO authenticated;

-- 8. Realtime para actualizar paneles y nómina en vivo
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'staff_hr_profiles'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.staff_hr_profiles;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'staff_payments'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.staff_payments;
    END IF;
  END IF;
END $$;

COMMIT;
