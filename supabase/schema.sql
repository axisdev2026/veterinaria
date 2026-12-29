-- ESQUEMA DE BASE DE DATOS PARA VETERINARIA APP (SUPABASE / POSTGRESQL)

-- 1. EXTENSIONES
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ENUMS
CREATE TYPE user_role AS ENUM ('admin', 'manager', 'vet', 'groomer', 'driver', 'client');
CREATE TYPE pet_species AS ENUM ('dog', 'cat', 'bird', 'rabbit', 'reptile', 'rodent', 'other');
CREATE TYPE appointment_type AS ENUM ('clinic', 'home_visit');
CREATE TYPE appointment_status AS ENUM ('pending', 'confirmed', 'in_transit', 'in_progress', 'completed', 'cancelled');
CREATE TYPE service_type AS ENUM ('consultation', 'grooming', 'vaccine', 'surgery', 'de-worming');
CREATE TYPE day_of_week AS ENUM ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday');

-- =========================================================
-- MULTI-SUCURSAL Y PERSONAL
-- =========================================================

-- 3.1. SUCURSALES (branches)
CREATE TABLE IF NOT EXISTS public.branches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    phone TEXT,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    home_visit_mode TEXT DEFAULT 'fixed' NOT NULL CHECK (home_visit_mode IN ('fixed', 'distance')),
    home_visit_fee NUMERIC(10,2) DEFAULT 0.00 NOT NULL CHECK (home_visit_fee >= 0),
    home_visit_per_km NUMERIC(10,2) DEFAULT 0.00 NOT NULL CHECK (home_visit_per_km >= 0),
    home_visit_km_included NUMERIC(6,1) DEFAULT 5 NOT NULL CHECK (home_visit_km_included >= 0),
    home_visit_cap NUMERIC(10,2) DEFAULT 0.00 NOT NULL CHECK (home_visit_cap >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 3.2. PERFILES DE USUARIO Y PERSONAL (profiles)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    first_name TEXT,
    paternal_surname TEXT,
    maternal_surname TEXT,
    birth_date DATE,
    curp TEXT UNIQUE,
    phone TEXT,
    address TEXT,
    avatar_url TEXT,
    onboarding_completed BOOLEAN DEFAULT FALSE NOT NULL,
    state TEXT,
    municipality TEXT,
    neighborhood TEXT,
    postal_code TEXT,
    street TEXT,
    ext_number TEXT,
    lat DOUBLE PRECISION,
    lng DOUBLE PRECISION,
    role user_role DEFAULT 'client'::user_role NOT NULL,
    vehicle_model TEXT,
    license_plate TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

ALTER TABLE public.branches
ADD COLUMN IF NOT EXISTS manager_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;


-- =========================================================
-- MOTOR DE RESERVAS Y AGENDA INTELIGENTE
-- =========================================================

-- 3.3. CATÁLOGO DE SERVICIOS
CREATE TABLE IF NOT EXISTS public.services_catalog (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    category service_type NOT NULL,
    duration_minutes INT DEFAULT 30 NOT NULL,
    required_role user_role DEFAULT 'vet'::user_role NOT NULL,
    base_price NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
    has_tax BOOLEAN DEFAULT TRUE NOT NULL,
    tax_rate NUMERIC(5,2) DEFAULT 16.00 NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    icon TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 3.4. TURNOS DEL PERSONAL
CREATE TABLE IF NOT EXISTS public.staff_schedules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE NOT NULL,
    day_of_week day_of_week NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_working BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    UNIQUE(staff_id, day_of_week)
);

-- 3.5. BLOQUEOS DE HORARIO
CREATE TABLE IF NOT EXISTS public.schedule_blocks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    block_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- =========================================================
-- MARKETING Y PROMOCIONES (NUEVO)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.promotional_banners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE, -- Null si es para todas
    title TEXT NOT NULL,
    description TEXT,
    image_url TEXT NOT NULL,
    target_service_category service_type, -- Si el banner promueve un servicio (Ej. Baño)
    discount_percentage INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    start_date DATE DEFAULT CURRENT_DATE NOT NULL,
    end_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- =========================================================

-- 4. TABLA DE MASCOTAS
CREATE TABLE IF NOT EXISTS public.pets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    species pet_species DEFAULT 'dog'::pet_species NOT NULL,
    breed TEXT,
    birth_date DATE,
    age INT,
    weight NUMERIC(5,2),
    height_cm NUMERIC(5,1),
    photo_url TEXT,
    allergies TEXT[],
    medical_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 5. TABLA DE CONSULTAS
CREATE TABLE IF NOT EXISTS public.consultations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pet_id UUID REFERENCES public.pets(id) ON DELETE CASCADE NOT NULL,
    vet_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
    date TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    reason TEXT NOT NULL,
    diagnosis TEXT NOT NULL,
    temperature NUMERIC(4,1),
    weight NUMERIC(5,2),
    notes TEXT,
    cost NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 6. TABLA DE RECETAS
CREATE TABLE IF NOT EXISTS public.prescriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    consultation_id UUID REFERENCES public.consultations(id) ON DELETE CASCADE,
    pet_id UUID REFERENCES public.pets(id) ON DELETE CASCADE NOT NULL,
    medication_name TEXT NOT NULL,
    dosage TEXT NOT NULL,
    duration TEXT NOT NULL,
    applied_in_clinic BOOLEAN DEFAULT FALSE,
    start_date DATE DEFAULT CURRENT_DATE NOT NULL,
    end_date DATE,
    instructions TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 7. TABLA DE CITAS
CREATE TABLE IF NOT EXISTS public.appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    pet_id UUID REFERENCES public.pets(id) ON DELETE CASCADE NOT NULL,
    branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
    assigned_staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    assigned_driver_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    service_id UUID REFERENCES public.services_catalog(id) ON DELETE SET NULL,
    location_type appointment_type DEFAULT 'clinic'::appointment_type NOT NULL,
    address TEXT,
    scheduled_date DATE NOT NULL,
    scheduled_start_time TIME NOT NULL,
    scheduled_end_time TIME NOT NULL,
    status appointment_status DEFAULT 'pending'::appointment_status NOT NULL,
    subtotal NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
    tax_amount NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
    estimated_cost NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
    final_cost NUMERIC(10,2),
    home_visit_fee NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
    home_visit_distance_km NUMERIC(10,3),
    home_visit_mode TEXT,
    home_visit_km_included NUMERIC(6,1),
    home_visit_extra_km INT,
    payment_method TEXT DEFAULT 'cash' NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 8. TABLA DE RASTREO GPS
CREATE TABLE IF NOT EXISTS public.tracking_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID UNIQUE REFERENCES public.appointments(id) ON DELETE CASCADE NOT NULL,
    driver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    current_lat NUMERIC(10,7) NOT NULL,
    current_lng NUMERIC(10,7) NOT NULL,
    status TEXT DEFAULT 'active' NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 9. TABLA DE PRODUCTOS
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL,
    price NUMERIC(10,2) NOT NULL,
    cost_price NUMERIC(10,2),
    has_tax BOOLEAN DEFAULT TRUE NOT NULL,
    tax_rate NUMERIC(5,2) DEFAULT 16.00 NOT NULL,
    stock INT DEFAULT 0 NOT NULL,
    image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 10. TABLA DE VENTAS
CREATE TABLE IF NOT EXISTS public.sales (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE NOT NULL,
    client_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    total_amount NUMERIC(10,2) NOT NULL,
    subtotal NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
    tax_amount NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
    payment_method TEXT DEFAULT 'cash' NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- =========================================================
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

-- =========================================================
-- STORAGE: FOTOS DE CLIENTES Y MASCOTAS
-- =========================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('uploads', 'uploads', TRUE, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "uploads_public_read" ON storage.objects;
CREATE POLICY "uploads_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'uploads');

DROP POLICY IF EXISTS "uploads_user_insert" ON storage.objects;
CREATE POLICY "uploads_user_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'uploads' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "uploads_user_update" ON storage.objects;
CREATE POLICY "uploads_user_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'uploads' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'uploads' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "uploads_user_delete" ON storage.objects;
CREATE POLICY "uploads_user_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'uploads' AND (storage.foldername(name))[1] = auth.uid()::text);
