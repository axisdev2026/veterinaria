import { createClient } from '@/lib/supabase/client';
import type {
  AppointmentLocationType,
  AppointmentStatus,
  Branch,
  ConsultationRecord,
  CreateAppointmentInput,
  FeedAppointment,
  PetRecord,
  PrescriptionRecord,
  ProductRecord,
  ProfileLite,
  PromotionRecord,
  ServiceCatalogItem,
  StaffMember,
} from './types';

const supabase = () => createClient();

function unwrap<T>(data: T | null, error: { message: string } | null, fallback: T): T {
  if (error) throw new Error(error.message);
  return data ?? fallback;
}

export async function fetchMyProfile(): Promise<ProfileLite | null> {
  const client = supabase();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return null;
  const { data, error } = await client
    .from('profiles')
    .select('id, role, full_name, email, phone, address, avatar_url, onboarding_completed, vehicle_model, license_plate, branch_id')
    .eq('id', user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as ProfileLite | null) ?? null;
}

export async function fetchAppointmentsFeed(): Promise<FeedAppointment[]> {
  const { data, error } = await supabase().rpc('get_appointments_feed');
  return unwrap(data as FeedAppointment[] | null, error, []);
}

export async function fetchBranches(): Promise<Branch[]> {
  const { data, error } = await supabase()
    .from('branches')
    .select('id, name, address, phone, lat, lng, manager_name, is_active, created_at')
    .order('name');
  return unwrap(data as Branch[] | null, error, []);
}

export async function fetchServices(): Promise<ServiceCatalogItem[]> {
  const { data, error } = await supabase()
    .from('services_catalog')
    .select('*')
    .eq('is_active', true)
    .order('base_price');
  return unwrap(data as ServiceCatalogItem[] | null, error, []);
}

export async function fetchStaffDirectory(): Promise<StaffMember[]> {
  const { data, error } = await supabase().rpc('get_staff_directory');
  return unwrap(data as StaffMember[] | null, error, []);
}

