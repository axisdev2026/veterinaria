-- =========================================================
-- TARIFAS DE VISITA A DOMICILIO ESTILO BOXEE
-- Por sucursal:
--   * modo 'fixed'    -> precio fijo por visita (home_visit_fee)
--   * modo 'distance' -> banderazo/base (home_visit_fee) que incluye
--     home_visit_km_included km + home_visit_per_km por cada km extra
--     (redondeo hacia arriba / ceil) + tope opcional home_visit_cap (0 = sin tope).
-- La distancia es la ruta real de manejo (OSRM desde el cliente) con respaldo
-- en línea recta + 30% de margen urbano, igual que BOXEE.
-- =========================================================

BEGIN;

-- 1. Nuevas columnas de configuración por sucursal
ALTER TABLE public.branches
  ADD COLUMN IF NOT EXISTS home_visit_mode TEXT NOT NULL DEFAULT 'fixed',
  ADD COLUMN IF NOT EXISTS home_visit_km_included NUMERIC(6,1) NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS home_visit_cap NUMERIC(10,2) NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'branches_home_visit_mode_check'
  ) THEN
    ALTER TABLE public.branches
      ADD CONSTRAINT branches_home_visit_mode_check
      CHECK (home_visit_mode IN ('fixed', 'distance'));
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'branches_home_visit_km_included_check'
  ) THEN
    ALTER TABLE public.branches
      ADD CONSTRAINT branches_home_visit_km_included_check
      CHECK (home_visit_km_included >= 0);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'branches_home_visit_cap_check'
  ) THEN
    ALTER TABLE public.branches
      ADD CONSTRAINT branches_home_visit_cap_check
      CHECK (home_visit_cap >= 0);
  END IF;
END $$;

-- Compatibilidad: si una sucursal ya tenía costo por km configurado, pasa a modo distancia.
UPDATE public.branches
SET home_visit_mode = 'distance'
WHERE COALESCE(home_visit_per_km, 0) > 0
  AND home_visit_mode = 'fixed';

-- 2. Snapshot del desglose de domicilio en cada cita
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS home_visit_mode TEXT,
  ADD COLUMN IF NOT EXISTS home_visit_km_included NUMERIC(6,1),
  ADD COLUMN IF NOT EXISTS home_visit_extra_km INT;

-- 3. Cálculo de la tarifa de domicilio (misma fórmula que lib/operations/homeVisit.ts)
DROP FUNCTION IF EXISTS public.home_visit_calc(UUID, DOUBLE PRECISION, DOUBLE PRECISION);

