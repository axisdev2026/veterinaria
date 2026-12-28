-- Migracion: perfiles automaticos, trigger de auth y politicas RLS completas
-- Aplicar en Supabase SQL Editor o con `supabase db push`.
-- Es idempotente: se puede ejecutar varias veces sin duplicar politicas.

-- PERFILES AUTOMATICOS AL REGISTRARSE
-- =========================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.email, NEW.id::text || '@users.local'),
        COALESCE(
            NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
            NULLIF(trim(NEW.raw_user_meta_data->>'name'), ''),
            split_part(COALESCE(NEW.email, 'cliente'), '@', 1)
        ),
        'client'::public.user_role
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========================================================
-- HABILITAR RLS EN TODAS LAS TABLAS
-- =========================================================
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotional_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracking_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- FUNCIONES AUXILIARES DE ROL (SECURITY DEFINER EVITA RECURSION RLS)
-- =========================================================
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT COALESCE(public.current_user_role() = 'admin', false);
$$;

CREATE OR REPLACE FUNCTION public.is_manager()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT COALESCE(public.current_user_role() IN ('admin', 'manager'), false);
$$;

CREATE OR REPLACE FUNCTION public.is_clinical_staff()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT COALESCE(public.current_user_role() IN ('admin', 'manager', 'vet'), false);
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT COALESCE(public.current_user_role() IN ('admin', 'manager', 'vet', 'groomer'), false);
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_manager() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_clinical_staff() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_staff() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_manager() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_clinical_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated;

-- =========================================================
-- POLITICAS RLS
-- =========================================================

