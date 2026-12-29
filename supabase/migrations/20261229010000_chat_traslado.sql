-- =========================================================
-- CHAT EN VIVO DEL TRASLADO (chofer ↔ cliente)
-- - Mensajes por cita entre el cliente, el chofer asignado y el personal
-- - Realtime para que lleguen al instante en la app y el panel web
-- - Notificación interna al destinatario cuando llega un mensaje
-- =========================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.appointment_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_name TEXT NOT NULL DEFAULT '',
  sender_role TEXT NOT NULL DEFAULT 'client',
  body TEXT NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 1000),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_appointment_messages_appt
  ON public.appointment_messages(appointment_id, created_at);

ALTER TABLE public.appointment_messages ENABLE ROW LEVEL SECURITY;

-- Solo el cliente de la cita, su chofer asignado o personal interno pueden leer.
DROP POLICY IF EXISTS "appointment_messages_select_participants" ON public.appointment_messages;
CREATE POLICY "appointment_messages_select_participants" ON public.appointment_messages
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.appointments a
      WHERE a.id = appointment_messages.appointment_id
        AND (
          a.client_id = auth.uid()
          OR a.assigned_driver_id = auth.uid()
          OR a.assigned_staff_id = auth.uid()
          OR public.is_staff()
        )
    )
  );

-- Cada quien inserta solo a su nombre y si participa en el traslado.
DROP POLICY IF EXISTS "appointment_messages_insert_participants" ON public.appointment_messages;
CREATE POLICY "appointment_messages_insert_participants" ON public.appointment_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.appointments a
      WHERE a.id = appointment_messages.appointment_id
        AND (
          a.client_id = auth.uid()
          OR a.assigned_driver_id = auth.uid()
          OR a.assigned_staff_id = auth.uid()
          OR public.is_staff()
        )
    )
  );

REVOKE ALL ON TABLE public.appointment_messages FROM anon;
GRANT SELECT, INSERT ON TABLE public.appointment_messages TO authenticated;

-- Completa nombre y rol reales del remitente para no depender de lo que envíe el cliente.
CREATE OR REPLACE FUNCTION public.set_appointment_message_sender()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
BEGIN
  SELECT * INTO v_profile FROM public.profiles WHERE id = NEW.sender_id;
  NEW.sender_name := COALESCE(v_profile.full_name, 'Usuario');
  NEW.sender_role := COALESCE(v_profile.role::text, 'client');
  NEW.body := btrim(NEW.body);
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.set_appointment_message_sender() FROM PUBLIC;

DROP TRIGGER IF EXISTS on_appointment_message_sender ON public.appointment_messages;
CREATE TRIGGER on_appointment_message_sender
  BEFORE INSERT ON public.appointment_messages
  FOR EACH ROW EXECUTE FUNCTION public.set_appointment_message_sender();

-- Avisa al otro lado del traslado cuando llega un mensaje.
CREATE OR REPLACE FUNCTION public.notify_appointment_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_appt public.appointments%ROWTYPE;
  v_pet_name TEXT;
BEGIN
  SELECT * INTO v_appt FROM public.appointments WHERE id = NEW.appointment_id;
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;
  SELECT name INTO v_pet_name FROM public.pets WHERE id = v_appt.pet_id;

  IF NEW.sender_id = v_appt.client_id THEN
    IF v_appt.assigned_driver_id IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, title, body, kind, link, appointment_id, pet_id)
      VALUES (
        v_appt.assigned_driver_id,
        'Nuevo mensaje del cliente',
        left(COALESCE(NEW.sender_name, 'Cliente') || ': ' || NEW.body, 180),
        'message',
        '/driver',
        NEW.appointment_id,
        v_appt.pet_id
      );
    END IF;
  ELSE
    INSERT INTO public.notifications (user_id, title, body, kind, link, appointment_id, pet_id)
    VALUES (
      v_appt.client_id,
      'Nuevo mensaje del chofer',
      left(COALESCE(NEW.sender_name, 'Chofer') || ': ' || NEW.body, 180),
      'message',
      '/client/tracking/' || NEW.appointment_id::text,
      NEW.appointment_id,
      v_appt.pet_id
    );
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_appointment_message() FROM PUBLIC;

DROP TRIGGER IF EXISTS on_appointment_message_notify ON public.appointment_messages;
CREATE TRIGGER on_appointment_message_notify
  AFTER INSERT ON public.appointment_messages
  FOR EACH ROW EXECUTE FUNCTION public.notify_appointment_message();

-- Realtime para el chat.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'appointment_messages'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.appointment_messages;
    END IF;
  END IF;
END;
$$;

COMMIT;
