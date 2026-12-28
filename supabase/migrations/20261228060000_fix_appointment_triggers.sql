-- Corrección: separar el trigger que fija timestamps (BEFORE) del que registra historial (AFTER),
-- porque el historial tiene FK a appointments y en INSERT la fila aún no existe durante BEFORE.

CREATE OR REPLACE FUNCTION public.set_appointment_timestamps()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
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
  FOR EACH ROW EXECUTE FUNCTION public.set_appointment_timestamps();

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

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_appointment_status_history ON public.appointments;
CREATE TRIGGER on_appointment_status_history
  AFTER INSERT OR UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.log_appointment_status();

REVOKE ALL ON FUNCTION public.set_appointment_timestamps() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.log_appointment_status() FROM PUBLIC;
