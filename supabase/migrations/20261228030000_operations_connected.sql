-- =========================================================
-- CONEXION OPERATIVA: CITAS, CHOFERES, VETERINARIOS Y GPS
-- =========================================================

-- 1. Sucursales con ubicacion GPS y responsable visible
ALTER TABLE public.branches
  ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS manager_name TEXT;

-- 2. Datos operativos de la cita
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS contact_phone TEXT,
  ADD COLUMN IF NOT EXISTS cancelled_reason TEXT,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITH TIME ZONE;

-- 3. Servicios incluidos en cada cita (permite varios servicios por cita)
CREATE TABLE IF NOT EXISTS public.appointment_services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID REFERENCES public.appointments(id) ON DELETE CASCADE NOT NULL,
    service_id UUID REFERENCES public.services_catalog(id) ON DELETE SET NULL,
    service_name TEXT NOT NULL,
    price NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_appointment_services_appointment
  ON public.appointment_services(appointment_id);

-- 4. Historial de estados de la cita (auditoria y tiempos)
CREATE TABLE IF NOT EXISTS public.appointment_status_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID REFERENCES public.appointments(id) ON DELETE CASCADE NOT NULL,
    status public.appointment_status NOT NULL,
    changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_appointment_status_history_appointment
  ON public.appointment_status_history(appointment_id, created_at DESC);

-- 5. Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS touch_tracking_sessions_updated_at ON public.tracking_sessions;
CREATE TRIGGER touch_tracking_sessions_updated_at
  BEFORE UPDATE ON public.tracking_sessions
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 6. Trigger de historial y timestamps de cita
CREATE OR REPLACE FUNCTION public.log_appointment_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.appointment_status_history (appointment_id, status, changed_by)
    VALUES (NEW.id, NEW.status, auth.uid());
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.appointment_status_history (appointment_id, status, changed_by)
    VALUES (NEW.id, NEW.status, auth.uid());
  END IF;

  IF NEW.status = 'in_progress' AND NEW.started_at IS NULL THEN
    NEW.started_at = NOW();
  END IF;

  IF NEW.status IN ('completed', 'cancelled') AND NEW.completed_at IS NULL THEN
    NEW.completed_at = NOW();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_appointment_status_change ON public.appointments;
CREATE TRIGGER on_appointment_status_change
  BEFORE INSERT OR UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.log_appointment_status();

-- =========================================================
-- RLS
-- =========================================================

ALTER TABLE public.appointment_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_status_history ENABLE ROW LEVEL SECURITY;

-- Citas: el cliente solo crea; los cambios de estado/assignment se hacen por RPC.
DROP POLICY IF EXISTS "appointments_insert_client_or_staff" ON public.appointments;
CREATE POLICY "appointments_insert_client_or_staff" ON public.appointments
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_staff()
    OR (client_id = auth.uid() AND status = 'pending')
  );

DROP POLICY IF EXISTS "appointments_update_participants_or_staff" ON public.appointments;
DROP POLICY IF EXISTS "appointments_update_staff_only" ON public.appointments;
CREATE POLICY "appointments_update_staff_only" ON public.appointments
  FOR UPDATE TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- Rastreo: el chofer escribe mediante RPC validada; lectura para participantes/staff.
DROP POLICY IF EXISTS "tracking_insert_driver_or_staff" ON public.tracking_sessions;
DROP POLICY IF EXISTS "tracking_update_driver_or_staff" ON public.tracking_sessions;
CREATE POLICY "tracking_insert_staff_only" ON public.tracking_sessions
  FOR INSERT TO authenticated
  WITH CHECK (public.is_staff());
CREATE POLICY "tracking_update_staff_only" ON public.tracking_sessions
  FOR UPDATE TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- Servicios de la cita
DROP POLICY IF EXISTS "appointment_services_select_participants" ON public.appointment_services;
CREATE POLICY "appointment_services_select_participants" ON public.appointment_services
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.appointments a
      WHERE a.id = appointment_services.appointment_id
        AND (
          a.client_id = auth.uid()
          OR a.assigned_driver_id = auth.uid()
          OR a.assigned_staff_id = auth.uid()
          OR public.is_staff()
        )
    )
  );

DROP POLICY IF EXISTS "appointment_services_insert_owner_or_staff" ON public.appointment_services;
CREATE POLICY "appointment_services_insert_owner_or_staff" ON public.appointment_services
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.appointments a
      WHERE a.id = appointment_services.appointment_id
        AND a.client_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "appointment_services_update_staff" ON public.appointment_services;
CREATE POLICY "appointment_services_update_staff" ON public.appointment_services
  FOR UPDATE TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "appointment_services_delete_staff" ON public.appointment_services;
CREATE POLICY "appointment_services_delete_staff" ON public.appointment_services
  FOR DELETE TO authenticated
  USING (public.is_staff());

-- Historial de estados: solo lectura para participantes/staff, alta por trigger
DROP POLICY IF EXISTS "appointment_history_select_participants" ON public.appointment_status_history;
CREATE POLICY "appointment_history_select_participants" ON public.appointment_status_history
  FOR SELECT TO authenticated
  USING (
    public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.appointments a
      WHERE a.id = appointment_status_history.appointment_id
        AND (a.client_id = auth.uid() OR a.assigned_driver_id = auth.uid() OR a.assigned_staff_id = auth.uid())
    )
  );

