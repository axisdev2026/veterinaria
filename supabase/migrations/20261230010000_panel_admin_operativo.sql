-- =========================================================
-- PANEL ADMINISTRATIVO: herramientas operativas diarias
-- Recordatorios clínicos, gestión de urgencias/incidencias/lista de espera
-- y cobro de citas/pedidos por parte del personal.
-- =========================================================
BEGIN;

-- 1. Recordatorios clínicos enviados por el personal al cliente
CREATE OR REPLACE FUNCTION public.staff_send_clinical_reminder(
  p_pet_id UUID,
  p_kind TEXT,
  p_title TEXT,
  p_body TEXT DEFAULT NULL,
  p_due_at DATE DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_pet public.pets%ROWTYPE;
  v_id UUID;
  v_link TEXT;
BEGIN
  IF v_uid IS NULL OR NOT public.is_staff() THEN
    RAISE EXCEPTION 'Solo el personal puede enviar recordatorios.';
  END IF;
  IF p_kind NOT IN ('vaccine', 'deworming', 'prescription', 'custom') THEN
    RAISE EXCEPTION 'Tipo de recordatorio inválido.';
  END IF;
  IF p_title IS NULL OR length(trim(p_title)) = 0 THEN
    RAISE EXCEPTION 'El título del recordatorio es obligatorio.';
  END IF;

  SELECT * INTO v_pet FROM public.pets WHERE id = p_pet_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La mascota no existe.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.notifications n
    WHERE n.user_id = v_pet.owner_id
      AND n.pet_id = p_pet_id
      AND n.kind = p_kind
      AND n.created_at::date = CURRENT_DATE
  ) THEN
    RAISE EXCEPTION 'Ya se envió un recordatorio de este tipo hoy para esta mascota.';
  END IF;

  v_link := CASE p_kind
    WHEN 'vaccine' THEN '/client/request-service?category=vaccine&petId=' || p_pet_id::text
    WHEN 'deworming' THEN '/client/request-service?category=de-worming&petId=' || p_pet_id::text
    ELSE '/client/pets/' || p_pet_id::text
  END;

  INSERT INTO public.notifications (user_id, title, body, kind, link, pet_id, due_at)
  VALUES (
    v_pet.owner_id,
    trim(p_title),
    NULLIF(trim(COALESCE(p_body, '')), ''),
    p_kind,
    v_link,
    p_pet_id,
    p_due_at::timestamptz
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.staff_send_clinical_reminder(UUID, TEXT, TEXT, TEXT, DATE) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_send_clinical_reminder(UUID, TEXT, TEXT, TEXT, DATE) TO authenticated;

-- 2. Seguimiento de urgencias 24h por el personal
CREATE OR REPLACE FUNCTION public.staff_update_urgent_request(
  p_id UUID,
  p_status TEXT
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req public.urgent_requests%ROWTYPE;
  v_title TEXT;
  v_body TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_staff() THEN
    RAISE EXCEPTION 'Solo el personal puede actualizar urgencias.';
  END IF;
  IF p_status NOT IN ('open', 'contacted', 'resolved', 'cancelled') THEN
    RAISE EXCEPTION 'Estado de urgencia inválido.';
  END IF;

  SELECT * INTO v_req FROM public.urgent_requests WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La solicitud de urgencia no existe.';
  END IF;
  IF v_req.status = p_status THEN
    RETURN;
  END IF;

  UPDATE public.urgent_requests SET status = p_status WHERE id = p_id;

  v_title := CASE p_status
    WHEN 'contacted' THEN 'Un veterinario está revisando tu urgencia'
    WHEN 'resolved' THEN 'Tu solicitud de urgencia fue atendida'
    WHEN 'cancelled' THEN 'Solicitud de urgencia cerrada'
    ELSE 'Solicitud de urgencia reabierta'
  END;
  v_body := CASE p_status
    WHEN 'contacted' THEN 'Nuestro equipo veterinario se pondrá en contacto contigo lo antes posible.'
    WHEN 'resolved' THEN 'La solicitud de urgencia quedó marcada como atendida. Si tu mascota sigue mal, contáctanos de inmediato.'
    WHEN 'cancelled' THEN 'La solicitud de urgencia fue cerrada por la clínica.'
    ELSE 'La clínica reabrió tu solicitud de urgencia.'
  END;

  INSERT INTO public.notifications (user_id, title, body, kind, link)
  VALUES (v_req.client_id, v_title, v_body, 'urgent', '/client/urgent');
END;
$$;

REVOKE ALL ON FUNCTION public.staff_update_urgent_request(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_update_urgent_request(UUID, TEXT) TO authenticated;

-- 3. Seguimiento de incidencias de clientes
CREATE OR REPLACE FUNCTION public.staff_update_incident(
  p_id UUID,
  p_status TEXT
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inc public.appointment_incidents%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_staff() THEN
    RAISE EXCEPTION 'Solo el personal puede actualizar incidencias.';
  END IF;
  IF p_status NOT IN ('open', 'in_review', 'resolved') THEN
    RAISE EXCEPTION 'Estado de incidencia inválido.';
  END IF;

  SELECT * INTO v_inc FROM public.appointment_incidents WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La incidencia no existe.';
  END IF;
  IF v_inc.status = p_status THEN
    RETURN;
  END IF;

  UPDATE public.appointment_incidents SET status = p_status WHERE id = p_id;

  INSERT INTO public.notifications (user_id, title, body, kind, link)
  VALUES (
    v_inc.client_id,
    CASE p_status WHEN 'in_review' THEN 'Tu reporte está en revisión' WHEN 'resolved' THEN 'Tu reporte fue resuelto' ELSE 'Tu reporte fue reabierto' END,
    CASE p_status WHEN 'in_review' THEN 'El equipo de la clínica está revisando tu reporte.' WHEN 'resolved' THEN 'El equipo de la clínica marcó tu reporte como resuelto.' ELSE 'El equipo reabrió tu reporte para revisarlo nuevamente.' END,
    'incident',
    '/client/tracking/' || v_inc.appointment_id::text
  );
END;
$$;

REVOKE ALL ON FUNCTION public.staff_update_incident(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_update_incident(UUID, TEXT) TO authenticated;

-- 4. Gestión de la lista de espera por el personal
CREATE OR REPLACE FUNCTION public.staff_update_waitlist_entry(
  p_id UUID,
  p_status TEXT
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_entry public.waitlist_entries%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_staff() THEN
    RAISE EXCEPTION 'Solo el personal puede gestionar la lista de espera.';
  END IF;
  IF p_status NOT IN ('waiting', 'notified', 'booked', 'cancelled') THEN
    RAISE EXCEPTION 'Estado de lista de espera inválido.';
  END IF;

  SELECT * INTO v_entry FROM public.waitlist_entries WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El registro de lista de espera no existe.';
  END IF;
  IF v_entry.status = p_status THEN
    RETURN;
  END IF;

  UPDATE public.waitlist_entries SET status = p_status WHERE id = p_id;

  IF p_status IN ('notified', 'booked') THEN
    INSERT INTO public.notifications (user_id, title, body, kind, link, pet_id)
    VALUES (
      v_entry.client_id,
      CASE p_status WHEN 'notified' THEN '¡Se liberó un espacio para tu mascota!' ELSE 'Tu cita quedó confirmada' END,
      CASE p_status WHEN 'notified' THEN 'Tenemos disponibilidad que puede interesarte. Agenda tu cita desde la app antes de que se ocupe.' ELSE 'El equipo agendó tu cita desde la lista de espera. Revisa tu agenda en la app.' END,
      'waitlist',
      '/client/request-service',
      v_entry.pet_id
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.staff_update_waitlist_entry(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_update_waitlist_entry(UUID, TEXT) TO authenticated;

-- 5. Registrar cobro de cita o pedido desde recepción/caja
CREATE OR REPLACE FUNCTION public.staff_collect_payment(
  p_kind TEXT,
  p_id UUID,
  p_method TEXT DEFAULT 'cash'
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_method TEXT := lower(trim(COALESCE(p_method, 'cash')));
  v_receipt JSONB;
  v_reference TEXT;
  v_appt public.appointments%ROWTYPE;
  v_order public.customer_orders%ROWTYPE;
  v_amount NUMERIC(10,2) := 0;
  v_pet_name TEXT;
  v_method_label TEXT;
BEGIN
  IF v_uid IS NULL OR NOT public.is_staff() THEN
    RAISE EXCEPTION 'Solo el personal puede registrar cobros.';
  END IF;
  IF p_kind NOT IN ('appointment', 'order') THEN
    RAISE EXCEPTION 'Tipo de cobro inválido.';
  END IF;
  IF v_method NOT IN ('cash', 'card', 'transfer', 'online') THEN
    RAISE EXCEPTION 'Método de pago inválido.';
  END IF;

  v_method_label := CASE v_method
    WHEN 'cash' THEN 'efectivo'
    WHEN 'card' THEN 'tarjeta'
    WHEN 'transfer' THEN 'transferencia'
    ELSE 'en línea'
  END;

  IF p_kind = 'appointment' THEN
    SELECT * INTO v_appt FROM public.appointments WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'La cita no existe.';
    END IF;
    IF v_appt.status = 'cancelled' THEN
      RAISE EXCEPTION 'La cita está cancelada.';
    END IF;

    SELECT to_jsonb(r) INTO v_receipt
    FROM public.payment_receipts r
    WHERE r.appointment_id = p_id AND r.status = 'paid'
    ORDER BY r.created_at DESC LIMIT 1;
    IF v_receipt IS NOT NULL THEN
      RETURN v_receipt;
    END IF;

    v_amount := ROUND(COALESCE(v_appt.final_cost, v_appt.estimated_cost, 0), 2);
    v_reference := 'VET-' || to_char(NOW(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    SELECT name INTO v_pet_name FROM public.pets WHERE id = v_appt.pet_id;

    UPDATE public.appointments
    SET payment_status = 'paid', payment_method = v_method
    WHERE id = p_id;

    INSERT INTO public.payment_receipts (user_id, appointment_id, concept, amount, method, status, reference, details)
    VALUES (
      v_appt.client_id,
      p_id,
      'Cita veterinaria · ' || COALESCE(v_pet_name, 'Mascota'),
      v_amount,
      v_method,
      'paid',
      v_reference,
      jsonb_build_object(
        'appointment_id', p_id,
        'scheduled_date', v_appt.scheduled_date,
        'scheduled_start_time', v_appt.scheduled_start_time,
        'collected_by', v_uid
      )
    )
    RETURNING to_jsonb(payment_receipts.*) INTO v_receipt;

    INSERT INTO public.notifications (user_id, title, body, kind, link, appointment_id, pet_id)
    VALUES (
      v_appt.client_id,
      'Pago registrado',
      'Registramos tu pago en ' || v_method_label || ' para la cita de ' || COALESCE(v_pet_name, 'tu mascota') || '. Comprobante ' || v_reference || '.',
      'payment',
      '/client/payments',
      p_id,
      v_appt.pet_id
    );

    RETURN v_receipt;
  END IF;

  SELECT * INTO v_order FROM public.customer_orders WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El pedido no existe.';
  END IF;
  IF v_order.status = 'cancelled' THEN
    RAISE EXCEPTION 'El pedido está cancelado.';
  END IF;

  SELECT to_jsonb(r) INTO v_receipt
  FROM public.payment_receipts r
  WHERE r.order_id = p_id AND r.status = 'paid'
  ORDER BY r.created_at DESC LIMIT 1;
  IF v_receipt IS NOT NULL THEN
    RETURN v_receipt;
  END IF;

  v_reference := 'PED-' || to_char(NOW(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  UPDATE public.customer_orders
  SET payment_status = 'paid', payment_method = v_method
  WHERE id = p_id;

  INSERT INTO public.payment_receipts (user_id, order_id, concept, amount, method, status, reference, details)
  VALUES (
    v_order.client_id,
    p_id,
    'Pedido de tienda',
    v_order.total,
    v_method,
    'paid',
    v_reference,
    jsonb_build_object('order_id', p_id, 'fulfillment', v_order.fulfillment, 'collected_by', v_uid)
  )
  RETURNING to_jsonb(payment_receipts.*) INTO v_receipt;

  INSERT INTO public.notifications (user_id, title, body, kind, link)
  VALUES (
    v_order.client_id,
    'Pago registrado',
    'Registramos tu pago en ' || v_method_label || ' de tu pedido de tienda. Comprobante ' || v_reference || '.',
    'payment',
    '/client/orders/' || p_id::text
  );

  RETURN v_receipt;
END;
$$;

REVOKE ALL ON FUNCTION public.staff_collect_payment(TEXT, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_collect_payment(TEXT, UUID, TEXT) TO authenticated;

COMMIT;
