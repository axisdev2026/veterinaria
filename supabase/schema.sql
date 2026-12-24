-- ESQUEMA DE BASE DE DATOS PARA VETERINARIA APP (SUPABASE / POSTGRESQL)

-- 1. EXTENSIONES
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ENUMS
CREATE TYPE user_role AS ENUM ('admin', 'vet', 'groomer', 'client');
CREATE TYPE pet_species AS ENUM ('dog', 'cat', 'bird', 'other');
CREATE TYPE appointment_type AS ENUM ('clinic', 'home_visit');
CREATE TYPE appointment_status AS ENUM ('pending', 'confirmed', 'in_transit', 'in_progress', 'completed', 'cancelled');
CREATE TYPE service_type AS ENUM ('consultation', 'grooming', 'vaccine', 'surgery', 'de-worming');
CREATE TYPE day_of_week AS ENUM ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday');

-- 3. TABLA DE PERFILES DE USUARIO (profiles)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT,
    address TEXT,
    avatar_url TEXT,
    role user_role DEFAULT 'client'::user_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- =========================================================
-- MOTOR DE RESERVAS Y AGENDA INTELIGENTE (NUEVAS TABLAS)
-- =========================================================

-- 3.1. CATÁLOGO DE SERVICIOS
-- (El "cerebro" que dice cuánto dura cada cosa y quién puede hacerla)
CREATE TABLE IF NOT EXISTS public.services_catalog (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    category service_type NOT NULL,
    duration_minutes INT DEFAULT 30 NOT NULL,
    required_role user_role DEFAULT 'vet'::user_role NOT NULL, -- 'vet' para consulta, 'groomer' para baño
    base_price NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    icon TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 3.2. TURNOS DEL PERSONAL MÉDICO Y ESTILISTAS
-- (Horario laboral fijo de cada empleado)
CREATE TABLE IF NOT EXISTS public.staff_schedules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    day_of_week day_of_week NOT NULL,
    start_time TIME NOT NULL, -- Ej: '09:00'
    end_time TIME NOT NULL,   -- Ej: '18:00'
    is_working BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    UNIQUE(staff_id, day_of_week)
);

-- 3.3. BLOQUEOS DE HORARIO
-- (Vacaciones, hora de comida o vehículo ocupado)
CREATE TABLE IF NOT EXISTS public.schedule_blocks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    block_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    reason TEXT, -- Ej: 'Comida', 'Urgencia Médica'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- =========================================================

-- 4. TABLA DE MASCOTAS (pets)
CREATE TABLE IF NOT EXISTS public.pets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    species pet_species DEFAULT 'dog'::pet_species NOT NULL,
    breed TEXT,
    age INT,
    weight NUMERIC(5,2),
    photo_url TEXT,
    allergies TEXT[],
    medical_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 5. TABLA DE CONSULTAS Y EXPEDIENTE CLÍNICO (consultations)
CREATE TABLE IF NOT EXISTS public.consultations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pet_id UUID REFERENCES public.pets(id) ON DELETE CASCADE NOT NULL,
    vet_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    date TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    reason TEXT NOT NULL,
    diagnosis TEXT NOT NULL,
    temperature NUMERIC(4,1),
    weight NUMERIC(5,2),
    notes TEXT,
    cost NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 6. TABLA DE RECETAS Y MEDICAMENTOS (prescriptions)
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

-- 7. TABLA DE CITAS Y SERVICIOS A DOMICILIO (appointments)
CREATE TABLE IF NOT EXISTS public.appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    pet_id UUID REFERENCES public.pets(id) ON DELETE CASCADE NOT NULL,
    assigned_staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL, -- Quién lo va a atender
    service_id UUID REFERENCES public.services_catalog(id) ON DELETE SET NULL, -- Ligado al nuevo catálogo
    location_type appointment_type DEFAULT 'clinic'::appointment_type NOT NULL,
    address TEXT,
    scheduled_date DATE NOT NULL,
    scheduled_start_time TIME NOT NULL,
    scheduled_end_time TIME NOT NULL, -- Calculado con el duration_minutes
    status appointment_status DEFAULT 'pending'::appointment_status NOT NULL,
    estimated_cost NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
    final_cost NUMERIC(10,2),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 8. TABLA DE RASTREO GPS EN TIEMPO REAL (tracking_sessions)
CREATE TABLE IF NOT EXISTS public.tracking_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID UNIQUE REFERENCES public.appointments(id) ON DELETE CASCADE NOT NULL,
    vet_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    current_lat NUMERIC(10,7) NOT NULL,
    current_lng NUMERIC(10,7) NOT NULL,
    status TEXT DEFAULT 'active' NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 9. TABLA DE PRODUCTOS E INVENTARIO (products)
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL,
    price NUMERIC(10,2) NOT NULL,
    cost_price NUMERIC(10,2),
    stock INT DEFAULT 0 NOT NULL,
    image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 10. TABLA DE VENTAS Y FINANZAS (sales)
CREATE TABLE IF NOT EXISTS public.sales (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    vet_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    total_amount NUMERIC(10,2) NOT NULL,
    payment_method TEXT DEFAULT 'cash' NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- HABILITAR RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracking_sessions ENABLE ROW LEVEL SECURITY;

-- POLITICAS BASICAS
CREATE POLICY "Permitir lectura publica de catálogo" ON public.services_catalog FOR SELECT USING (true);
CREATE POLICY "Permitir lectura de turnos a todos" ON public.staff_schedules FOR SELECT USING (true);
CREATE POLICY "Permitir lectura de bloqueos a todos" ON public.schedule_blocks FOR SELECT USING (true);
