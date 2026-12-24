-- ESQUEMA DE BASE DE DATOS PARA VETERINARIA APP (SUPABASE / POSTGRESQL)

-- 1. EXTENSIONES
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ENUMS
CREATE TYPE user_role AS ENUM ('admin', 'vet', 'client');
CREATE TYPE pet_species AS ENUM ('dog', 'cat', 'bird', 'other');
CREATE TYPE appointment_type AS ENUM ('clinic', 'home_visit');
CREATE TYPE appointment_status AS ENUM ('pending', 'confirmed', 'in_transit', 'in_progress', 'completed', 'cancelled');
CREATE TYPE service_type AS ENUM ('consultation', 'grooming', 'vaccine', 'surgery', 'de-worming');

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

-- 4. TABLA DE MASCOTAS (pets)
CREATE TABLE IF NOT EXISTS public.pets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    species pet_species DEFAULT 'dog'::pet_species NOT NULL,
    breed TEXT,
    age INT, -- en meses o años
    weight NUMERIC(5,2), -- en kg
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

-- 6. TABLA DE RECETAS Y MEDICAMENTOS APLICADOS (prescriptions)
CREATE TABLE IF NOT EXISTS public.prescriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    consultation_id UUID REFERENCES public.consultations(id) ON DELETE CASCADE,
    pet_id UUID REFERENCES public.pets(id) ON DELETE CASCADE NOT NULL,
    medication_name TEXT NOT NULL,
    dosage TEXT NOT NULL, -- ej: "1 pastilla cada 12 horas"
    duration TEXT NOT NULL, -- ej: "7 días"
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
    vet_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    service service_type DEFAULT 'consultation'::service_type NOT NULL,
    location_type appointment_type DEFAULT 'clinic'::appointment_type NOT NULL,
    address TEXT,
    scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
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
    status TEXT DEFAULT 'active' NOT NULL, -- active, arrived, finished
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 9. TABLA DE PRODUCTOS E INVENTARIO (products)
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL, -- Alimento, Medicamento, Accesorio, Estética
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
    payment_method TEXT DEFAULT 'cash' NOT NULL, -- cash, card, transfer
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 11. TABLA DE DETALLE DE VENTAS (sale_items)
CREATE TABLE IF NOT EXISTS public.sale_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sale_id UUID REFERENCES public.sales(id) ON DELETE CASCADE NOT NULL,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    quantity INT NOT NULL,
    unit_price NUMERIC(10,2) NOT NULL,
    subtotal NUMERIC(10,2) NOT NULL
);

-- 12. TABLA DE GASTOS OPERATIVOS (expenses)
CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    concept TEXT NOT NULL,
    category TEXT NOT NULL, -- Insumos, Servicios, Renta, Salarios, Varios
    amount NUMERIC(10,2) NOT NULL,
    date DATE DEFAULT CURRENT_DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- HABILITAR RLS (ROW LEVEL SECURITY)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracking_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- POLITICAS DE SEGURIDAD BASICAS (Lectura y Escritura)
CREATE POLICY "Permitir lectura publica de perfiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Permitir actualización de perfil propio" ON public.profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Permitir lectura de mascotas" ON public.pets FOR SELECT USING (true);
CREATE POLICY "Permitir gestion de mascotas" ON public.pets FOR ALL USING (true);

CREATE POLICY "Permitir lectura de consultas" ON public.consultations FOR SELECT USING (true);
CREATE POLICY "Permitir gestion de consultas" ON public.consultations FOR ALL USING (true);

CREATE POLICY "Permitir lectura de citas" ON public.appointments FOR SELECT USING (true);
CREATE POLICY "Permitir gestion de citas" ON public.appointments FOR ALL USING (true);

CREATE POLICY "Permitir lectura de tracking" ON public.tracking_sessions FOR SELECT USING (true);
CREATE POLICY "Permitir actualización de tracking" ON public.tracking_sessions FOR ALL USING (true);

CREATE POLICY "Permitir lectura de productos" ON public.products FOR SELECT USING (true);
CREATE POLICY "Permitir gestion de productos" ON public.products FOR ALL USING (true);
