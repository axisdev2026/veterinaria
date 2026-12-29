-- =========================================================
-- CATÁLOGO DE SERVICIOS DEFINIDO POR LA CLÍNICA Y TARIFAS
-- DE VISITA A DOMICILIO (CUOTA FIJA Y/O COSTO POR KM)
-- =========================================================

BEGIN;

-- 1. Tarifas de visita a domicilio configurables por sucursal
ALTER TABLE public.branches
  ADD COLUMN IF NOT EXISTS home_visit_fee NUMERIC(10,2) NOT NULL DEFAULT 0
    CHECK (home_visit_fee >= 0),
  ADD COLUMN IF NOT EXISTS home_visit_per_km NUMERIC(10,2) NOT NULL DEFAULT 0
    CHECK (home_visit_per_km >= 0);

-- 2. Snapshot del cargo por domicilio en cada cita
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS home_visit_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS home_visit_distance_km NUMERIC(10,3);

-- 3. Helpers de distancia (línea recta) y cotización de visita a domicilio
CREATE OR REPLACE FUNCTION public.home_visit_distance_km(
  p_lat1 DOUBLE PRECISION,
  p_lng1 DOUBLE PRECISION,
  p_lat2 DOUBLE PRECISION,
  p_lng2 DOUBLE PRECISION
) RETURNS NUMERIC
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_lat1 IS NULL OR p_lng1 IS NULL OR p_lat2 IS NULL OR p_lng2 IS NULL THEN NULL
    ELSE ROUND(
      (
        6371 * 2 * asin(
          sqrt(
            LEAST(
              1.0,
              power(sin(radians((p_lat2 - p_lat1) / 2)), 2) +
              cos(radians(p_lat1)) * cos(radians(p_lat2)) *
              power(sin(radians((p_lng2 - p_lng1) / 2)), 2)
            )
          )
        )
      )::numeric,
      3
    )
  END;
$$;