export async function createAppointment(input: CreateAppointmentInput): Promise<string> {
  const { data, error } = await supabase().rpc('create_appointment', {
    p_pet_id: input.petId,
    p_branch_id: input.branchId,
    p_service_ids: input.serviceIds,
    p_location_type: input.locationType,
    p_address: input.address,
    p_lat: input.lat,
    p_lng: input.lng,
    p_scheduled_date: input.scheduledDate,
    p_scheduled_start_time: input.startTime,
    p_scheduled_end_time: input.endTime,
    p_notes: input.notes ?? null,
    p_payment_method: input.paymentMethod ?? 'cash',
    p_assigned_staff_id: input.assignedStaffId ?? null,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

export async function updateAppointmentStatus(
  appointmentId: string,
  status: AppointmentStatus,
  note?: string | null
): Promise<void> {
  const { error } = await supabase().rpc('update_appointment_status', {
    p_appointment_id: appointmentId,
    p_status: status,
    p_note: note ?? null,
  });
  if (error) throw new Error(error.message);
}

export async function assignAppointmentDriver(appointmentId: string, driverId: string): Promise<void> {
  const { error } = await supabase().rpc('assign_appointment_driver', {
    p_appointment_id: appointmentId,
    p_driver_id: driverId,
  });
  if (error) throw new Error(error.message);
}

export async function assignAppointmentStaff(appointmentId: string, staffId: string): Promise<void> {
  const { error } = await supabase().rpc('assign_appointment_staff', {
    p_appointment_id: appointmentId,
    p_staff_id: staffId,
  });
  if (error) throw new Error(error.message);
}

export async function updateDriverTracking(
  appointmentId: string,
  lat: number,
  lng: number
): Promise<void> {
  const { error } = await supabase().rpc('driver_update_tracking', {
    p_appointment_id: appointmentId,
    p_lat: lat,
    p_lng: lng,
  });
  if (error) throw new Error(error.message);
}

export async function switchAppointmentModality(
  appointmentId: string,
  target: AppointmentLocationType
): Promise<void> {
  const { error } = await supabase().rpc('switch_appointment_modality', {
    p_appointment_id: appointmentId,
    p_target: target,
  });
  if (error) throw new Error(error.message);
}

export async function fetchPets(): Promise<PetRecord[]> {
  const { data, error } = await supabase()
    .from('pets')
    .select('*')
    .order('created_at', { ascending: false });
  return unwrap(data as PetRecord[] | null, error, []);
}

export async function fetchProducts(): Promise<ProductRecord[]> {
  const { data, error } = await supabase()
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('name');
  return unwrap(data as ProductRecord[] | null, error, []);
}

export async function fetchPromotions(): Promise<PromotionRecord[]> {
  const { data, error } = await supabase()
    .from('promotional_banners')
    .select('*')
    .order('created_at', { ascending: false });
  return unwrap(data as PromotionRecord[] | null, error, []);
}

export async function fetchConsultations(petId?: string): Promise<ConsultationRecord[]> {
  let query = supabase()
    .from('consultations')
    .select('*, vet:profiles(full_name, avatar_url)')
    .order('date', { ascending: false });
  if (petId) query = query.eq('pet_id', petId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  type Row = ConsultationRecord & { vet?: { full_name?: string | null; avatar_url?: string | null } | null };
  return ((data as Row[] | null) ?? []).map((row) => ({
    ...row,
    vet_name: row.vet?.full_name ?? null,
    vet_photo: row.vet?.avatar_url ?? null,
  }));
}

export async function fetchPrescriptions(petId?: string): Promise<PrescriptionRecord[]> {
  let query = supabase().from('prescriptions').select('*').order('created_at', { ascending: false });
  if (petId) query = query.eq('pet_id', petId);
  const { data, error } = await query;
  return unwrap(data as PrescriptionRecord[] | null, error, []);
}

export async function createConsultation(input: {
  petId: string;
  branchId: string | null;
  reason: string;
  diagnosis: string;
  weight: number | null;
  temperature: number | null;
  notes: string | null;
  cost: number;
}): Promise<ConsultationRecord> {
  const client = supabase();
  const {
    data: { user },
  } = await client.auth.getUser();
  const { data, error } = await client
    .from('consultations')
    .insert({
      pet_id: input.petId,
      vet_id: user?.id ?? null,
      branch_id: input.branchId,
      reason: input.reason,
      diagnosis: input.diagnosis,
      weight: input.weight,
      temperature: input.temperature,
      notes: input.notes,
      cost: input.cost,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as ConsultationRecord;
}

export async function createPrescription(input: {
  consultationId: string;
  petId: string;
  medicationName: string;
  dosage: string;
  duration: string;
  instructions?: string | null;
}): Promise<PrescriptionRecord> {
  const { data, error } = await supabase()
    .from('prescriptions')
    .insert({
      consultation_id: input.consultationId,
      pet_id: input.petId,
      medication_name: input.medicationName,
      dosage: input.dosage,
      duration: input.duration,
      instructions: input.instructions ?? null,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as PrescriptionRecord;
}

// ---------- Utilidades de formato ----------
export function formatMoney(value: number | null | undefined): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
  }).format(Number(value ?? 0));
}

export function formatDateLong(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Sin fecha';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('es-MX', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime(timeStr: string | null | undefined): string {
  if (!timeStr) return '';
  return timeStr.slice(0, 5);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function speciesLabel(species: string | null | undefined): string {
  const map: Record<string, string> = {
    dog: 'Perro',
    cat: 'Gato',
    bird: 'Ave',
    fish: 'Pez',
    rabbit: 'Conejo',
    reptile: 'Reptil',
    rodent: 'Roedor',
    other: 'Otro',
  };
  return map[species ?? ''] ?? 'Mascota';
}

export function roleLabel(role: string | null | undefined): string {
  const map: Record<string, string> = {
    admin: 'Administrador',
    manager: 'Gerente',
    vet: 'Médico Veterinario',
    groomer: 'Estilista',
    driver: 'Chofer',
    client: 'Cliente',
  };
  return map[role ?? ''] ?? 'Usuario';
}
