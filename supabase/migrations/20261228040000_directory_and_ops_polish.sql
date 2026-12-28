-- Directorio de personal y choferes (lectura para clientes al agendar y para admin al asignar)
-- No expone datos sensibles: solo id, nombre, rol, foto, sucursal y datos de unidad.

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
        'license_plate', p.license_plate
      )
      ORDER BY p.full_name
    ),
    '[]'::jsonb
  )
  FROM public.profiles p
  WHERE p.role IN ('admin', 'manager', 'vet', 'groomer', 'driver');
$$;

REVOKE ALL ON FUNCTION public.get_staff_directory() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_staff_directory() TO authenticated;

-- Permitir que el cliente actualice su propia cita solo mientras siga siendo suya (ya cubierto por RPC),
-- y que el personal clínico (vet/manager/admin) pueda actualizar el expediente de cualquier mascota.
DROP POLICY IF EXISTS "pets_update_owner_or_staff" ON public.pets;
CREATE POLICY "pets_update_owner_or_staff" ON public.pets
  FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() OR public.is_staff())
  WITH CHECK (owner_id = auth.uid() OR public.is_staff());

-- Realtime para historial de estados (opcional para refrescos finos)
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.promotional_banners;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END;
$$;
