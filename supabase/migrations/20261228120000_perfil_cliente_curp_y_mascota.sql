-- =========================================================
-- PERFIL OFICIAL DEL CLIENTE (NOMBRES, APELLIDOS, CURP ÚNICA)
-- Y DATOS CLÍNICOS DE LA MASCOTA (FECHA DE NACIMIENTO, ESTATURA)
-- =========================================================

BEGIN;

-- 1. Datos estructurados del cliente para identificación única
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS first_name TEXT,
  ADD COLUMN IF NOT EXISTS paternal_surname TEXT,
  ADD COLUMN IF NOT EXISTS maternal_surname TEXT,
  ADD COLUMN IF NOT EXISTS birth_date DATE,
  ADD COLUMN IF NOT EXISTS curp TEXT;

-- Normaliza CURP existente y evita duplicados (sin distinguir mayúsculas)
UPDATE public.profiles
SET curp = upper(trim(curp))
WHERE curp IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_curp_length_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_curp_length_check
      CHECK (curp IS NULL OR char_length(curp) = 18);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_curp_unique_idx
  ON public.profiles (upper(curp))
  WHERE curp IS NOT NULL;

-- Consulta pública (autenticada) de disponibilidad de CURP sin exponer datos de otros clientes
CREATE OR REPLACE FUNCTION public.is_curp_available(p_curp TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE curp IS NOT NULL
      AND upper(curp) = upper(trim(p_curp))
  );
$$;

REVOKE ALL ON FUNCTION public.is_curp_available(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_curp_available(TEXT) TO authenticated;

-- 2. Datos de la mascota: fecha de nacimiento y estatura opcional (cm)
ALTER TABLE public.pets
  ADD COLUMN IF NOT EXISTS birth_date DATE,
  ADD COLUMN IF NOT EXISTS height_cm NUMERIC(5,1);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'pets_height_cm_check'
  ) THEN
    ALTER TABLE public.pets
      ADD CONSTRAINT pets_height_cm_check
      CHECK (height_cm IS NULL OR (height_cm > 0 AND height_cm <= 300));
  END IF;
END $$;

COMMIT;
