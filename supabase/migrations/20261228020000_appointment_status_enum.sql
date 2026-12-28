-- Nuevos estados operativos para el flujo cliente -> admin -> chofer -> veterinario
ALTER TYPE public.appointment_status ADD VALUE IF NOT EXISTS 'driver_assigned';
ALTER TYPE public.appointment_status ADD VALUE IF NOT EXISTS 'arrived_at_home';
ALTER TYPE public.appointment_status ADD VALUE IF NOT EXISTS 'picked_up';
ALTER TYPE public.appointment_status ADD VALUE IF NOT EXISTS 'arrived_at_clinic';