CREATE OR REPLACE FUNCTION public.home_visit_calc(
  p_branch_id UUID,
  p_dest_lat DOUBLE PRECISION,
  p_dest_lng DOUBLE PRECISION,
  p_distance_km DOUBLE PRECISION DEFAULT NULL
) RETURNS TABLE (
  distance_km NUMERIC,
  fee NUMERIC,
  mode TEXT,
  base_fee NUMERIC,
  km_included NUMERIC,
  extra_km INT,
  per_extra_km NUMERIC,
  cap NUMERIC,
  capped BOOLEAN
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_branch public.branches%ROWTYPE;
  v_straight NUMERIC := NULL;
  v_dist NUMERIC := NULL;
  v_mode TEXT := 'fixed';
  v_base NUMERIC := 0;
  v_per NUMERIC := 0;
  v_included NUMERIC := 0;
  v_cap NUMERIC := 0;
  v_extra INT := NULL;
  v_fee NUMERIC := 0;
  v_capped BOOLEAN := FALSE;
BEGIN
  SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id;
  IF NOT FOUND THEN
    RETURN QUERY SELECT NULL::numeric, 0::numeric, 'fixed'::text, 0::numeric, 0::numeric,
      NULL::int, 0::numeric, 0::numeric, FALSE;
    RETURN;
  END IF;

  v_straight := public.home_visit_distance_km(v_branch.lat, v_branch.lng, p_dest_lat, p_dest_lng);
  v_mode := CASE WHEN v_branch.home_visit_mode = 'distance' THEN 'distance' ELSE 'fixed' END;
  v_base := GREATEST(COALESCE(v_branch.home_visit_fee, 0), 0);
  v_per := GREATEST(COALESCE(v_branch.home_visit_per_km, 0), 0);
  v_included := GREATEST(COALESCE(v_branch.home_visit_km_included, 5), 0);
  v_cap := GREATEST(COALESCE(v_branch.home_visit_cap, 0), 0);

  -- La distancia enviada por el cliente (ruta real OSRM) debe ser razonable:
  -- al menos casi la línea recta y como máximo 8x la recta (o 50 km para trayectos cortos).
  IF p_distance_km IS NOT NULL
     AND v_straight IS NOT NULL
     AND p_distance_km::numeric >= GREATEST(v_straight - 0.05, 0)
     AND p_distance_km::numeric <= GREATEST(v_straight * 8, 50) THEN
    v_dist := ROUND(p_distance_km::numeric, 3);
  ELSIF v_straight IS NOT NULL THEN
    -- Respaldo BOXEE: línea recta + 30% de margen urbano.
    v_dist := ROUND(v_straight * 1.3, 3);
  ELSE
    v_dist := NULL;
  END IF;

  IF v_mode = 'fixed' THEN
    v_fee := ROUND(v_base, 2);
  ELSE
    IF v_dist IS NULL THEN
      v_fee := ROUND(v_base, 2);
    ELSE
      v_extra := GREATEST(0, CEIL(v_dist - v_included))::int;
      v_fee := v_base + (v_extra * v_per);
      IF v_cap > 0 AND v_fee > v_cap THEN
        v_fee := v_cap;
        v_capped := TRUE;
      END IF;
      v_fee := ROUND(v_fee, 2);
    END IF;
  END IF;

  RETURN QUERY SELECT
    v_dist,
    v_fee,
    v_mode,
    ROUND(v_base, 2),
    v_included,
    v_extra,
    ROUND(v_per, 2),
    ROUND(v_cap, 2),
    v_capped;
END;
$$;

REVOKE ALL ON FUNCTION public.home_visit_calc(UUID, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) FROM PUBLIC;

-- 4. RPC crear cita: recibe la distancia de manejo y recalcula el cargo en el servidor
DROP FUNCTION IF EXISTS public.create_appointment(
  UUID, UUID, UUID[], public.appointment_type, TEXT, DOUBLE PRECISION, DOUBLE PRECISION,
  DATE, TIME, TIME, TEXT, TEXT, UUID
);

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
    SELECT hc.distance_km, hc.fee, hc.mode, hc.km_included, hc.extra_km
      INTO v_distance, v_fee, v_home_mode, v_home_km_included, v_home_extra
    FROM public.home_visit_calc(p_branch_id, p_lat, p_lng, p_distance_km) hc;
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

-- 5. RPC cambiar modalidad: recalcula el cargo de domicilio (opcionalmente con distancia de manejo)
DROP FUNCTION IF EXISTS public.switch_appointment_modality(UUID, public.appointment_type);

CREATE OR REPLACE FUNCTION public.switch_appointment_modality(
  p_appointment_id UUID,
  p_target public.appointment_type,
  p_distance_km DOUBLE PRECISION DEFAULT NULL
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
  v_home_mode TEXT := NULL;
  v_home_km_included NUMERIC(6,1) := NULL;
  v_home_extra INT := NULL;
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
    SELECT hc.distance_km, hc.fee, hc.mode, hc.km_included, hc.extra_km
      INTO v_distance, v_fee, v_home_mode, v_home_km_included, v_home_extra
    FROM public.home_visit_calc(v_appt.branch_id, v_client_lat, v_client_lng, p_distance_km) hc;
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
      home_visit_distance_km = v_distance,
      home_visit_mode = v_home_mode,
      home_visit_km_included = v_home_km_included,
      home_visit_extra_km = v_home_extra
  WHERE id = p_appointment_id;

  DELETE FROM public.tracking_sessions WHERE appointment_id = p_appointment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.switch_appointment_modality(UUID, public.appointment_type, DOUBLE PRECISION) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.switch_appointment_modality(UUID, public.appointment_type, DOUBLE PRECISION) TO authenticated;

-- 6. Feed de citas con el desglose completo del cargo de domicilio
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
      'home_visit_mode', a.home_visit_mode,
      'home_visit_km_included', a.home_visit_km_included,
      'home_visit_extra_km', a.home_visit_extra_km,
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

COMMIT;