REVOKE ALL ON FUNCTION public.home_visit_distance_km(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.home_visit_calc(
  p_branch_id UUID,
  p_dest_lat DOUBLE PRECISION,
  p_dest_lng DOUBLE PRECISION
) RETURNS TABLE (distance_km NUMERIC, fee NUMERIC)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_branch public.branches%ROWTYPE;
  v_dist NUMERIC := NULL;
  v_fee NUMERIC := 0;
BEGIN
  SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id;
  IF NOT FOUND THEN
    RETURN QUERY SELECT NULL::numeric, 0::numeric;
    RETURN;
  END IF;

  v_dist := public.home_visit_distance_km(v_branch.lat, v_branch.lng, p_dest_lat, p_dest_lng);
  v_fee := ROUND(
    COALESCE(v_branch.home_visit_fee, 0) +
    COALESCE(v_branch.home_visit_per_km, 0) * COALESCE(v_dist, 0),
    2
  );

  RETURN QUERY SELECT v_dist, v_fee;
END;
$$;

REVOKE ALL ON FUNCTION public.home_visit_calc(UUID, DOUBLE PRECISION, DOUBLE PRECISION) FROM PUBLIC;

-- 4. RPC crear cita: usa el precio actual del catálogo y la tarifa de domicilio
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
  v_fee NUMERIC(10,2) := 0;
  v_distance NUMERIC(10,3) := NULL;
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

  IF p_location_type = 'home_visit' THEN
    IF p_lat IS NULL OR p_lng IS NULL THEN
      RAISE EXCEPTION 'Selecciona tu dirección en el mapa para calcular la visita a domicilio.';
    END IF;
    SELECT hc.distance_km, hc.fee INTO v_distance, v_fee
    FROM public.home_visit_calc(p_branch_id, p_lat, p_lng) hc;
    v_fee := COALESCE(v_fee, 0);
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

  v_subtotal := v_subtotal + v_fee;
  v_tax := ROUND(v_tax + (v_fee * 0.16), 2);

  INSERT INTO public.appointments (
    client_id, pet_id, branch_id, assigned_staff_id, location_type, address, lat, lng,
    scheduled_date, scheduled_start_time, scheduled_end_time, status,
    subtotal, tax_amount, estimated_cost, payment_method, notes, contact_phone,
    home_visit_fee, home_visit_distance_km
  )
  SELECT
    v_owner, p_pet_id, p_branch_id, p_assigned_staff_id, p_location_type, p_address, p_lat, p_lng,
    p_scheduled_date, p_scheduled_start_time, p_scheduled_end_time, 'pending',
    v_subtotal, v_tax, v_subtotal + v_tax, COALESCE(NULLIF(p_payment_method, ''), 'cash'), p_notes, pr.phone,
    v_fee, v_distance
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

REVOKE ALL ON FUNCTION public.create_appointment(UUID, UUID, UUID[], public.appointment_type, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, DATE, TIME, TIME, TEXT, TEXT, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_appointment(UUID, UUID, UUID[], public.appointment_type, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, DATE, TIME, TIME, TEXT, TEXT, UUID) TO authenticated;

-- 5. RPC cambiar modalidad: recalcula el cargo de domicilio con las tarifas actuales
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
  v_fee NUMERIC(10,2) := 0;
  v_distance NUMERIC(10,3) := NULL;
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

  SELECT address, lat, lng INTO v_client_address, v_client_lat, v_client_lng
  FROM public.profiles WHERE id = v_appt.client_id;

  IF p_target = 'home_visit' THEN
    SELECT hc.distance_km, hc.fee INTO v_distance, v_fee
    FROM public.home_visit_calc(v_appt.branch_id, v_client_lat, v_client_lng) hc;
    v_fee := COALESCE(v_fee, 0);
  END IF;

  v_tax := ROUND(v_tax + (v_fee * 0.16), 2);

  UPDATE public.appointments
  SET location_type = p_target,
      status = CASE
        WHEN p_target = 'home_visit' THEN 'pending'::public.appointment_status
        ELSE 'confirmed'::public.appointment_status
      END,
      assigned_driver_id = CASE WHEN p_target = 'clinic' THEN NULL ELSE assigned_driver_id END,
      address = CASE WHEN p_target = 'home_visit' THEN COALESCE(v_client_address, address) ELSE address END,
      lat = CASE WHEN p_target = 'home_visit' THEN v_client_lat ELSE lat END,
      lng = CASE WHEN p_target = 'home_visit' THEN v_client_lng ELSE lng END,
      subtotal = v_base + v_fee,
      tax_amount = v_tax,
      estimated_cost = v_base + v_fee + v_tax,
      home_visit_fee = v_fee,
      home_visit_distance_km = v_distance
  WHERE id = p_appointment_id;

  DELETE FROM public.tracking_sessions WHERE appointment_id = p_appointment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.switch_appointment_modality(UUID, public.appointment_type) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.switch_appointment_modality(UUID, public.appointment_type) TO authenticated;

-- 6. Feed de citas con el desglose del cargo de domicilio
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
      'home_visit_fee', a.home_visit_fee,
      'home_visit_distance_km', a.home_visit_distance_km,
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

REVOKE ALL ON FUNCTION public.get_appointments_feed() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_appointments_feed() TO authenticated;

-- 7. Quitar los servicios precargados de ejemplo: la clínica define su catálogo
--    (solo se eliminan los que no estén ligados a citas existentes).
DELETE FROM public.services_catalog sc
WHERE sc.title IN (
  'Consulta médica general',
  'Vacuna y refuerzo',
  'Desparasitación',
  'Estética y baño completo',
  'Cirugía menor'
)
AND NOT EXISTS (
  SELECT 1 FROM public.appointment_services aps WHERE aps.service_id = sc.id
);

-- 8. Realtime para catálogo y sucursales
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'services_catalog'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.services_catalog;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'branches'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.branches;
    END IF;
  END IF;
END $$;

COMMIT;
