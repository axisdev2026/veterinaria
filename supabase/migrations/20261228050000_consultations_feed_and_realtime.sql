-- Feed de consultas con nombre del veterinario visible para el cliente dueño de la mascota
CREATE OR REPLACE FUNCTION public.get_consultations_feed(p_pet_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'pet_id', c.pet_id,
        'vet_id', c.vet_id,
        'branch_id', c.branch_id,
        'date', c.date,
        'reason', c.reason,
        'diagnosis', c.diagnosis,
        'temperature', c.temperature,
        'weight', c.weight,
        'notes', c.notes,
        'cost', c.cost,
        'vet_name', v.full_name,
        'vet_photo', v.avatar_url
      )
      ORDER BY c.date DESC
    ),
    '[]'::jsonb
  )
  FROM public.consultations c
  LEFT JOIN public.profiles v ON v.id = c.vet_id
  WHERE (p_pet_id IS NULL OR c.pet_id = p_pet_id)
    AND auth.uid() IS NOT NULL
    AND (
      public.is_staff()
      OR EXISTS (
        SELECT 1 FROM public.pets p
        WHERE p.id = c.pet_id AND p.owner_id = auth.uid()
      )
    );
$$;

REVOKE ALL ON FUNCTION public.get_consultations_feed(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_consultations_feed(UUID) TO authenticated;

-- Publicar tablas faltantes para que Realtime refresque también servicios e historial
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.appointment_services;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.appointment_status_history;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END;
$$;