-- profiles
DROP POLICY IF EXISTS "profiles_select_own_or_staff" ON public.profiles;
CREATE POLICY "profiles_select_own_or_staff" ON public.profiles
    FOR SELECT TO authenticated
    USING (id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
    FOR INSERT TO authenticated
    WITH CHECK (id = auth.uid() AND role = 'client');

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
    FOR UPDATE TO authenticated
    USING (id = auth.uid() OR public.is_admin())
    WITH CHECK (public.is_admin() OR (id = auth.uid() AND role = public.current_user_role()));

DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;
CREATE POLICY "profiles_delete_admin" ON public.profiles
    FOR DELETE TO authenticated
    USING (public.is_admin());

-- branches
DROP POLICY IF EXISTS "branches_select_authenticated" ON public.branches;
CREATE POLICY "branches_select_authenticated" ON public.branches
    FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "branches_write_manager" ON public.branches;
CREATE POLICY "branches_write_manager" ON public.branches
    FOR ALL TO authenticated
    USING (public.is_manager())
    WITH CHECK (public.is_manager());

-- services_catalog
DROP POLICY IF EXISTS "services_catalog_select_authenticated" ON public.services_catalog;
CREATE POLICY "services_catalog_select_authenticated" ON public.services_catalog
    FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "services_catalog_write_manager" ON public.services_catalog;
CREATE POLICY "services_catalog_write_manager" ON public.services_catalog
    FOR ALL TO authenticated
    USING (public.is_manager())
    WITH CHECK (public.is_manager());

-- staff_schedules
DROP POLICY IF EXISTS "staff_schedules_select_own_or_manager" ON public.staff_schedules;
CREATE POLICY "staff_schedules_select_own_or_manager" ON public.staff_schedules
    FOR SELECT TO authenticated
    USING (staff_id = auth.uid() OR public.is_manager());

DROP POLICY IF EXISTS "staff_schedules_write_manager" ON public.staff_schedules;
CREATE POLICY "staff_schedules_write_manager" ON public.staff_schedules
    FOR ALL TO authenticated
    USING (public.is_manager())
    WITH CHECK (public.is_manager());

-- schedule_blocks
DROP POLICY IF EXISTS "schedule_blocks_select_own_or_manager" ON public.schedule_blocks;
CREATE POLICY "schedule_blocks_select_own_or_manager" ON public.schedule_blocks
    FOR SELECT TO authenticated
    USING (staff_id = auth.uid() OR public.is_manager());

DROP POLICY IF EXISTS "schedule_blocks_write_manager" ON public.schedule_blocks;
CREATE POLICY "schedule_blocks_write_manager" ON public.schedule_blocks
    FOR ALL TO authenticated
    USING (public.is_manager())
    WITH CHECK (public.is_manager());

-- promotional_banners (lectura publica para landing/login)
DROP POLICY IF EXISTS "Permitir lectura publica de banners" ON public.promotional_banners;
CREATE POLICY "Permitir lectura publica de banners" ON public.promotional_banners
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "promotional_banners_write_manager" ON public.promotional_banners;
CREATE POLICY "promotional_banners_write_manager" ON public.promotional_banners
    FOR ALL TO authenticated
    USING (public.is_manager())
    WITH CHECK (public.is_manager());

-- pets
DROP POLICY IF EXISTS "pets_select_owner_or_staff" ON public.pets;
CREATE POLICY "pets_select_owner_or_staff" ON public.pets
    FOR SELECT TO authenticated
    USING (owner_id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "pets_insert_owner_or_staff" ON public.pets;
CREATE POLICY "pets_insert_owner_or_staff" ON public.pets
    FOR INSERT TO authenticated
    WITH CHECK (owner_id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "pets_update_owner_or_staff" ON public.pets;
CREATE POLICY "pets_update_owner_or_staff" ON public.pets
    FOR UPDATE TO authenticated
    USING (owner_id = auth.uid() OR public.is_staff())
    WITH CHECK (owner_id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "pets_delete_owner_or_manager" ON public.pets;
CREATE POLICY "pets_delete_owner_or_manager" ON public.pets
    FOR DELETE TO authenticated
    USING (owner_id = auth.uid() OR public.is_manager());

-- consultations
DROP POLICY IF EXISTS "consultations_select_staff_or_owner" ON public.consultations;
CREATE POLICY "consultations_select_staff_or_owner" ON public.consultations
    FOR SELECT TO authenticated
    USING (
        public.is_staff()
        OR EXISTS (
            SELECT 1 FROM public.pets p
            WHERE p.id = consultations.pet_id AND p.owner_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "consultations_insert_clinical" ON public.consultations;
CREATE POLICY "consultations_insert_clinical" ON public.consultations
    FOR INSERT TO authenticated
    WITH CHECK (public.is_clinical_staff());

DROP POLICY IF EXISTS "consultations_update_clinical" ON public.consultations;
CREATE POLICY "consultations_update_clinical" ON public.consultations
    FOR UPDATE TO authenticated
    USING (public.is_clinical_staff())
    WITH CHECK (public.is_clinical_staff());

DROP POLICY IF EXISTS "consultations_delete_admin" ON public.consultations;
CREATE POLICY "consultations_delete_admin" ON public.consultations
    FOR DELETE TO authenticated
    USING (public.is_admin());

-- prescriptions
DROP POLICY IF EXISTS "prescriptions_select_staff_or_owner" ON public.prescriptions;
CREATE POLICY "prescriptions_select_staff_or_owner" ON public.prescriptions
    FOR SELECT TO authenticated
    USING (
        public.is_staff()
        OR EXISTS (
            SELECT 1 FROM public.pets p
            WHERE p.id = prescriptions.pet_id AND p.owner_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "prescriptions_insert_clinical" ON public.prescriptions;
CREATE POLICY "prescriptions_insert_clinical" ON public.prescriptions
    FOR INSERT TO authenticated
    WITH CHECK (public.is_clinical_staff());

DROP POLICY IF EXISTS "prescriptions_update_clinical" ON public.prescriptions;
CREATE POLICY "prescriptions_update_clinical" ON public.prescriptions
    FOR UPDATE TO authenticated
    USING (public.is_clinical_staff())
    WITH CHECK (public.is_clinical_staff());

DROP POLICY IF EXISTS "prescriptions_delete_admin" ON public.prescriptions;
CREATE POLICY "prescriptions_delete_admin" ON public.prescriptions
    FOR DELETE TO authenticated
    USING (public.is_admin());

-- appointments
DROP POLICY IF EXISTS "appointments_select_participants_or_staff" ON public.appointments;
CREATE POLICY "appointments_select_participants_or_staff" ON public.appointments
    FOR SELECT TO authenticated
    USING (
        client_id = auth.uid()
        OR assigned_staff_id = auth.uid()
        OR assigned_driver_id = auth.uid()
        OR public.is_staff()
    );

DROP POLICY IF EXISTS "appointments_insert_client_or_staff" ON public.appointments;
CREATE POLICY "appointments_insert_client_or_staff" ON public.appointments
    FOR INSERT TO authenticated
    WITH CHECK (client_id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "appointments_update_participants_or_staff" ON public.appointments;
CREATE POLICY "appointments_update_participants_or_staff" ON public.appointments
    FOR UPDATE TO authenticated
    USING (
        client_id = auth.uid()
        OR assigned_staff_id = auth.uid()
        OR assigned_driver_id = auth.uid()
        OR public.is_staff()
    )
    WITH CHECK (
        client_id = auth.uid()
        OR assigned_staff_id = auth.uid()
        OR assigned_driver_id = auth.uid()
        OR public.is_staff()
    );

DROP POLICY IF EXISTS "appointments_delete_manager" ON public.appointments;
CREATE POLICY "appointments_delete_manager" ON public.appointments
    FOR DELETE TO authenticated
    USING (public.is_manager());

-- tracking_sessions
DROP POLICY IF EXISTS "tracking_select_participants_or_staff" ON public.tracking_sessions;
CREATE POLICY "tracking_select_participants_or_staff" ON public.tracking_sessions
    FOR SELECT TO authenticated
    USING (
        driver_id = auth.uid()
        OR public.is_staff()
        OR EXISTS (
            SELECT 1 FROM public.appointments a
            WHERE a.id = tracking_sessions.appointment_id
              AND (
                  a.client_id = auth.uid()
                  OR a.assigned_driver_id = auth.uid()
                  OR a.assigned_staff_id = auth.uid()
              )
        )
    );

DROP POLICY IF EXISTS "tracking_insert_driver_or_staff" ON public.tracking_sessions;
CREATE POLICY "tracking_insert_driver_or_staff" ON public.tracking_sessions
    FOR INSERT TO authenticated
    WITH CHECK (driver_id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "tracking_update_driver_or_staff" ON public.tracking_sessions;
CREATE POLICY "tracking_update_driver_or_staff" ON public.tracking_sessions
    FOR UPDATE TO authenticated
    USING (driver_id = auth.uid() OR public.is_staff())
    WITH CHECK (driver_id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "tracking_delete_manager" ON public.tracking_sessions;
CREATE POLICY "tracking_delete_manager" ON public.tracking_sessions
    FOR DELETE TO authenticated
    USING (public.is_manager());

-- products
DROP POLICY IF EXISTS "products_select_authenticated" ON public.products;
CREATE POLICY "products_select_authenticated" ON public.products
    FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "products_write_manager" ON public.products;
CREATE POLICY "products_write_manager" ON public.products
    FOR ALL TO authenticated
    USING (public.is_manager())
    WITH CHECK (public.is_manager());

-- sales
DROP POLICY IF EXISTS "sales_select_manager_or_own" ON public.sales;
CREATE POLICY "sales_select_manager_or_own" ON public.sales
    FOR SELECT TO authenticated
    USING (public.is_manager() OR staff_id = auth.uid());

DROP POLICY IF EXISTS "sales_insert_staff" ON public.sales;
CREATE POLICY "sales_insert_staff" ON public.sales
    FOR INSERT TO authenticated
    WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "sales_update_manager" ON public.sales;
CREATE POLICY "sales_update_manager" ON public.sales
    FOR UPDATE TO authenticated
    USING (public.is_manager())
    WITH CHECK (public.is_manager());

DROP POLICY IF EXISTS "sales_delete_manager" ON public.sales;
CREATE POLICY "sales_delete_manager" ON public.sales
    FOR DELETE TO authenticated
    USING (public.is_manager());
