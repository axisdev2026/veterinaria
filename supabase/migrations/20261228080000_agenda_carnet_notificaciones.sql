-- =========================================================
-- AGENDA REAL, CARNET DE SALUD Y CENTRO DE NOTIFICACIONES
-- Todo dentro del sistema (sin depender de WhatsApp).
-- =========================================================

BEGIN;

-- 1. Horario de atención configurable por sucursal
ALTER TABLE public.branches
  ADD COLUMN IF NOT EXISTS open_time TIME NOT NULL DEFAULT '09:00',
  ADD COLUMN IF NOT EXISTS close_time TIME NOT NULL DEFAULT '19:00',
  ADD COLUMN IF NOT EXISTS working_days INT[] NOT NULL DEFAULT ARRAY[1,2,3,4,5,6];

-- 2. Vacunas y desparasitaciones (carnet de salud)
CREATE TABLE IF NOT EXISTS public.pet_vaccines (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pet_id UUID REFERENCES public.pets(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  applied_at DATE NOT NULL DEFAULT CURRENT_DATE,
  next_due_date DATE,
  notes TEXT,
  vet_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pet_vaccines_pet
  ON public.pet_vaccines(pet_id, applied_at DESC);

CREATE TABLE IF NOT EXISTS public.pet_dewormings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pet_id UUID REFERENCES public.pets(id) ON DELETE CASCADE NOT NULL,
  product_name TEXT NOT NULL CHECK (length(trim(product_name)) > 0),
  applied_at DATE NOT NULL DEFAULT CURRENT_DATE,
  next_due_date DATE,
  weight_kg NUMERIC(6,2),
  notes TEXT,
  vet_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pet_dewormings_pet
  ON public.pet_dewormings(pet_id, applied_at DESC);

-- 3. Notificaciones internas
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  kind TEXT NOT NULL DEFAULT 'system',
  link TEXT,
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE CASCADE,
  pet_id UUID REFERENCES public.pets(id) ON DELETE CASCADE,
  due_at TIMESTAMP WITH TIME ZONE,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user
  ON public.notifications(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_unread
  ON public.notifications(user_id) WHERE read_at IS NULL;

-- 4. RLS
ALTER TABLE public.pet_vaccines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_dewormings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pet_vaccines_select_owner_or_staff" ON public.pet_vaccines;
CREATE POLICY "pet_vaccines_select_owner_or_staff" ON public.pet_vaccines
  FOR SELECT TO authenticated
  USING (
    public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.pets p
      WHERE p.id = pet_vaccines.pet_id AND p.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "pet_vaccines_write_clinical" ON public.pet_vaccines;
CREATE POLICY "pet_vaccines_write_clinical" ON public.pet_vaccines
  FOR ALL TO authenticated
  USING (public.is_clinical_staff())
  WITH CHECK (public.is_clinical_staff());

DROP POLICY IF EXISTS "pet_dewormings_select_owner_or_staff" ON public.pet_dewormings;
CREATE POLICY "pet_dewormings_select_owner_or_staff" ON public.pet_dewormings
  FOR SELECT TO authenticated
  USING (
    public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.pets p
      WHERE p.id = pet_dewormings.pet_id AND p.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "pet_dewormings_write_clinical" ON public.pet_dewormings;
CREATE POLICY "pet_dewormings_write_clinical" ON public.pet_dewormings
  FOR ALL TO authenticated
  USING (public.is_clinical_staff())
  WITH CHECK (public.is_clinical_staff());

DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

REVOKE ALL ON TABLE public.pet_vaccines FROM anon;
REVOKE ALL ON TABLE public.pet_dewormings FROM anon;
REVOKE ALL ON TABLE public.notifications FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.pet_vaccines TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.pet_dewormings TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.notifications TO authenticated;

-- 5. Utilidades de horarios y disponibilidad
CREATE OR REPLACE FUNCTION public.day_of_week_from_date(p_date DATE)
RETURNS public.day_of_week
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT (CASE EXTRACT(ISODOW FROM p_date)::int
    WHEN 1 THEN 'monday'
    WHEN 2 THEN 'tuesday'
    WHEN 3 THEN 'wednesday'
    WHEN 4 THEN 'thursday'
    WHEN 5 THEN 'friday'
    WHEN 6 THEN 'saturday'
    ELSE 'sunday'
  END)::public.day_of_week;
$$;

CREATE OR REPLACE FUNCTION public.slot_within_branch_hours(
  p_branch_id UUID,
  p_date DATE,
  p_start TIME,
  p_end TIME
) RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_branch public.branches%ROWTYPE;
BEGIN
  SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id AND is_active = TRUE;
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  IF p_date IS NULL OR p_start IS NULL OR p_end IS NULL OR p_end <= p_start THEN
    RETURN FALSE;
  END IF;
  IF NOT (EXTRACT(ISODOW FROM p_date)::int = ANY(v_branch.working_days)) THEN
    RETURN FALSE;
  END IF;
  RETURN p_start >= v_branch.open_time AND p_end <= v_branch.close_time;
END;
$$;

CREATE OR REPLACE FUNCTION public.staff_slot_available(
  p_staff_id UUID,
  p_date DATE,
  p_start TIME,
  p_end TIME,
  p_branch_id UUID DEFAULT NULL,
  p_exclude_appointment_id UUID DEFAULT NULL
) RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_dow public.day_of_week := public.day_of_week_from_date(p_date);
  v_has_schedule BOOLEAN;
BEGIN
  IF p_staff_id IS NULL THEN
    RETURN TRUE;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.schedule_blocks b
    WHERE b.staff_id = p_staff_id
      AND b.block_date = p_date
      AND b.start_time < p_end
      AND b.end_time > p_start
  ) THEN
    RETURN FALSE;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.staff_schedules s WHERE s.staff_id = p_staff_id
  ) INTO v_has_schedule;

  IF v_has_schedule THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.staff_schedules s
      WHERE s.staff_id = p_staff_id
        AND s.day_of_week = v_dow
        AND s.is_working
        AND (p_branch_id IS NULL OR s.branch_id = p_branch_id)
        AND s.start_time <= p_start
        AND s.end_time >= p_end
    ) THEN
      RETURN FALSE;
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.appointments a
    WHERE a.assigned_staff_id = p_staff_id
      AND a.scheduled_date = p_date
      AND a.status <> 'cancelled'
      AND (p_exclude_appointment_id IS NULL OR a.id <> p_exclude_appointment_id)
      AND a.scheduled_start_time < p_end
      AND a.scheduled_end_time > p_start
  ) THEN
    RETURN FALSE;
  END IF;

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.branch_slot_available(
  p_branch_id UUID,
  p_date DATE,
  p_start TIME,
  p_end TIME,
  p_exclude_appointment_id UUID DEFAULT NULL
) RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_capacity INT;
  v_booked INT;
BEGIN
  SELECT GREATEST(1, COUNT(*)) INTO v_capacity
  FROM public.profiles
  WHERE role IN ('admin', 'manager', 'vet', 'groomer')
    AND (branch_id = p_branch_id OR branch_id IS NULL);

  SELECT COUNT(*) INTO v_booked
  FROM public.appointments a
  WHERE a.branch_id = p_branch_id
    AND a.scheduled_date = p_date
    AND a.status <> 'cancelled'
    AND (p_exclude_appointment_id IS NULL OR a.id <> p_exclude_appointment_id)
    AND a.scheduled_start_time < p_end
    AND a.scheduled_end_time > p_start;

  RETURN v_booked < v_capacity;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_available_slots(
  p_branch_id UUID,
  p_date DATE,
  p_duration_minutes INTEGER DEFAULT 30,
  p_staff_id UUID DEFAULT NULL,
  p_location_type public.appointment_type DEFAULT 'clinic',
  p_exclude_appointment_id UUID DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_branch public.branches%ROWTYPE;
  v_duration INT := GREATEST(15, LEAST(COALESCE(p_duration_minutes, 30), 240));
  v_slot TIME;
  v_end TIME;
  v_result JSONB := '[]'::jsonb;
  v_local_now TIMESTAMP := (NOW() AT TIME ZONE 'America/Mexico_City');
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id AND is_active = TRUE;
  IF NOT FOUND OR p_date IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;
  IF p_date < v_local_now::date THEN
    RETURN '[]'::jsonb;
  END IF;
  IF NOT (EXTRACT(ISODOW FROM p_date)::int = ANY(v_branch.working_days)) THEN
    RETURN '[]'::jsonb;
  END IF;

  v_slot := v_branch.open_time;
  WHILE (v_slot + make_interval(mins => v_duration)) <= v_branch.close_time LOOP
    v_end := (v_slot + make_interval(mins => v_duration))::time;
    IF (p_date + v_slot) > (v_local_now + interval '15 minutes') THEN
      IF public.slot_within_branch_hours(p_branch_id, p_date, v_slot, v_end)
        AND public.staff_slot_available(p_staff_id, p_date, v_slot, v_end, p_branch_id, p_exclude_appointment_id)
        AND (
          p_staff_id IS NOT NULL
          OR public.branch_slot_available(p_branch_id, p_date, v_slot, v_end, p_exclude_appointment_id)
        )
      THEN
        v_result := v_result || to_jsonb(to_char(v_slot, 'HH24:MI'));
      END IF;
    END IF;
    v_slot := (v_slot + interval '30 minutes')::time;
  END LOOP;

  RETURN v_result;
END;
$$;

-- 6. Notificaciones internas (helper)
CREATE OR REPLACE FUNCTION public.create_notification(
  p_user_id UUID,
  p_title TEXT,
  p_body TEXT DEFAULT NULL,
  p_kind TEXT DEFAULT 'system',
  p_link TEXT DEFAULT NULL,
  p_appointment_id UUID DEFAULT NULL,
  p_pet_id UUID DEFAULT NULL,
  p_due_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;
  INSERT INTO public.notifications (
    user_id, title, body, kind, link, appointment_id, pet_id, due_at
  )
  VALUES (
    p_user_id, p_title, p_body, COALESCE(p_kind, 'system'), p_link,
    p_appointment_id, p_pet_id, p_due_at
  );
END;
$$;

-- 7. Triggers de notificaciones de citas
CREATE OR REPLACE FUNCTION public.notify_appointment_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pet_name TEXT;
  v_branch_name TEXT;
  v_when TEXT;
BEGIN
  SELECT name INTO v_pet_name FROM public.pets WHERE id = NEW.pet_id;
  SELECT name INTO v_branch_name FROM public.branches WHERE id = NEW.branch_id;
  v_when := to_char(NEW.scheduled_date, 'DD/MM/YYYY') || ' ' || to_char(NEW.scheduled_start_time, 'HH24:MI');

  PERFORM public.create_notification(
    NEW.client_id,
    CASE WHEN NEW.location_type = 'home_visit'
      THEN 'Solicitud de visita a domicilio recibida'
      ELSE 'Cita solicitada' END,
    COALESCE(v_pet_name, 'Tu mascota') || ' · ' || v_when
      || COALESCE(' · ' || v_branch_name, ''),
    'appointment',
    '/client/tracking/' || NEW.id,
    NEW.id,
    NEW.pet_id
  );

  IF NEW.assigned_staff_id IS NOT NULL AND NEW.assigned_staff_id <> NEW.client_id THEN
    PERFORM public.create_notification(
      NEW.assigned_staff_id,
      'Nueva cita asignada',
      COALESCE(v_pet_name, 'Mascota') || ' · ' || v_when
        || COALESCE(' · ' || v_branch_name, ''),
      'appointment',
      '/admin/appointments',
      NEW.id,
      NEW.pet_id
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_appointment_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pet_name TEXT;
  v_label TEXT;
  v_when TEXT;
  v_actor UUID := auth.uid();
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  SELECT name INTO v_pet_name FROM public.pets WHERE id = NEW.pet_id;
  v_label := CASE NEW.status::text
    WHEN 'confirmed' THEN 'confirmada'
    WHEN 'driver_assigned' THEN 'con chofer asignado'
    WHEN 'in_transit' THEN 'en camino'
    WHEN 'arrived_at_home' THEN 'el chofer llegó a domicilio'
    WHEN 'picked_up' THEN 'mascota recogida'
    WHEN 'arrived_at_clinic' THEN 'mascota en la clínica'
    WHEN 'in_progress' THEN 'en consulta'
    WHEN 'completed' THEN 'completada'
    WHEN 'cancelled' THEN 'cancelada'
    ELSE NEW.status::text
  END;
  v_when := to_char(NEW.scheduled_date, 'DD/MM/YYYY') || ' ' || to_char(NEW.scheduled_start_time, 'HH24:MI');

  -- Cliente: avisar cambios hechos por el personal o chofer
  IF NEW.client_id IS NOT NULL
    AND (v_actor IS NULL OR NEW.client_id <> v_actor)
    AND NEW.status::text <> 'pending' THEN
    PERFORM public.create_notification(
      NEW.client_id,
      'Cita ' || v_label,
      COALESCE(v_pet_name, 'Tu mascota') || ' · ' || v_when,
      'appointment',
      '/client/tracking/' || NEW.id,
      NEW.id,
      NEW.pet_id
    );
  END IF;

  -- Chofer: avisar cuando se le asigna un traslado
  IF NEW.assigned_driver_id IS NOT NULL
    AND NEW.status = 'driver_assigned'
    AND (OLD.assigned_driver_id IS DISTINCT FROM NEW.assigned_driver_id OR OLD.status <> NEW.status)
    AND (v_actor IS NULL OR NEW.assigned_driver_id <> v_actor) THEN
    PERFORM public.create_notification(
      NEW.assigned_driver_id,
      'Nuevo traslado asignado',
      COALESCE(v_pet_name, 'Mascota') || ' · ' || v_when,
      'appointment',
      '/driver',
      NEW.id,
      NEW.pet_id
    );
  END IF;

  -- Personal asignado: avisar cuando el cliente cancela o cambia algo
  IF NEW.assigned_staff_id IS NOT NULL
    AND v_actor = NEW.client_id
    AND NEW.assigned_staff_id <> NEW.client_id THEN
    PERFORM public.create_notification(
      NEW.assigned_staff_id,
      'Cita ' || v_label || ' por el cliente',
      COALESCE(v_pet_name, 'Mascota') || ' · ' || v_when,
      'appointment',
      '/admin/appointments',
      NEW.id,
      NEW.pet_id
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_appointment_created_notify ON public.appointments;
CREATE TRIGGER on_appointment_created_notify
  AFTER INSERT ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.notify_appointment_created();

DROP TRIGGER IF EXISTS on_appointment_status_notify ON public.appointments;
CREATE TRIGGER on_appointment_status_notify
  AFTER UPDATE OF status, assigned_driver_id, assigned_staff_id ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.notify_appointment_status();

-- 8. RPC crear cita con validación real de horario y disponibilidad
CREATE OR REPLACE FUNCTION public.create_appointment(
  p_pet_id UUID,
  p_branch_id UUID,
  p_service_ids UUID[],
  p_location_type public.appointment_type,
  p_address TEXT,
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION,
  p_scheduled_date DATE,
  p_scheduled_start_time TIME,
  p_scheduled_end_time TIME,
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
  v_fee NUMERIC(10,2);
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
  IF v_owner <> v_uid AND NOT public.is_staff() THEN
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

  -- Bloquear reservas simultáneas del mismo día/sucursal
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

  v_fee := CASE WHEN p_location_type = 'home_visit' THEN 150 ELSE 0 END;
  v_subtotal := v_subtotal + v_fee;
  v_tax := v_tax + CASE WHEN v_fee > 0 THEN v_fee * 0.16 ELSE 0 END;

  INSERT INTO public.appointments (
    client_id, pet_id, branch_id, assigned_staff_id, location_type, address, lat, lng,
    scheduled_date, scheduled_start_time, scheduled_end_time, status,
    subtotal, tax_amount, estimated_cost, payment_method, notes, contact_phone
  )
  SELECT
    v_owner, p_pet_id, p_branch_id, p_assigned_staff_id, p_location_type, p_address, p_lat, p_lng,
    p_scheduled_date, p_scheduled_start_time, p_scheduled_end_time, 'pending',
    v_subtotal, v_tax, v_subtotal + v_tax, COALESCE(NULLIF(p_payment_method, ''), 'cash'), p_notes, pr.phone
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

-- 9. RPC asignar personal con validación de choque de horario
CREATE OR REPLACE FUNCTION public.assign_appointment_staff(
  p_appointment_id UUID,
  p_staff_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.user_role;
  v_appt public.appointments%ROWTYPE;
  v_pet_name TEXT;
  v_when TEXT;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Solo el personal puede asignar veterinarios o personal.';
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = p_staff_id;
  IF v_role IS NULL OR v_role NOT IN ('admin', 'manager', 'vet', 'groomer') THEN
    RAISE EXCEPTION 'El usuario seleccionado no es personal clínico.';
  END IF;

  SELECT * INTO v_appt FROM public.appointments WHERE id = p_appointment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cita no existe.';
  END IF;

  IF v_appt.status NOT IN ('completed', 'cancelled')
    AND v_appt.scheduled_date IS NOT NULL
    AND v_appt.scheduled_start_time IS NOT NULL
    AND v_appt.scheduled_end_time IS NOT NULL THEN
    IF NOT public.staff_slot_available(
      p_staff_id, v_appt.scheduled_date, v_appt.scheduled_start_time, v_appt.scheduled_end_time, v_appt.branch_id, v_appt.id
    ) THEN
      RAISE EXCEPTION 'Ese profesional ya tiene otra cita o bloqueo en ese horario.';
    END IF;
  END IF;

  UPDATE public.appointments
  SET assigned_staff_id = p_staff_id
  WHERE id = p_appointment_id;

  SELECT name INTO v_pet_name FROM public.pets WHERE id = v_appt.pet_id;
  v_when := to_char(v_appt.scheduled_date, 'DD/MM/YYYY') || ' ' || to_char(v_appt.scheduled_start_time, 'HH24:MI');

  IF p_staff_id IS NOT NULL AND p_staff_id <> v_appt.client_id THEN
    PERFORM public.create_notification(
      p_staff_id,
      'Nueva cita asignada',
      COALESCE(v_pet_name, 'Mascota') || ' · ' || v_when,
      'appointment',
      '/admin/appointments',
      v_appt.id,
      v_appt.pet_id
    );
  END IF;

  IF p_staff_id IS NOT NULL AND v_appt.client_id <> COALESCE(auth.uid(), p_staff_id) THEN
    PERFORM public.create_notification(
      v_appt.client_id,
      'Profesional asignado',
      COALESCE(v_pet_name, 'Tu mascota') || ' · ' || v_when,
      'appointment',
      '/client/tracking/' || v_appt.id,
      v_appt.id,
      v_appt.pet_id
    );
  END IF;
END;
$$;

-- 10. RPC reprogramar cita
CREATE OR REPLACE FUNCTION public.reschedule_appointment(
  p_appointment_id UUID,
  p_scheduled_date DATE,
  p_scheduled_start_time TIME
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_appt public.appointments%ROWTYPE;
  v_duration INT;
  v_end_time TIME;
  v_pet_name TEXT;
  v_branch_name TEXT;
  v_actor_name TEXT;
  v_when TEXT;
  v_local_now TIMESTAMP := (NOW() AT TIME ZONE 'America/Mexico_City');
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  SELECT * INTO v_appt FROM public.appointments WHERE id = p_appointment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cita no existe.';
  END IF;

  IF NOT (v_appt.client_id = v_uid OR public.is_staff()) THEN
    RAISE EXCEPTION 'No puedes modificar esta cita.';
  END IF;

  IF v_appt.status NOT IN ('pending', 'confirmed', 'driver_assigned') THEN
    RAISE EXCEPTION 'La cita ya está en curso o finalizada y no puede reprogramarse.';
  END IF;

  IF p_scheduled_date IS NULL OR p_scheduled_start_time IS NULL THEN
    RAISE EXCEPTION 'Selecciona fecha y horario.';
  END IF;

  IF (p_scheduled_date + p_scheduled_start_time) <= v_local_now THEN
    RAISE EXCEPTION 'Selecciona un horario futuro.';
  END IF;

  v_duration := GREATEST(15, (EXTRACT(EPOCH FROM (v_appt.scheduled_end_time - v_appt.scheduled_start_time))::int / 60));
  v_end_time := (p_scheduled_start_time + make_interval(mins => v_duration))::time;

  IF NOT public.slot_within_branch_hours(v_appt.branch_id, p_scheduled_date, p_scheduled_start_time, v_end_time) THEN
    RAISE EXCEPTION 'El horario está fuera del horario de atención de la sucursal.';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(v_appt.branch_id::text || p_scheduled_date::text));

  IF v_appt.assigned_staff_id IS NOT NULL THEN
    IF NOT public.staff_slot_available(
      v_appt.assigned_staff_id, p_scheduled_date, p_scheduled_start_time, v_end_time, v_appt.branch_id, v_appt.id
    ) THEN
      RAISE EXCEPTION 'Ese horario ya no está disponible. Elige otro.';
    END IF;
  ELSIF NOT public.branch_slot_available(
    v_appt.branch_id, p_scheduled_date, p_scheduled_start_time, v_end_time, v_appt.id
  ) THEN
    RAISE EXCEPTION 'Ese horario ya no está disponible. Elige otro.';
  END IF;

  UPDATE public.appointments
  SET scheduled_date = p_scheduled_date,
      scheduled_start_time = p_scheduled_start_time,
      scheduled_end_time = v_end_time
  WHERE id = p_appointment_id;

  SELECT name INTO v_pet_name FROM public.pets WHERE id = v_appt.pet_id;
  SELECT name INTO v_branch_name FROM public.branches WHERE id = v_appt.branch_id;
  SELECT full_name INTO v_actor_name FROM public.profiles WHERE id = v_uid;
  v_when := to_char(p_scheduled_date, 'DD/MM/YYYY') || ' ' || to_char(p_scheduled_start_time, 'HH24:MI');

  INSERT INTO public.appointment_status_history (appointment_id, status, changed_by, note)
  VALUES (
    p_appointment_id,
    v_appt.status,
    v_uid,
    'Cita reprogramada para ' || v_when || COALESCE(' por ' || v_actor_name, '')
  );

  IF v_appt.client_id <> v_uid THEN
    PERFORM public.create_notification(
      v_appt.client_id,
      'Cita reprogramada',
      COALESCE(v_pet_name, 'Tu mascota') || ' fue reprogramada para el ' || v_when
        || COALESCE(' · ' || v_branch_name, ''),
      'appointment',
      '/client/tracking/' || p_appointment_id,
      p_appointment_id,
      v_appt.pet_id
    );
  ELSE
    IF v_appt.assigned_staff_id IS NOT NULL THEN
      PERFORM public.create_notification(
        v_appt.assigned_staff_id,
        'Cita reprogramada por el cliente',
        COALESCE(v_pet_name, 'Mascota') || ' se movió al ' || v_when,
        'appointment',
        '/admin/appointments',
        p_appointment_id,
        v_appt.pet_id
      );
    END IF;
  END IF;

  IF v_appt.assigned_driver_id IS NOT NULL AND v_appt.assigned_driver_id <> v_uid THEN
    PERFORM public.create_notification(
      v_appt.assigned_driver_id,
      'Cita reprogramada',
      COALESCE(v_pet_name, 'Mascota') || ' se movió al ' || v_when,
      'appointment',
      '/driver',
      p_appointment_id,
      v_appt.pet_id
    );
  END IF;
END;
$$;

-- 11. RPC carnet de salud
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
  IF v_owner <> auth.uid() AND NOT public.is_staff() THEN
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

-- 12. RPC centro de notificaciones + recordatorios calculados
CREATE OR REPLACE FUNCTION public.get_notifications_center()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_today DATE := (NOW() AT TIME ZONE 'America/Mexico_City')::date;
  v_notifications JSONB;
  v_reminders JSONB;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', n.id::text,
    'source', 'notification',
    'title', n.title,
    'body', n.body,
    'kind', n.kind,
    'link', n.link,
    'due_at', n.due_at,
    'read_at', n.read_at,
    'created_at', n.created_at,
    'appointment_id', n.appointment_id,
    'pet_id', n.pet_id
  ) ORDER BY n.created_at DESC), '[]'::jsonb)
  INTO v_notifications
  FROM (
    SELECT * FROM public.notifications
    WHERE user_id = v_uid
    ORDER BY created_at DESC
    LIMIT 60
  ) n;

  SELECT COALESCE(jsonb_agg(item ORDER BY (item->>'due_at') ASC NULLS LAST), '[]'::jsonb)
  INTO v_reminders
  FROM (
    SELECT item
    FROM (
      -- Próximas citas (hoy, mañana y pasado)
      SELECT jsonb_build_object(
        'id', 'rem-appt-' || a.id,
        'source', 'reminder',
        'title', CASE
          WHEN a.scheduled_date = v_today THEN 'Cita hoy'
          WHEN a.scheduled_date = v_today + 1 THEN 'Cita mañana'
          ELSE 'Próxima cita'
        END,
        'body', COALESCE(p.name, 'Mascota') || ' · '
          || to_char(a.scheduled_start_time, 'HH24:MI')
          || COALESCE(' · ' || b.name, ''),
        'kind', 'appointment',
        'link', CASE
          WHEN a.client_id = v_uid THEN '/client/tracking/' || a.id
          WHEN a.assigned_driver_id = v_uid THEN '/driver'
          ELSE '/admin/appointments'
        END,
        'due_at', (a.scheduled_date + a.scheduled_start_time),
        'read_at', NULL,
        'created_at', a.created_at,
        'appointment_id', a.id,
        'pet_id', a.pet_id
      ) AS item
      FROM public.appointments a
      LEFT JOIN public.pets p ON p.id = a.pet_id
      LEFT JOIN public.branches b ON b.id = a.branch_id
      WHERE a.status IN ('pending', 'confirmed', 'driver_assigned')
        AND a.scheduled_date BETWEEN v_today AND v_today + 2
        AND (a.client_id = v_uid OR a.assigned_staff_id = v_uid OR a.assigned_driver_id = v_uid)

      UNION ALL

      -- Vacunas próximas o vencidas
      SELECT jsonb_build_object(
        'id', 'rem-vaccine-' || v.id,
        'source', 'reminder',
        'title', CASE
          WHEN v.next_due_date < v_today THEN 'Vacuna vencida'
          WHEN v.next_due_date <= v_today + 14 THEN 'Vacuna próxima'
          ELSE 'Vacuna programada'
        END,
        'body', COALESCE(p.name, 'Mascota') || ' · ' || v.name || ' · '
          || to_char(v.next_due_date, 'DD/MM/YYYY'),
        'kind', 'vaccine',
        'link', CASE
          WHEN p.owner_id = v_uid THEN '/client/pets'
          ELSE '/admin/pets?petId=' || p.id
        END,
        'due_at', v.next_due_date::timestamp,
        'read_at', NULL,
        'created_at', v.created_at,
        'appointment_id', NULL,
        'pet_id', p.id
      ) AS item
      FROM public.pet_vaccines v
      JOIN public.pets p ON p.id = v.pet_id
      WHERE v.next_due_date IS NOT NULL
        AND v.next_due_date <= v_today + 30
        AND (p.owner_id = v_uid OR public.is_staff())

      UNION ALL

      -- Desparasitaciones próximas o vencidas
      SELECT jsonb_build_object(
        'id', 'rem-deworming-' || d.id,
        'source', 'reminder',
        'title', CASE
          WHEN d.next_due_date < v_today THEN 'Desparasitación vencida'
          WHEN d.next_due_date <= v_today + 14 THEN 'Desparasitación próxima'
          ELSE 'Desparasitación programada'
        END,
        'body', COALESCE(p.name, 'Mascota') || ' · ' || d.product_name || ' · '
          || to_char(d.next_due_date, 'DD/MM/YYYY'),
        'kind', 'deworming',
        'link', CASE
          WHEN p.owner_id = v_uid THEN '/client/pets'
          ELSE '/admin/pets?petId=' || p.id
        END,
        'due_at', d.next_due_date::timestamp,
        'read_at', NULL,
        'created_at', d.created_at,
        'appointment_id', NULL,
        'pet_id', p.id
      ) AS item
      FROM public.pet_dewormings d
      JOIN public.pets p ON p.id = d.pet_id
      WHERE d.next_due_date IS NOT NULL
        AND d.next_due_date <= v_today + 30
        AND (p.owner_id = v_uid OR public.is_staff())

      UNION ALL

      -- Medicamentos activos del cliente
      SELECT jsonb_build_object(
        'id', 'rem-rx-' || rx.id,
        'source', 'reminder',
        'title', 'Medicamento activo',
        'body', COALESCE(p.name, 'Mascota') || ' · ' || rx.medication_name
          || ' · ' || rx.dosage || ' · ' || rx.duration,
        'kind', 'prescription',
        'link', '/client/pets',
        'due_at', COALESCE(rx.end_date, rx.start_date + 30)::timestamp,
        'read_at', NULL,
        'created_at', rx.created_at,
        'appointment_id', NULL,
        'pet_id', p.id
      ) AS item
      FROM public.prescriptions rx
      JOIN public.pets p ON p.id = rx.pet_id
      WHERE p.owner_id = v_uid
        AND rx.start_date <= v_today
        AND COALESCE(rx.end_date, rx.start_date + 30) >= v_today
    ) all_items
    ORDER BY (item->>'due_at') ASC NULLS LAST
    LIMIT 30
  ) reminders;

  RETURN jsonb_build_object(
    'notifications', v_notifications,
    'reminders', v_reminders
  );
END;
$$;

-- 13. Permisos de ejecución
REVOKE ALL ON FUNCTION public.day_of_week_from_date(DATE) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.slot_within_branch_hours(UUID, DATE, TIME, TIME) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.staff_slot_available(UUID, DATE, TIME, TIME, UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.branch_slot_available(UUID, DATE, TIME, TIME, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_available_slots(UUID, DATE, INTEGER, UUID, public.appointment_type, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_notification(UUID, TEXT, TEXT, TEXT, TEXT, UUID, UUID, TIMESTAMP WITH TIME ZONE) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.notify_appointment_created() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.notify_appointment_status() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_appointment(UUID, UUID, UUID[], public.appointment_type, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, DATE, TIME, TIME, TEXT, TEXT, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.assign_appointment_staff(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reschedule_appointment(UUID, DATE, TIME) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_pet_carnet(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_notifications_center() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_available_slots(UUID, DATE, INTEGER, UUID, public.appointment_type, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_appointment(UUID, UUID, UUID[], public.appointment_type, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, DATE, TIME, TIME, TEXT, TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_appointment_staff(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reschedule_appointment(UUID, DATE, TIME) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_pet_carnet(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_notifications_center() TO authenticated;

-- 14. Realtime
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.pet_vaccines;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.pet_dewormings;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END;
$$;

COMMIT;
