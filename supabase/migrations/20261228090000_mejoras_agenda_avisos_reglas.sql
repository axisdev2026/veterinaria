-- =========================================================
-- MEJORAS: DISPONIBILIDAD CON HORARIOS/BLOQUEOS DEL PERSONAL,
-- AVISOS A ADMIN/GERENTES Y REGLAS DE 2 HORAS
-- =========================================================

BEGIN;

-- 1. Disponibilidad por sucursal considerando horarios y bloqueos del personal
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
  v_dow public.day_of_week := public.day_of_week_from_date(p_date);
BEGIN
  SELECT COUNT(*) INTO v_capacity
  FROM public.profiles pr
  WHERE pr.role IN ('admin', 'manager', 'vet', 'groomer')
    AND (pr.branch_id = p_branch_id OR pr.branch_id IS NULL)
    AND NOT EXISTS (
      SELECT 1 FROM public.schedule_blocks b
      WHERE b.staff_id = pr.id
        AND b.block_date = p_date
        AND b.start_time < p_end
        AND b.end_time > p_start
    )
    AND (
      NOT EXISTS (
        SELECT 1 FROM public.staff_schedules s WHERE s.staff_id = pr.id
      )
      OR EXISTS (
        SELECT 1 FROM public.staff_schedules s
        WHERE s.staff_id = pr.id
          AND s.day_of_week = v_dow
          AND s.is_working
          AND s.branch_id = p_branch_id
          AND s.start_time <= p_start
          AND s.end_time >= p_end
      )
    );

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

REVOKE ALL ON FUNCTION public.branch_slot_available(UUID, DATE, TIME, TIME, UUID) FROM PUBLIC;

-- 2. Avisos de nueva cita para todos los admin/gerentes
CREATE OR REPLACE FUNCTION public.notify_appointment_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pet_name TEXT;
  v_branch_name TEXT;
  v_owner_name TEXT;
  v_when TEXT;
  v_admin UUID;
BEGIN
  SELECT name INTO v_pet_name FROM public.pets WHERE id = NEW.pet_id;
  SELECT name INTO v_branch_name FROM public.branches WHERE id = NEW.branch_id;
  SELECT full_name INTO v_owner_name FROM public.profiles WHERE id = NEW.client_id;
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

  -- Avisar a todos los administradores y gerentes (sin duplicar al personal ya avisado)
  FOR v_admin IN
    SELECT pr.id
    FROM public.profiles pr
    WHERE pr.role IN ('admin', 'manager')
      AND pr.id <> NEW.client_id
      AND (NEW.assigned_staff_id IS NULL OR pr.id <> NEW.assigned_staff_id)
  LOOP
    PERFORM public.create_notification(
      v_admin,
      CASE WHEN NEW.location_type = 'home_visit'
        THEN 'Nueva solicitud de visita a domicilio'
        ELSE 'Nueva solicitud de cita' END,
      COALESCE(v_pet_name, 'Mascota') || ' · ' || v_when
        || COALESCE(' · ' || v_branch_name, '')
        || COALESCE(' · Cliente: ' || v_owner_name, ''),
      'appointment',
      '/admin/appointments',
      NEW.id,
      NEW.pet_id
    );
  END LOOP;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_appointment_created() FROM PUBLIC;

-- 3. Regla de cancelación: cliente debe cancelar con al menos 2 horas de anticipación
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
  v_local_now TIMESTAMP := (NOW() AT TIME ZONE 'America/Mexico_City');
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
      IF (v_appt.scheduled_date + v_appt.scheduled_start_time) - v_local_now < interval '2 hours' THEN
        RAISE EXCEPTION 'Ya no puedes cancelar una cita con menos de 2 horas de anticipación. Llama a la clínica.';
      END IF;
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

-- 4. Reprogramación: regla de 2 horas para clientes y aviso a admin/gerentes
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
  v_admin UUID;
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

  IF v_appt.client_id = v_uid AND NOT public.is_staff() THEN
    IF (v_appt.scheduled_date + v_appt.scheduled_start_time) - v_local_now < interval '2 hours' THEN
      RAISE EXCEPTION 'Ya no puedes reprogramar una cita con menos de 2 horas de anticipación. Llama a la clínica.';
    END IF;
  END IF;

  IF p_scheduled_date IS NULL OR p_scheduled_start_time IS NULL THEN
    RAISE EXCEPTION 'Selecciona fecha y horario.';
  END IF;

  IF (p_scheduled_date + p_scheduled_start_time) <= (v_local_now + interval '15 minutes') THEN
    RAISE EXCEPTION 'Selecciona un horario con al menos 15 minutos de anticipación.';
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

    -- Avisar también a los admin/gerentes que no estén ya avisados
    FOR v_admin IN
      SELECT pr.id
      FROM public.profiles pr
      WHERE pr.role IN ('admin', 'manager')
        AND pr.id <> v_uid
        AND (v_appt.assigned_staff_id IS NULL OR pr.id <> v_appt.assigned_staff_id)
    LOOP
      PERFORM public.create_notification(
        v_admin,
        'Cita reprogramada por el cliente',
        COALESCE(v_pet_name, 'Mascota') || ' se movió al ' || v_when
          || COALESCE(' · ' || v_branch_name, ''),
        'appointment',
        '/admin/appointments',
        p_appointment_id,
        v_appt.pet_id
      );
    END LOOP;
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

REVOKE ALL ON FUNCTION public.update_appointment_status(UUID, public.appointment_status, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reschedule_appointment(UUID, DATE, TIME) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_appointment_status(UUID, public.appointment_status, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reschedule_appointment(UUID, DATE, TIME) TO authenticated;

COMMIT;
