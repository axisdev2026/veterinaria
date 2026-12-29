-- =========================================================
-- PANEL DE CHOFER ESTILO UBER + SINCRONIZACIÓN EN TIEMPO REAL
-- - Estado en línea / ubicación del chofer (driver_status)
-- - Aceptación / rechazo de traslados asignados
-- - Rastreo GPS con rumbo, velocidad y precisión
-- - Feed con aceptación del chofer y directorio con estado en vivo
-- - Notificaciones de asignación, rechazo y cancelación
-- =========================================================

BEGIN;

-- 1. Estado operativo y última ubicación conocida de cada chofer
CREATE TABLE IF NOT EXISTS public.driver_status (
  driver_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_online BOOLEAN NOT NULL DEFAULT FALSE,
  current_lat DOUBLE PRECISION,
  current_lng DOUBLE PRECISION,
  heading DOUBLE PRECISION,
  speed DOUBLE PRECISION,
  accuracy DOUBLE PRECISION,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.driver_status ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "driver_status_select_own_or_staff" ON public.driver_status;
CREATE POLICY "driver_status_select_own_or_staff" ON public.driver_status
  FOR SELECT TO authenticated
  USING (driver_id = auth.uid() OR public.is_staff());

REVOKE ALL ON TABLE public.driver_status FROM anon;
GRANT SELECT ON TABLE public.driver_status TO authenticated;

DROP TRIGGER IF EXISTS touch_driver_status_updated_at ON public.driver_status;
CREATE TRIGGER touch_driver_status_updated_at
  BEFORE UPDATE ON public.driver_status
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 2. Aceptación del traslado y métricas de GPS
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS driver_accepted_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE public.tracking_sessions
  ADD COLUMN IF NOT EXISTS heading DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS speed DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS accuracy DOUBLE PRECISION;

-- 3. RPC: el chofer se conecta / desconecta y comparte su ubicación general
CREATE OR REPLACE FUNCTION public.set_driver_status(
  p_is_online BOOLEAN,
  p_lat DOUBLE PRECISION DEFAULT NULL,
  p_lng DOUBLE PRECISION DEFAULT NULL,
  p_heading DOUBLE PRECISION DEFAULT NULL,
  p_speed DOUBLE PRECISION DEFAULT NULL,
  p_accuracy DOUBLE PRECISION DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_role public.user_role;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = v_uid;
  IF v_role IS DISTINCT FROM 'driver'::public.user_role THEN
    RAISE EXCEPTION 'Solo los choferes pueden actualizar su estado operativo.';
  END IF;

  INSERT INTO public.driver_status (
    driver_id, is_online, current_lat, current_lng, heading, speed, accuracy, updated_at
  )
  VALUES (
    v_uid, COALESCE(p_is_online, FALSE), p_lat, p_lng, p_heading, p_speed, p_accuracy, NOW()
  )
  ON CONFLICT (driver_id) DO UPDATE
    SET is_online = COALESCE(p_is_online, FALSE),
        current_lat = COALESCE(p_lat, public.driver_status.current_lat),
        current_lng = COALESCE(p_lng, public.driver_status.current_lng),
        heading = COALESCE(p_heading, public.driver_status.heading),
        speed = COALESCE(p_speed, public.driver_status.speed),
        accuracy = COALESCE(p_accuracy, public.driver_status.accuracy),
        updated_at = NOW();
END;
$$;

REVOKE ALL ON FUNCTION public.set_driver_status(BOOLEAN, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_driver_status(BOOLEAN, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) TO authenticated;

-- 4. RPC: el chofer acepta el traslado asignado
CREATE OR REPLACE FUNCTION public.driver_accept_appointment(
  p_appointment_id UUID
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_appt public.appointments%ROWTYPE;
  v_pet_name TEXT;
  v_when TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  SELECT * INTO v_appt FROM public.appointments WHERE id = p_appointment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cita no existe.';
  END IF;

  IF v_appt.assigned_driver_id IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'Solo el chofer asignado puede aceptar este traslado.';
  END IF;

  IF v_appt.status <> 'driver_assigned'::public.appointment_status THEN
    RAISE EXCEPTION 'Este traslado ya no está disponible para aceptar.';
  END IF;

  IF v_appt.driver_accepted_at IS NOT NULL THEN
    RETURN;
  END IF;

  UPDATE public.appointments
  SET driver_accepted_at = NOW()
  WHERE id = p_appointment_id;

  SELECT name INTO v_pet_name FROM public.pets WHERE id = v_appt.pet_id;
  v_when := to_char(v_appt.scheduled_date, 'DD/MM/YYYY') || ' ' || to_char(v_appt.scheduled_start_time, 'HH24:MI');

  IF v_appt.client_id IS NOT NULL THEN
    PERFORM public.create_notification(
      v_appt.client_id,
      'Tu chofer confirmó el traslado',
      COALESCE(v_pet_name, 'Tu mascota') || ' · ' || v_when,
      'appointment',
      '/client/tracking/' || p_appointment_id,
      p_appointment_id,
      v_appt.pet_id
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.driver_accept_appointment(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.driver_accept_appointment(UUID) TO authenticated;

-- 5. RPC: el chofer rechaza el traslado y vuelve a la bolsa de asignación
CREATE OR REPLACE FUNCTION public.driver_reject_appointment(
  p_appointment_id UUID,
  p_reason TEXT DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_appt public.appointments%ROWTYPE;
  v_pet_name TEXT;
  v_when TEXT;
  v_driver_name TEXT;
  v_admin UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  SELECT * INTO v_appt FROM public.appointments WHERE id = p_appointment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cita no existe.';
  END IF;

  IF v_appt.assigned_driver_id IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'Solo el chofer asignado puede rechazar este traslado.';
  END IF;

  IF v_appt.status <> 'driver_assigned'::public.appointment_status THEN
    RAISE EXCEPTION 'El traslado ya fue iniciado o finalizado y no puede rechazarse.';
  END IF;

  UPDATE public.appointments
  SET assigned_driver_id = NULL,
      driver_accepted_at = NULL,
      status = 'confirmed'::public.appointment_status
  WHERE id = p_appointment_id;

  DELETE FROM public.tracking_sessions WHERE appointment_id = p_appointment_id;

  SELECT name INTO v_pet_name FROM public.pets WHERE id = v_appt.pet_id;
  SELECT full_name INTO v_driver_name FROM public.profiles WHERE id = v_uid;
  v_when := to_char(v_appt.scheduled_date, 'DD/MM/YYYY') || ' ' || to_char(v_appt.scheduled_start_time, 'HH24:MI');

  -- Avisar a administradores y gerentes para reasignar
  FOR v_admin IN
    SELECT pr.id
    FROM public.profiles pr
    WHERE pr.role IN ('admin', 'manager')
  LOOP
    PERFORM public.create_notification(
      v_admin,
      'Chofer rechazó el traslado',
      COALESCE(v_pet_name, 'Mascota') || ' · ' || v_when
        || COALESCE(' · ' || v_driver_name, '')
        || COALESCE(' · Motivo: ' || NULLIF(trim(p_reason), ''), ''),
      'appointment',
      '/admin/appointments',
      p_appointment_id,
      v_appt.pet_id
    );
  END LOOP;

  IF v_appt.client_id IS NOT NULL THEN
    PERFORM public.create_notification(
      v_appt.client_id,
      'Reasignando tu chofer',
      COALESCE(v_pet_name, 'Tu mascota') || ' · ' || v_when
        || ' · La clínica está asignando otra unidad.',
      'appointment',
      '/client/tracking/' || p_appointment_id,
      p_appointment_id,
      v_appt.pet_id
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.driver_reject_appointment(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.driver_reject_appointment(UUID, TEXT) TO authenticated;

-- 5b. Asignación de chofer: reiniciar aceptación y limpiar rastreo previo al reasignar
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
  v_prev public.appointments%ROWTYPE;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Solo el personal puede asignar choferes.';
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = p_driver_id;
  IF v_role IS DISTINCT FROM 'driver'::public.user_role THEN
    RAISE EXCEPTION 'El usuario seleccionado no tiene rol de chofer.';
  END IF;

  SELECT * INTO v_prev FROM public.appointments WHERE id = p_appointment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La cita no existe.';
  END IF;

  UPDATE public.appointments
  SET assigned_driver_id = p_driver_id,
      driver_accepted_at = CASE
        WHEN assigned_driver_id IS NOT DISTINCT FROM p_driver_id
             AND status = 'driver_assigned'::public.appointment_status
          THEN driver_accepted_at
        ELSE NULL
      END,
      status = CASE
        WHEN status IN ('pending', 'confirmed', 'driver_assigned') THEN 'driver_assigned'::public.appointment_status
        ELSE status
      END
  WHERE id = p_appointment_id;

  IF v_prev.assigned_driver_id IS DISTINCT FROM p_driver_id
     AND v_prev.status = 'driver_assigned'::public.appointment_status THEN
    DELETE FROM public.tracking_sessions WHERE appointment_id = p_appointment_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.assign_appointment_driver(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.assign_appointment_driver(UUID, UUID) TO authenticated;

-- 6. Notificaciones de estado: omitir aviso genérico al cliente cuando el chofer rechaza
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
  v_is_driver_rejection BOOLEAN := FALSE;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status
     AND NEW.assigned_driver_id IS NOT DISTINCT FROM OLD.assigned_driver_id
     AND NEW.assigned_staff_id IS NOT DISTINCT FROM OLD.assigned_staff_id THEN
    RETURN NEW;
  END IF;

  v_is_driver_rejection :=
    OLD.status = 'driver_assigned'::public.appointment_status
    AND NEW.status = 'confirmed'::public.appointment_status
    AND NEW.assigned_driver_id IS NULL;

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

  -- Cliente: avisar cambios hechos por el personal o chofer (excepto rechazo, que tiene aviso propio)
  IF NEW.client_id IS NOT NULL
    AND NOT v_is_driver_rejection
    AND NEW.status IS DISTINCT FROM OLD.status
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
    AND NEW.status = 'driver_assigned'::public.appointment_status
    AND (OLD.assigned_driver_id IS DISTINCT FROM NEW.assigned_driver_id OR OLD.status <> NEW.status)
    AND (v_actor IS NULL OR NEW.assigned_driver_id <> v_actor) THEN
    PERFORM public.create_notification(
      NEW.assigned_driver_id,
      'Nuevo traslado asignado',
      COALESCE(v_pet_name, 'Mascota') || ' · ' || v_when
        || COALESCE(' · ' || NEW.address, ''),
      'appointment',
      '/driver',
      NEW.id,
      NEW.pet_id
    );
  END IF;

  -- Chofer: avisar si la cita se cancela mientras la tenía asignada
  IF NEW.status = 'cancelled'::public.appointment_status
    AND OLD.status IS DISTINCT FROM 'cancelled'::public.appointment_status
    AND NEW.assigned_driver_id IS NOT NULL
    AND (v_actor IS NULL OR NEW.assigned_driver_id <> v_actor) THEN
    PERFORM public.create_notification(
      NEW.assigned_driver_id,
      'Traslado cancelado',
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

REVOKE ALL ON FUNCTION public.notify_appointment_status() FROM PUBLIC;

DROP TRIGGER IF EXISTS on_appointment_status_notify ON public.appointments;
CREATE TRIGGER on_appointment_status_notify
  AFTER UPDATE OF status, assigned_driver_id, assigned_staff_id ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.notify_appointment_status();

-- 7. RPC: GPS del chofer con rumbo/velocidad/precisión y sincronización con driver_status
DROP FUNCTION IF EXISTS public.driver_update_tracking(UUID, DOUBLE PRECISION, DOUBLE PRECISION);

CREATE OR REPLACE FUNCTION public.driver_update_tracking(
  p_appointment_id UUID,
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION,
  p_heading DOUBLE PRECISION DEFAULT NULL,
  p_speed DOUBLE PRECISION DEFAULT NULL,
  p_accuracy DOUBLE PRECISION DEFAULT NULL
) RETURNS VOID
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

  INSERT INTO public.tracking_sessions (
    appointment_id, driver_id, current_lat, current_lng, status,
    heading, speed, accuracy, updated_at
  )
  VALUES (
    p_appointment_id, auth.uid(), p_lat, p_lng, 'active',
    p_heading, p_speed, p_accuracy, NOW()
  )
  ON CONFLICT (appointment_id) DO UPDATE
    SET driver_id = EXCLUDED.driver_id,
        current_lat = EXCLUDED.current_lat,
        current_lng = EXCLUDED.current_lng,
        status = 'active',
        heading = COALESCE(EXCLUDED.heading, public.tracking_sessions.heading),
        speed = COALESCE(EXCLUDED.speed, public.tracking_sessions.speed),
        accuracy = COALESCE(EXCLUDED.accuracy, public.tracking_sessions.accuracy),
        updated_at = NOW();

  INSERT INTO public.driver_status (
    driver_id, is_online, current_lat, current_lng, heading, speed, accuracy, updated_at
  )
  VALUES (
    auth.uid(), TRUE, p_lat, p_lng, p_heading, p_speed, p_accuracy, NOW()
  )
  ON CONFLICT (driver_id) DO UPDATE
    SET is_online = TRUE,
        current_lat = EXCLUDED.current_lat,
        current_lng = EXCLUDED.current_lng,
        heading = COALESCE(EXCLUDED.heading, public.driver_status.heading),
        speed = COALESCE(EXCLUDED.speed, public.driver_status.speed),
        accuracy = COALESCE(EXCLUDED.accuracy, public.driver_status.accuracy),
        updated_at = NOW();
END;
$$;

REVOKE ALL ON FUNCTION public.driver_update_tracking(UUID, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.driver_update_tracking(UUID, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) TO authenticated;

-- 8. Directorio de personal con estado en vivo del chofer (solo visible para staff)
CREATE OR REPLACE FUNCTION public.get_staff_directory()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'full_name', p.full_name,
        'role', p.role::text,
        'avatar_url', p.avatar_url,
        'branch_id', p.branch_id,
        'phone', CASE WHEN auth.uid() IS NOT NULL THEN p.phone ELSE NULL END,
        'vehicle_model', p.vehicle_model,
        'license_plate', p.license_plate,
        'is_online', CASE WHEN public.is_staff() THEN COALESCE(ds.is_online, FALSE) ELSE NULL END,
        'driver_lat', CASE WHEN public.is_staff() THEN ds.current_lat ELSE NULL END,
        'driver_lng', CASE WHEN public.is_staff() THEN ds.current_lng ELSE NULL END,
        'driver_status_updated_at', CASE WHEN public.is_staff() THEN ds.updated_at ELSE NULL END,
        'active_trip_count', CASE WHEN public.is_staff() THEN (
          SELECT COUNT(*) FROM public.appointments a
          WHERE a.assigned_driver_id = p.id
            AND a.status IN ('driver_assigned', 'in_transit', 'arrived_at_home', 'picked_up', 'arrived_at_clinic')
        ) ELSE NULL END
      )
      ORDER BY p.full_name
    ),
    '[]'::jsonb
  )
  FROM public.profiles p
  LEFT JOIN public.driver_status ds ON ds.driver_id = p.id
  WHERE p.role IN ('admin', 'manager', 'vet', 'groomer', 'driver');
$$;

REVOKE ALL ON FUNCTION public.get_staff_directory() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_staff_directory() TO authenticated;

-- 9. Feed de citas con fecha de aceptación del chofer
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
        OR a.assigned_driver_id = auth.uid()
        OR a.assigned_staff_id = auth.uid()
      )
  ) sub;
$$;

REVOKE ALL ON FUNCTION public.get_appointments_feed() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_appointments_feed() TO authenticated;

-- 10. Realtime para estado y ubicación de los choferes
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'driver_status'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.driver_status;
    END IF;
  END IF;
END;
$$;

COMMIT;