-- =========================================================
-- RPC: CREAR CITA
-- =========================================================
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

-- =========================================================
-- RPC: ASIGNAR CHOFER / PERSONAL
-- =========================================================
CREATE OR REPLACE FUNCTION public.assign_appointment_driver(
  p_appointment_id UUID,
  p_driver_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.user_role;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Solo el personal puede asignar choferes.';
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = p_driver_id;
  IF v_role IS DISTINCT FROM 'driver'::public.user_role THEN
    RAISE EXCEPTION 'El usuario seleccionado no tiene rol de chofer.';
  END IF;

  UPDATE public.appointments
  SET assigned_driver_id = p_driver_id,
      status = CASE
        WHEN status IN ('pending', 'confirmed', 'driver_assigned') THEN 'driver_assigned'::public.appointment_status
        ELSE status
      END
  WHERE id = p_appointment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cita no existe.';
  END IF;
END;
$$;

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
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Solo el personal puede asignar veterinarios o personal.';
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = p_staff_id;
  IF v_role IS NULL OR v_role NOT IN ('admin', 'manager', 'vet', 'groomer') THEN
    RAISE EXCEPTION 'El usuario seleccionado no es personal clínico.';
  END IF;

  UPDATE public.appointments
  SET assigned_staff_id = p_staff_id
  WHERE id = p_appointment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cita no existe.';
  END IF;
END;
$$;

-- =========================================================
-- RPC: CAMBIO DE ESTADO VALIDADO POR ROL
-- =========================================================
CREATE OR REPLACE FUNCTION public.update_appointment_status(
  p_appointment_id UUID,
  p_status public.appointment_status,
  p_note TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_role public.user_role;
  v_appt public.appointments%ROWTYPE;
  v_allowed BOOLEAN := FALSE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  SELECT * INTO v_appt FROM public.appointments WHERE id = p_appointment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cita no existe.';
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = v_uid;

  -- Administradores y gerentes pueden corregir cualquier estado del flujo.
  IF v_role IN ('admin', 'manager') THEN
    v_allowed := TRUE;

  -- Cliente dueño de la cita
  ELSIF v_appt.client_id = v_uid THEN
    IF p_status = 'cancelled' AND v_appt.status IN ('pending', 'confirmed', 'driver_assigned') THEN
      v_allowed := TRUE;
    ELSIF p_status = 'arrived_at_clinic'
      AND v_appt.location_type = 'clinic'
      AND v_appt.status IN ('pending', 'confirmed', 'driver_assigned') THEN
      v_allowed := TRUE;
    END IF;

  -- Chofer asignado
  ELSIF v_appt.assigned_driver_id = v_uid THEN
    IF (v_appt.status = 'driver_assigned' AND p_status = 'in_transit')
      OR (v_appt.status = 'in_transit' AND p_status = 'arrived_at_home')
      OR (v_appt.status = 'arrived_at_home' AND p_status = 'picked_up')
      OR (v_appt.status = 'picked_up' AND p_status = 'arrived_at_clinic') THEN
      v_allowed := TRUE;
    END IF;

  -- Personal veterinario / estilista
  ELSIF public.is_staff() THEN
    IF (v_appt.status IN ('pending', 'confirmed') AND p_status = 'confirmed')
      OR (v_appt.status = 'confirmed' AND p_status IN ('arrived_at_clinic', 'in_progress'))
      OR (v_appt.status = 'arrived_at_clinic' AND p_status = 'in_progress')
      OR (v_appt.status = 'in_progress' AND p_status = 'completed')
      OR (v_appt.status NOT IN ('completed', 'cancelled') AND p_status = 'cancelled') THEN
      v_allowed := TRUE;
    END IF;
  END IF;

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'Transición de estado no permitida (% -> %).', v_appt.status, p_status;
  END IF;

  UPDATE public.appointments
  SET status = p_status,
      cancelled_reason = CASE WHEN p_status = 'cancelled' THEN p_note ELSE cancelled_reason END
  WHERE id = p_appointment_id;

  IF p_note IS NOT NULL THEN
    -- El trigger ya registra el estado; aquí solo agregamos la nota al último registro.
    UPDATE public.appointment_status_history
    SET note = p_note
    WHERE id = (
      SELECT id FROM public.appointment_status_history
      WHERE appointment_id = p_appointment_id
      ORDER BY created_at DESC LIMIT 1
    );
  END IF;
END;
$$;

-- =========================================================
-- RPC: GPS DEL CHOFER
-- =========================================================
CREATE OR REPLACE FUNCTION public.driver_update_tracking(
  p_appointment_id UUID,
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_appt public.appointments%ROWTYPE;
BEGIN
  SELECT * INTO v_appt FROM public.appointments WHERE id = p_appointment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cita no existe.';
  END IF;
  IF v_appt.assigned_driver_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Solo el chofer asignado puede actualizar el rastreo.';
  END IF;
  IF v_appt.status IN ('completed', 'cancelled') THEN
    RAISE EXCEPTION 'La cita ya está finalizada.';
  END IF;

  INSERT INTO public.tracking_sessions (appointment_id, driver_id, current_lat, current_lng, status, updated_at)
  VALUES (p_appointment_id, auth.uid(), p_lat, p_lng, 'active', NOW())
  ON CONFLICT (appointment_id) DO UPDATE
    SET driver_id = EXCLUDED.driver_id,
        current_lat = EXCLUDED.current_lat,
        current_lng = EXCLUDED.current_lng,
        status = 'active',
        updated_at = NOW();
END;
$$;

-- =========================================================
-- RPC: CAMBIAR MODALIDAD (DOMICILIO <-> CONSULTORIO)
-- =========================================================
CREATE OR REPLACE FUNCTION public.switch_appointment_modality(
  p_appointment_id UUID,
  p_target public.appointment_type
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_appt public.appointments%ROWTYPE;
  v_base NUMERIC(10,2);
  v_tax NUMERIC(10,2);
  v_fee NUMERIC(10,2);
  v_client_address TEXT;
  v_client_lat DOUBLE PRECISION;
  v_client_lng DOUBLE PRECISION;
BEGIN
  SELECT * INTO v_appt FROM public.appointments WHERE id = p_appointment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cita no existe.';
  END IF;

  IF NOT (v_appt.client_id = v_uid OR public.is_staff()) THEN
    RAISE EXCEPTION 'No puedes modificar esta cita.';
  END IF;

  IF v_appt.status NOT IN ('pending', 'confirmed', 'driver_assigned') THEN
    RAISE EXCEPTION 'La cita ya está en curso y no puede cambiarse de modalidad.';
  END IF;

  IF v_appt.location_type = p_target THEN
    RETURN;
  END IF;

  SELECT COALESCE(SUM(sc.base_price), 0),
         COALESCE(SUM(CASE WHEN sc.has_tax THEN sc.base_price * sc.tax_rate / 100 ELSE 0 END), 0)
    INTO v_base, v_tax
  FROM public.appointment_services aps
  JOIN public.services_catalog sc ON sc.id = aps.service_id
  WHERE aps.appointment_id = p_appointment_id;

  v_fee := CASE WHEN p_target = 'home_visit' THEN 150 ELSE 0 END;

  SELECT address, lat, lng INTO v_client_address, v_client_lat, v_client_lng
  FROM public.profiles WHERE id = v_appt.client_id;

  UPDATE public.appointments
  SET location_type = p_target,
      status = CASE
        WHEN p_target = 'home_visit' THEN 'pending'::public.appointment_status
        ELSE 'confirmed'::public.appointment_status
      END,
      assigned_driver_id = CASE WHEN p_target = 'clinic' THEN NULL ELSE assigned_driver_id END,
      address = CASE WHEN p_target = 'home_visit' THEN COALESCE(address, v_client_address) ELSE address END,
      lat = CASE WHEN p_target = 'home_visit' THEN COALESCE(lat, v_client_lat) ELSE lat END,
      lng = CASE WHEN p_target = 'home_visit' THEN COALESCE(lng, v_client_lng) ELSE lng END,
      subtotal = v_base + v_fee,
      tax_amount = v_tax + (v_fee * 0.16),
      estimated_cost = v_base + v_fee + v_tax + (v_fee * 0.16)
  WHERE id = p_appointment_id;

  DELETE FROM public.tracking_sessions WHERE appointment_id = p_appointment_id;
END;
$$;

-- =========================================================
-- RPC: FEED DE CITAS SEGUN ROL (con datos de cliente, mascota, chofer y rastreo)
-- =========================================================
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
      'payment_method', a.payment_method,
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
      'driver_lat', ts.current_lat,
      'driver_lng', ts.current_lng,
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
        OR a.assigned_driver_id = auth.uid()
        OR a.assigned_staff_id = auth.uid()
      )
  ) sub;
$$;

-- =========================================================
-- PERMISOS DE EJECUCION
-- =========================================================
REVOKE ALL ON FUNCTION public.create_appointment(UUID, UUID, UUID[], public.appointment_type, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, DATE, TIME, TIME, TEXT, TEXT, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.assign_appointment_driver(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.assign_appointment_staff(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_appointment_status(UUID, public.appointment_status, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.driver_update_tracking(UUID, DOUBLE PRECISION, DOUBLE PRECISION) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.switch_appointment_modality(UUID, public.appointment_type) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_appointments_feed() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.log_appointment_status() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_appointment(UUID, UUID, UUID[], public.appointment_type, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, DATE, TIME, TIME, TEXT, TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_appointment_driver(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_appointment_staff(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_appointment_status(UUID, public.appointment_status, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.driver_update_tracking(UUID, DOUBLE PRECISION, DOUBLE PRECISION) TO authenticated;
GRANT EXECUTE ON FUNCTION public.switch_appointment_modality(UUID, public.appointment_type) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_appointments_feed() TO authenticated;

-- =========================================================
-- REALTIME
-- =========================================================
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.tracking_sessions;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.consultations;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.prescriptions;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END;
$$;
