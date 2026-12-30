import { createClient } from '@/lib/supabase/client';
import { PAY_FREQUENCY_LABELS } from './types';
import type {
  AppointmentLocationType,
  AppointmentStatus,
  Branch,
  ConsultationRecord,
  CreateAppointmentInput,
  DewormingRecord,
  DriverStatus,
  FeedAppointment,
  NotificationItem,
  NotificationsCenter,
  PetCarnet,
  PetRecord,
  PrescriptionRecord,
  DayOfWeek,
  EmploymentType,
  HrStatus,
  MyHrDashboard,
  PayFrequency,
  PayrollPreviewRow,
  ProductRecord,
  ProfileLite,
  PromotionRecord,
  ScheduleBlockRecord,
  ServiceCatalogItem,
  ServiceCatalogInput,
  StaffHrProfile,
  StaffHrProfileInput,
  StaffMember,
  StaffPayment,
  StaffScheduleRecord,
  VaccineRecord,
  SavedAddress,
  CustomerOrder,
  CustomerOrderItem,
  OrderStatus,
  PaymentReceipt,
  AppointmentReview,
  AppointmentIncident,
  LoyaltySummary,
  FamilyMember,
  MedicationReminder,
  RecurringRule,
  RecurringFrequency,
  UrgentRequest,
  UrgentStatus,
  WaitlistEntry,
  NotificationPreferences,
  SharedTracking,
  SharedPetCarnet,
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
    .select('id, role, full_name, email, phone, address, avatar_url, onboarding_completed, vehicle_model, license_plate, branch_id, lat, lng')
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
    .select('id, name, address, phone, lat, lng, manager_name, is_active, open_time, close_time, working_days, home_visit_mode, home_visit_fee, home_visit_per_km, home_visit_km_included, home_visit_cap, delivery_fee, created_at')
    .order('name');
  return unwrap(data as Branch[] | null, error, []);
}

export async function fetchAvailableSlots(input: {
  branchId: string;
  date: string;
  durationMinutes?: number;
  staffId?: string | null;
  locationType?: AppointmentLocationType;
  excludeAppointmentId?: string | null;
}): Promise<string[]> {
  const { data, error } = await supabase().rpc('get_available_slots', {
    p_branch_id: input.branchId,
    p_date: input.date,
    p_duration_minutes: input.durationMinutes ?? 30,
    p_staff_id: input.staffId ?? null,
    p_location_type: input.locationType ?? 'clinic',
    p_exclude_appointment_id: input.excludeAppointmentId ?? null,
  });
  if (error) throw new Error(error.message);
  return Array.isArray(data) ? (data as string[]) : [];
}

export async function rescheduleAppointment(
  appointmentId: string,
  scheduledDate: string,
  startTime: string
): Promise<void> {
  const { error } = await supabase().rpc('reschedule_appointment', {
    p_appointment_id: appointmentId,
    p_scheduled_date: scheduledDate,
    p_scheduled_start_time: startTime,
  });
  if (error) throw new Error(error.message);
}

export async function fetchPetCarnet(petId: string): Promise<PetCarnet> {
  const { data, error } = await supabase().rpc('get_pet_carnet', { p_pet_id: petId });
  if (error) throw new Error(error.message);
  const raw = (data ?? {}) as Partial<PetCarnet>;
  return {
    vaccines: (raw.vaccines ?? []) as VaccineRecord[],
    dewormings: (raw.dewormings ?? []) as DewormingRecord[],
  };
}

export async function createVaccine(input: {
  petId: string;
  name: string;
  appliedAt: string;
  nextDueDate: string | null;
  notes: string | null;
}): Promise<void> {
  const client = supabase();
  const {
    data: { user },
  } = await client.auth.getUser();
  const { error } = await client.from('pet_vaccines').insert({
    pet_id: input.petId,
    name: input.name,
    applied_at: input.appliedAt,
    next_due_date: input.nextDueDate,
    notes: input.notes,
    vet_id: user?.id ?? null,
  });
  if (error) throw new Error(error.message);
}

export async function deleteVaccine(id: string): Promise<void> {
  const { error } = await supabase().from('pet_vaccines').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function createDeworming(input: {
  petId: string;
  productName: string;
  appliedAt: string;
  nextDueDate: string | null;
  weightKg: number | null;
  notes: string | null;
}): Promise<void> {
  const client = supabase();
  const {
    data: { user },
  } = await client.auth.getUser();
  const { error } = await client.from('pet_dewormings').insert({
    pet_id: input.petId,
    product_name: input.productName,
    applied_at: input.appliedAt,
    next_due_date: input.nextDueDate,
    weight_kg: input.weightKg,
    notes: input.notes,
    vet_id: user?.id ?? null,
  });
  if (error) throw new Error(error.message);
}

export async function deleteDeworming(id: string): Promise<void> {
  const { error } = await supabase().from('pet_dewormings').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function fetchNotificationsCenter(): Promise<NotificationsCenter> {
  const { data, error } = await supabase().rpc('get_notifications_center');
  if (error) throw new Error(error.message);
  const raw = (data ?? {}) as Partial<NotificationsCenter>;
  return {
    notifications: (raw.notifications ?? []) as NotificationItem[],
    reminders: (raw.reminders ?? []) as NotificationItem[],
  };
}

export async function markNotificationRead(id: string): Promise<void> {
  const { error } = await supabase()
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', id)
    .is('read_at', null);
  if (error) throw new Error(error.message);
}

export async function markAllNotificationsRead(): Promise<void> {
  const { error } = await supabase()
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .is('read_at', null);
  if (error) throw new Error(error.message);
}

export interface AppointmentMessage {
  id: string;
  appointment_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: string;
  body: string;
  created_at: string;
}

export async function fetchAppointmentMessages(
  appointmentId: string
): Promise<AppointmentMessage[]> {
  const { data, error } = await supabase()
    .from('appointment_messages')
    .select('id, appointment_id, sender_id, sender_name, sender_role, body, created_at')
    .eq('appointment_id', appointmentId)
    .order('created_at', { ascending: true })
    .limit(300);
  return unwrap(data as AppointmentMessage[] | null, error, []);
}

export async function sendAppointmentMessage(
  appointmentId: string,
  body: string
): Promise<AppointmentMessage> {
  const clean = body.trim();
  if (!clean) throw new Error('Escribe un mensaje.');
  if (clean.length > 1000) throw new Error('El mensaje es demasiado largo (máximo 1000 caracteres).');
  const client = supabase();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) throw new Error('Debes iniciar sesión para enviar mensajes.');
  const { data, error } = await client
    .from('appointment_messages')
    .insert({
      appointment_id: appointmentId,
      sender_id: user.id,
      body: clean,
    })
    .select('id, appointment_id, sender_id, sender_name, sender_role, body, created_at')
    .single();
  if (error) throw new Error(error.message);
  return data as AppointmentMessage;
}

export async function fetchServices(): Promise<ServiceCatalogItem[]> {
  const { data, error } = await supabase()
    .from('services_catalog')
    .select('*')
    .eq('is_active', true)
    .order('base_price');
  return unwrap(data as ServiceCatalogItem[] | null, error, []);
}

export async function fetchAllServices(): Promise<ServiceCatalogItem[]> {
  const { data, error } = await supabase()
    .from('services_catalog')
    .select('*')
    .order('category')
    .order('title');
  return unwrap(data as ServiceCatalogItem[] | null, error, []);
}

export async function createService(input: ServiceCatalogInput): Promise<ServiceCatalogItem> {
  const { data, error } = await supabase()
    .from('services_catalog')
    .insert({
      title: input.title.trim(),
      description: input.description?.trim() || null,
      category: input.category,
      duration_minutes: input.duration_minutes,
      required_role: input.required_role,
      base_price: input.base_price,
      has_tax: input.has_tax,
      tax_rate: input.tax_rate,
      is_active: input.is_active,
      icon: input.icon?.trim() || null,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as ServiceCatalogItem;
}

export async function updateService(
  id: string,
  input: ServiceCatalogInput
): Promise<ServiceCatalogItem> {
  const { data, error } = await supabase()
    .from('services_catalog')
    .update({
      title: input.title.trim(),
      description: input.description?.trim() || null,
      category: input.category,
      duration_minutes: input.duration_minutes,
      required_role: input.required_role,
      base_price: input.base_price,
      has_tax: input.has_tax,
      tax_rate: input.tax_rate,
      is_active: input.is_active,
      icon: input.icon?.trim() || null,
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as ServiceCatalogItem;
}

export async function updateServiceActive(id: string, isActive: boolean): Promise<void> {
  const { error } = await supabase()
    .from('services_catalog')
    .update({ is_active: isActive })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteService(id: string): Promise<void> {
  const { error } = await supabase().from('services_catalog').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function updateBranchHomeVisitRates(
  branchId: string,
  rates: {
    homeVisitMode: 'fixed' | 'distance';
    homeVisitFee: number;
    homeVisitPerKm: number;
    homeVisitKmIncluded: number;
    homeVisitCap: number;
  }
): Promise<void> {
  const { error } = await supabase()
    .from('branches')
    .update({
      home_visit_mode: rates.homeVisitMode === 'distance' ? 'distance' : 'fixed',
      home_visit_fee: Math.max(0, Number(rates.homeVisitFee) || 0),
      home_visit_per_km: Math.max(0, Number(rates.homeVisitPerKm) || 0),
      home_visit_km_included: Math.max(0, Number(rates.homeVisitKmIncluded) || 0),
      home_visit_cap: Math.max(0, Number(rates.homeVisitCap) || 0),
    })
    .eq('id', branchId);
  if (error) throw new Error(error.message);
}

export async function checkCurpAvailable(curp: string): Promise<boolean> {
  const { data, error } = await supabase().rpc('is_curp_available', {
    p_curp: curp.trim().toUpperCase(),
  });
  if (error) throw new Error(error.message);
  return data === true;
}

export interface SaleRecord {
  id: string;
  branch_id: string;
  client_id: string | null;
  staff_id: string | null;
  total_amount: number;
  subtotal: number;
  tax_amount: number;
  payment_method: string;
  notes: string | null;
  created_at: string;
}

export async function fetchSales(): Promise<SaleRecord[]> {
  const { data, error } = await supabase()
    .from('sales')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  return unwrap(data as SaleRecord[] | null, error, []);
}

export async function createSale(input: {
  branchId: string;
  productName: string;
  quantity: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  paymentMethod: string;
}): Promise<SaleRecord> {
  const client = supabase();
  const {
    data: { user },
  } = await client.auth.getUser();
  const { data, error } = await client
    .from('sales')
    .insert({
      branch_id: input.branchId,
      staff_id: user?.id ?? null,
      subtotal: input.subtotal,
      tax_amount: input.taxAmount,
      total_amount: input.total,
      payment_method: input.paymentMethod,
      notes: `${input.quantity}x ${input.productName}`,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as SaleRecord;
}

export async function updateProductStock(productId: string, stock: number): Promise<void> {
  const { error } = await supabase().from('products').update({ stock }).eq('id', productId);
  if (error) throw new Error(error.message);
}

export async function createProduct(input: {
  branchId: string;
  name: string;
  description: string | null;
  category: string;
  price: number;
  costPrice: number | null;
  stock: number;
  imageUrl?: string | null;
  hasTax?: boolean;
  taxRate?: number;
}): Promise<ProductRecord> {
  const { data, error } = await supabase()
    .from('products')
    .insert({
      branch_id: input.branchId,
      name: input.name,
      description: input.description,
      category: input.category,
      price: input.price,
      cost_price: input.costPrice,
      stock: input.stock,
      image_url: input.imageUrl ?? null,
      has_tax: input.hasTax ?? true,
      tax_rate: input.taxRate ?? 16,
      is_active: true,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as ProductRecord;
}

export async function createBranch(input: {
  name: string;
  address: string;
  phone: string | null;
  lat: number | null;
  lng: number | null;
  manager_name: string | null;
  open_time?: string;
  close_time?: string;
  working_days?: number[];
  home_visit_mode?: 'fixed' | 'distance';
  home_visit_fee?: number;
  home_visit_per_km?: number;
  home_visit_km_included?: number;
  home_visit_cap?: number;
}): Promise<Branch> {
  const { data, error } = await supabase()
    .from('branches')
    .insert({
      ...input,
      open_time: input.open_time ?? '09:00',
      close_time: input.close_time ?? '19:00',
      working_days: input.working_days ?? [1, 2, 3, 4, 5, 6],
      home_visit_mode: input.home_visit_mode ?? 'fixed',
      home_visit_fee: input.home_visit_fee ?? 0,
      home_visit_per_km: input.home_visit_per_km ?? 0,
      home_visit_km_included: input.home_visit_km_included ?? 5,
      home_visit_cap: input.home_visit_cap ?? 0,
      is_active: true,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Branch;
}

export async function updateBranch(
  id: string,
  patch: Partial<
    Pick<
      Branch,
      | 'name'
      | 'address'
      | 'phone'
      | 'lat'
      | 'lng'
      | 'manager_name'
      | 'is_active'
      | 'open_time'
      | 'close_time'
      | 'working_days'
      | 'home_visit_mode'
      | 'home_visit_fee'
      | 'home_visit_per_km'
      | 'home_visit_km_included'
      | 'home_visit_cap'
    >
  >
): Promise<void> {
  const { error } = await supabase().from('branches').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteBranch(id: string): Promise<void> {
  const { error } = await supabase().from('branches').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function updateStaffProfile(
  id: string,
  patch: { role?: string; branch_id?: string | null }
): Promise<void> {
  const { error } = await supabase().from('profiles').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function fetchStaffDirectory(): Promise<StaffMember[]> {
  const { data, error } = await supabase().rpc('get_staff_directory');
  return unwrap(data as StaffMember[] | null, error, []);
}

export async function fetchStaffSchedules(): Promise<StaffScheduleRecord[]> {
  const { data, error } = await supabase()
    .from('staff_schedules')
    .select('*')
    .order('created_at', { ascending: true });
  return unwrap(data as StaffScheduleRecord[] | null, error, []);
}

export async function createStaffSchedule(input: {
  staffId: string;
  branchId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
}): Promise<StaffScheduleRecord> {
  const { data, error } = await supabase()
    .from('staff_schedules')
    .insert({
      staff_id: input.staffId,
      branch_id: input.branchId,
      day_of_week: input.dayOfWeek,
      start_time: input.startTime,
      end_time: input.endTime,
      is_working: true,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as StaffScheduleRecord;
}

export async function deleteStaffSchedule(id: string): Promise<void> {
  const { error } = await supabase().from('staff_schedules').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function fetchScheduleBlocks(): Promise<ScheduleBlockRecord[]> {
  const { data, error } = await supabase()
    .from('schedule_blocks')
    .select('*')
    .order('block_date', { ascending: true });
  return unwrap(data as ScheduleBlockRecord[] | null, error, []);
}

export async function createScheduleBlock(input: {
  staffId: string;
  blockDate: string;
  startTime: string;
  endTime: string;
  reason: string | null;
}): Promise<ScheduleBlockRecord> {
  const { data, error } = await supabase()
    .from('schedule_blocks')
    .insert({
      staff_id: input.staffId,
      block_date: input.blockDate,
      start_time: input.startTime,
      end_time: input.endTime,
      reason: input.reason,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as ScheduleBlockRecord;
}

export async function deleteScheduleBlock(id: string): Promise<void> {
  const { error } = await supabase().from('schedule_blocks').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------- RRHH / Nómina ----------
export async function fetchStaffHrProfiles(): Promise<StaffHrProfile[]> {
  const { data, error } = await supabase()
    .from('staff_hr_profiles')
    .select('*')
    .order('created_at', { ascending: true });
  return unwrap(data as StaffHrProfile[] | null, error, []);
}

export async function upsertStaffHrProfile(input: StaffHrProfileInput): Promise<StaffHrProfile> {
  const { data, error } = await supabase()
    .from('staff_hr_profiles')
    .upsert(input, { onConflict: 'staff_id' })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as StaffHrProfile;
}

export async function fetchPayrollPreview(
  periodStart: string,
  periodEnd: string
): Promise<PayrollPreviewRow[]> {
  const { data, error } = await supabase().rpc('get_payroll_preview', {
    p_period_start: periodStart,
    p_period_end: periodEnd,
  });
  return unwrap(data as PayrollPreviewRow[] | null, error, []);
}

export async function registerStaffPayment(input: {
  staffId: string;
  periodStart: string;
  periodEnd: string;
  bonus?: number;
  deduction?: number;
  paymentMethod?: string | null;
  notes?: string | null;
}): Promise<StaffPayment> {
  const { data, error } = await supabase().rpc('register_staff_payment', {
    p_staff_id: input.staffId,
    p_period_start: input.periodStart,
    p_period_end: input.periodEnd,
    p_bonus: input.bonus ?? 0,
    p_deduction: input.deduction ?? 0,
    p_payment_method: input.paymentMethod ?? null,
    p_notes: input.notes ?? null,
  });
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  return row as StaffPayment;
}

export async function fetchStaffPayments(): Promise<StaffPayment[]> {
  const { data, error } = await supabase()
    .from('staff_payments')
    .select('*')
    .order('paid_at', { ascending: false });
  return unwrap(data as StaffPayment[] | null, error, []);
}

export async function deleteStaffPayment(id: string): Promise<void> {
  const { error } = await supabase().from('staff_payments').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function fetchMyHrDashboard(): Promise<MyHrDashboard> {
  const { data, error } = await supabase().rpc('get_my_hr_dashboard');
  if (error) throw new Error(error.message);
  return data as MyHrDashboard;
}

export interface CreateStaffAccountInput {
  fullName: string;
  email: string;
  password?: string;
  role: string;
  branchId?: string | null;
  phone?: string | null;
  hr?: {
    positionTitle?: string | null;
    employmentType?: EmploymentType;
    baseAmount?: number;
    payFrequency?: PayFrequency;
    commissionRate?: number;
    perServiceFee?: number;
    hireDate?: string;
    paymentMethod?: string | null;
    status?: HrStatus;
    notes?: string | null;
  };
}

export interface CreateStaffAccountResult {
  mode: 'created' | 'existing';
  id: string;
  email: string;
  password?: string;
  role: string;
  message: string;
}

export async function createStaffAccount(
  input: CreateStaffAccountInput
): Promise<CreateStaffAccountResult> {
  const res = await fetch('/api/admin/staff', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'No se pudo crear la cuenta del integrante.');
  }
  return data as CreateStaffAccountResult;
}

export interface ProfileDirectoryItem {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: string;
  branch_id: string | null;
  avatar_url: string | null;
}

export async function fetchProfilesDirectory(): Promise<ProfileDirectoryItem[]> {
  const { data, error } = await supabase()
    .from('profiles')
    .select('id, full_name, email, phone, role, branch_id, avatar_url')
    .order('full_name');
  return unwrap(data as ProfileDirectoryItem[] | null, error, []);
}

export async function createPet(input: {
  ownerId: string;
  name: string;
  species: string;
  breed: string | null;
  age: number | null;
  birthDate?: string | null;
  weight: number | null;
  heightCm?: number | null;
  allergies: string[] | null;
  medicalNotes: string | null;
  photoUrl?: string | null;
}): Promise<PetRecord> {
  const { data, error } = await supabase()
    .from('pets')
    .insert({
      owner_id: input.ownerId,
      name: input.name,
      species: input.species,
      breed: input.breed,
      age: input.age,
      birth_date: input.birthDate ?? null,
      weight: input.weight,
      height_cm: input.heightCm ?? null,
      allergies: input.allergies,
      medical_notes: input.medicalNotes,
      photo_url: input.photoUrl ?? null,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as PetRecord;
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
    p_distance_km: input.distanceKm ?? null,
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
  lng: number,
  metrics?: {
    heading?: number | null;
    speed?: number | null;
    accuracy?: number | null;
  }
): Promise<void> {
  const { error } = await supabase().rpc('driver_update_tracking', {
    p_appointment_id: appointmentId,
    p_lat: lat,
    p_lng: lng,
    p_heading: metrics?.heading ?? null,
    p_speed: metrics?.speed ?? null,
    p_accuracy: metrics?.accuracy ?? null,
  });
  if (error) throw new Error(error.message);
}

export async function updateMyDriverProfile(patch: {
  full_name?: string;
  phone?: string | null;
  avatar_url?: string | null;
  vehicle_model?: string | null;
  license_plate?: string | null;
}): Promise<void> {
  const client = supabase();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) throw new Error('Debes iniciar sesión.');
  const { error } = await client.from('profiles').update(patch).eq('id', user.id);
  if (error) throw new Error(error.message);
}

export async function fetchMyDriverStatus(): Promise<DriverStatus | null> {
  const client = supabase();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return null;
  const { data, error } = await client
    .from('driver_status')
    .select('driver_id, is_online, current_lat, current_lng, heading, speed, accuracy, updated_at')
    .eq('driver_id', user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as DriverStatus | null) ?? null;
}

export async function setDriverStatus(input: {
  isOnline: boolean;
  lat?: number | null;
  lng?: number | null;
  heading?: number | null;
  speed?: number | null;
  accuracy?: number | null;
}): Promise<void> {
  const { error } = await supabase().rpc('set_driver_status', {
    p_is_online: input.isOnline,
    p_lat: input.lat ?? null,
    p_lng: input.lng ?? null,
    p_heading: input.heading ?? null,
    p_speed: input.speed ?? null,
    p_accuracy: input.accuracy ?? null,
  });
  if (error) throw new Error(error.message);
}

export async function acceptAppointmentDriver(appointmentId: string): Promise<void> {
  const { error } = await supabase().rpc('driver_accept_appointment', {
    p_appointment_id: appointmentId,
  });
  if (error) throw new Error(error.message);
}

export async function rejectAppointmentDriver(
  appointmentId: string,
  reason?: string | null
): Promise<void> {
  const { error } = await supabase().rpc('driver_reject_appointment', {
    p_appointment_id: appointmentId,
    p_reason: reason ?? null,
  });
  if (error) throw new Error(error.message);
}

export async function switchAppointmentModality(
  appointmentId: string,
  target: AppointmentLocationType,
  distanceKm?: number | null
): Promise<void> {
  const { error } = await supabase().rpc('switch_appointment_modality', {
    p_appointment_id: appointmentId,
    p_target: target,
    p_distance_km: distanceKm ?? null,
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

export async function fetchProducts(includeInactive = false): Promise<ProductRecord[]> {
  let query = supabase().from('products').select('*').order('name');
  if (!includeInactive) query = query.eq('is_active', true);
  const { data, error } = await query;
  return unwrap(data as ProductRecord[] | null, error, []);
}

export async function updateProduct(
  productId: string,
  patch: Partial<
    Pick<
      ProductRecord,
      | 'name'
      | 'description'
      | 'category'
      | 'price'
      | 'cost_price'
      | 'stock'
      | 'is_active'
      | 'image_url'
      | 'has_tax'
      | 'tax_rate'
    >
  >
): Promise<void> {
  const { error } = await supabase().from('products').update(patch).eq('id', productId);
  if (error) throw new Error(error.message);
}

export async function fetchPromotions(): Promise<PromotionRecord[]> {
  const { data, error } = await supabase()
    .from('promotional_banners')
    .select('*')
    .order('created_at', { ascending: false });
  return unwrap(data as PromotionRecord[] | null, error, []);
}

export async function createPromotion(input: {
  title: string;
  description: string | null;
  imageUrl: string | null;
  targetCategory: string | null;
  discount: number | null;
}): Promise<void> {
  const { error } = await supabase().from('promotional_banners').insert({
    title: input.title,
    description: input.description,
    image_url: input.imageUrl,
    target_service_category: input.targetCategory,
    discount_percentage: input.discount,
    is_active: true,
  });
  if (error) throw new Error(error.message);
}

export async function updatePromotion(
  id: string,
  patch: Partial<Pick<PromotionRecord, 'title' | 'description' | 'image_url' | 'target_service_category' | 'discount_percentage' | 'is_active'>>
): Promise<void> {
  const { error } = await supabase().from('promotional_banners').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deletePromotion(id: string): Promise<void> {
  const { error } = await supabase().from('promotional_banners').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function fetchConsultations(petId?: string): Promise<ConsultationRecord[]> {
  const { data, error } = await supabase().rpc('get_consultations_feed', {
    p_pet_id: petId ?? null,
  });
  return unwrap(data as ConsultationRecord[] | null, error, []);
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
export function todayLocalISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function formatDateShort(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Sin fecha';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export const WEEKDAY_LABELS: Record<number, string> = {
  1: 'Lun',
  2: 'Mar',
  3: 'Mié',
  4: 'Jue',
  5: 'Vie',
  6: 'Sáb',
  7: 'Dom',
};

export const WEEKDAY_FULL_LABELS: Record<string, string> = {
  monday: 'Lunes',
  tuesday: 'Martes',
  wednesday: 'Miércoles',
  thursday: 'Jueves',
  friday: 'Viernes',
  saturday: 'Sábado',
  sunday: 'Domingo',
};

export const DAY_OF_WEEK_OPTIONS: { value: DayOfWeek; label: string }[] = [
  { value: 'monday', label: 'Lunes' },
  { value: 'tuesday', label: 'Martes' },
  { value: 'wednesday', label: 'Miércoles' },
  { value: 'thursday', label: 'Jueves' },
  { value: 'friday', label: 'Viernes' },
  { value: 'saturday', label: 'Sábado' },
  { value: 'sunday', label: 'Domingo' },
];

export function branchHoursLabel(branch: { open_time?: string | null; close_time?: string | null } | null | undefined): string {
  if (!branch?.open_time || !branch?.close_time) return '';
  return `${branch.open_time.slice(0, 5)} – ${branch.close_time.slice(0, 5)}`;
}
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

export function compensationSummary(
  hr:
    | {
        employment_type?: string | null;
        base_amount?: number | null;
        pay_frequency?: string | null;
        commission_rate?: number | null;
        per_service_fee?: number | null;
      }
    | null
    | undefined
): string {
  if (!hr) return 'Sin esquema de pago';
  const type = (hr.employment_type ?? 'salary') as EmploymentType;
  const freq = (hr.pay_frequency ?? 'biweekly') as PayFrequency;
  const parts: string[] = [];
  if (type === 'salary' || type === 'mixed') {
    if (Number(hr.base_amount ?? 0) > 0) {
      parts.push(`${formatMoney(hr.base_amount)} ${PAY_FREQUENCY_LABELS[freq] ?? freq}`);
    }
  }
  if (type === 'honorarios' || type === 'mixed') {
    if (Number(hr.commission_rate ?? 0) > 0) {
      parts.push(`${Number(hr.commission_rate)}% por servicio`);
    }
    if (Number(hr.per_service_fee ?? 0) > 0) {
      parts.push(`${formatMoney(hr.per_service_fee)} por servicio`);
    }
  }
  if (parts.length === 0) {
    if (type === 'honorarios') return 'Honorarios por servicio (sin tarifa configurada)';
    if (type === 'mixed') return 'Mixto (sin montos configurados)';
    return 'Sueldo fijo (sin monto configurado)';
  }
  return parts.join(' + ');
}

/** Devuelve el rango del periodo actual según la frecuencia de pago. */
export function currentPayPeriod(frequency: PayFrequency, baseDate?: Date): { start: string; end: string } {
  const d = baseDate ?? new Date();
  const y = d.getFullYear();
  const m = d.getMonth();
  const day = d.getDate();
  const iso = (date: Date) => {
    const yy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  };
  if (frequency === 'weekly') {
    const dow = d.getDay();
    const diffToMonday = (dow + 6) % 7;
    const start = new Date(y, m, day - diffToMonday);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    return { start: iso(start), end: iso(end) };
  }
  if (frequency === 'monthly') {
    return {
      start: iso(new Date(y, m, 1)),
      end: iso(new Date(y, m + 1, 0)),
    };
  }
  // Quincenal: día 1-15 o 16-fin de mes
  if (day <= 15) {
    return { start: iso(new Date(y, m, 1)), end: iso(new Date(y, m, 15)) };
  }
  return { start: iso(new Date(y, m, 16)), end: iso(new Date(y, m + 1, 0)) };
}


// ═══════════════════════════════════════════════════════════════
// EXPERIENCIA COMPLETA DEL CLIENTE
// ═══════════════════════════════════════════════════════════════

async function requireUserId(): Promise<string> {
  const client = supabase();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) throw new Error('Debes iniciar sesión.');
  return user.id;
}

// ---------- Perfil del cliente ----------
export async function updateMyClientProfile(patch: {
  full_name?: string;
  phone?: string | null;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  avatar_url?: string | null;
}): Promise<void> {
  const uid = await requireUserId();
  const { error } = await supabase().from('profiles').update(patch).eq('id', uid);
  if (error) throw new Error(error.message);
}

// ---------- Direcciones guardadas ----------
export async function fetchSavedAddresses(): Promise<SavedAddress[]> {
  const { data, error } = await supabase()
    .from('saved_addresses')
    .select('*')
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: true });
  return unwrap(data as SavedAddress[] | null, error, []);
}

export async function createSavedAddress(input: {
  label: string;
  icon?: string;
  address: string;
  lat?: number | null;
  lng?: number | null;
  notes?: string | null;
  is_default?: boolean;
}): Promise<SavedAddress> {
  const uid = await requireUserId();
  const client = supabase();
  const isFirst = (await fetchSavedAddresses()).length === 0;
  const makeDefault = Boolean(input.is_default) || isFirst;
  if (makeDefault) {
    await client.from('saved_addresses').update({ is_default: false }).eq('user_id', uid).eq('is_default', true);
  }
  const { data, error } = await client
    .from('saved_addresses')
    .insert({
      user_id: uid,
      label: input.label.trim() || 'Dirección',
      icon: input.icon || 'home',
      address: input.address.trim(),
      lat: input.lat ?? null,
      lng: input.lng ?? null,
      notes: input.notes?.trim() || null,
      is_default: makeDefault,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as SavedAddress;
}

export async function updateSavedAddress(
  id: string,
  patch: Partial<Pick<SavedAddress, 'label' | 'icon' | 'address' | 'lat' | 'lng' | 'notes' | 'is_default'>>
): Promise<void> {
  const uid = await requireUserId();
  const client = supabase();
  if (patch.is_default) {
    await client.from('saved_addresses').update({ is_default: false }).eq('user_id', uid).eq('is_default', true);
  }
  const { error } = await client.from('saved_addresses').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function setDefaultSavedAddress(id: string): Promise<void> {
  const uid = await requireUserId();
  const client = supabase();
  await client.from('saved_addresses').update({ is_default: false }).eq('user_id', uid).eq('is_default', true);
  const { error } = await client.from('saved_addresses').update({ is_default: true }).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteSavedAddress(id: string): Promise<void> {
  const { error } = await supabase().from('saved_addresses').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------- Pedidos de tienda ----------
export async function createStoreOrder(input: {
  branchId: string;
  items: { product_id: string; quantity: number }[];
  fulfillment: 'pickup' | 'delivery';
  paymentMethod: string;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  notes?: string | null;
}): Promise<string> {
  const { data, error } = await supabase().rpc('create_store_order', {
    p_branch_id: input.branchId,
    p_items: input.items,
    p_fulfillment: input.fulfillment,
    p_payment_method: input.paymentMethod,
    p_address: input.address ?? null,
    p_lat: input.lat ?? null,
    p_lng: input.lng ?? null,
    p_notes: input.notes ?? null,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

function mapOrderRow(row: Record<string, unknown>): CustomerOrder {
  const branches = row.branches as { name?: string | null; address?: string | null } | null | undefined;
  const profiles = row.profiles as { full_name?: string | null } | null | undefined;
  const rest = { ...row };
  delete rest.branches;
  delete rest.profiles;
  return {
    ...(rest as unknown as CustomerOrder),
    branch_name: branches?.name ?? null,
    branch_address: branches?.address ?? null,
    client_name: profiles?.full_name ?? null,
  } as CustomerOrder;
}

async function attachOrderItems(orders: CustomerOrder[]): Promise<CustomerOrder[]> {
  if (orders.length === 0) return orders;
  const ids = orders.map((o) => o.id);
  const { data, error } = await supabase()
    .from('customer_order_items')
    .select('*')
    .in('order_id', ids)
    .order('created_at', { ascending: true });
  if (error) return orders;
  const items = (data ?? []) as CustomerOrderItem[];
  return orders.map((o) => ({ ...o, items: items.filter((i) => i.order_id === o.id) }));
}

export async function fetchMyOrders(): Promise<CustomerOrder[]> {
  const { data, error } = await supabase()
    .from('customer_orders')
    .select('*, branches(name, address)')
    .order('created_at', { ascending: false })
    .limit(50);
  const orders = unwrap(data as Record<string, unknown>[] | null, error, []).map(mapOrderRow);
  return attachOrderItems(orders);
}

export async function fetchAllOrders(): Promise<CustomerOrder[]> {
  const { data, error } = await supabase()
    .from('customer_orders')
    .select('*, branches(name, address), profiles(full_name)')
    .order('created_at', { ascending: false })
    .limit(100);
  const orders = unwrap(data as Record<string, unknown>[] | null, error, []).map(mapOrderRow);
  return attachOrderItems(orders);
}

export async function cancelStoreOrder(orderId: string): Promise<void> {
  const { error } = await supabase().rpc('cancel_store_order', { p_order_id: orderId });
  if (error) throw new Error(error.message);
}

export async function payOrder(orderId: string): Promise<PaymentReceipt> {
  const { data, error } = await supabase().rpc('pay_order', { p_order_id: orderId });
  if (error) throw new Error(error.message);
  return data as PaymentReceipt;
}

export async function updateStoreOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const { error } = await supabase().rpc('update_store_order_status', {
    p_order_id: orderId,
    p_status: status,
  });
  if (error) throw new Error(error.message);
}

// ---------- Pagos, comprobantes y lealtad ----------
export async function payAppointment(appointmentId: string): Promise<PaymentReceipt> {
  const { data, error } = await supabase().rpc('pay_appointment', {
    p_appointment_id: appointmentId,
  });
  if (error) throw new Error(error.message);
  return data as PaymentReceipt;
}

export async function fetchPaymentReceipts(): Promise<PaymentReceipt[]> {
  const { data, error } = await supabase()
    .from('payment_receipts')
    .select('*')
    .order('paid_at', { ascending: false })
    .limit(100);
  return unwrap(data as PaymentReceipt[] | null, error, []);
}

export async function fetchMyLoyalty(): Promise<LoyaltySummary> {
  const { data, error } = await supabase().rpc('get_my_loyalty');
  if (error) throw new Error(error.message);
  return data as LoyaltySummary;
}

export async function activateMembership(): Promise<{ receipt: PaymentReceipt; active_until: string }> {
  const { data, error } = await supabase().rpc('activate_membership', { p_plan: 'prime' });
  if (error) throw new Error(error.message);
  return data as { receipt: PaymentReceipt; active_until: string };
}

// ---------- Calificaciones e incidencias ----------
export async function fetchAppointmentReview(appointmentId: string): Promise<AppointmentReview | null> {
  const { data, error } = await supabase()
    .from('appointment_reviews')
    .select('*')
    .eq('appointment_id', appointmentId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as AppointmentReview | null) ?? null;
}

export async function submitAppointmentReview(input: {
  appointmentId: string;
  driverRating?: number | null;
  serviceRating?: number | null;
  comment?: string | null;
}): Promise<AppointmentReview> {
  const { data, error } = await supabase().rpc('submit_appointment_review', {
    p_appointment_id: input.appointmentId,
    p_driver_rating: input.driverRating ?? null,
    p_service_rating: input.serviceRating ?? null,
    p_comment: input.comment?.trim() || null,
  });
  if (error) throw new Error(error.message);
  return data as AppointmentReview;
}

export async function fetchAppointmentIncidents(appointmentId: string): Promise<AppointmentIncident[]> {
  const { data, error } = await supabase()
    .from('appointment_incidents')
    .select('*')
    .eq('appointment_id', appointmentId)
    .order('created_at', { ascending: false });
  return unwrap(data as AppointmentIncident[] | null, error, []);
}

/** Incidencias de todas las citas para el panel administrativo. */
export async function fetchAllAppointmentIncidents(): Promise<AppointmentIncident[]> {
  const { data, error } = await supabase()
    .from('appointment_incidents')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  return unwrap(data as AppointmentIncident[] | null, error, []);
}

export async function createAppointmentIncident(input: {
  appointmentId: string;
  category: string;
  description: string;
}): Promise<string> {
  const { data, error } = await supabase().rpc('create_appointment_incident', {
    p_appointment_id: input.appointmentId,
    p_category: input.category,
    p_description: input.description,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

// ---------- Notificaciones en dispositivo ----------
export async function fetchNotificationPreferences(): Promise<NotificationPreferences> {
  const uid = await requireUserId();
  const { data, error } = await supabase()
    .from('notification_preferences')
    .select('*')
    .eq('user_id', uid)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (data) return data as NotificationPreferences;
  return {
    user_id: uid,
    push_enabled: true,
    reminders_enabled: true,
    orders_enabled: true,
    promotions_enabled: false,
  };
}

export async function saveNotificationPreferences(
  patch: Partial<Omit<NotificationPreferences, 'user_id'>>
): Promise<NotificationPreferences> {
  const uid = await requireUserId();
  const current = await fetchNotificationPreferences();
  const next = { ...current, ...patch, user_id: uid };
  const { data, error } = await supabase()
    .from('notification_preferences')
    .upsert(next, { onConflict: 'user_id' })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as NotificationPreferences;
}

export async function registerPushToken(input: {
  token: string;
  platform: string;
  device_label?: string | null;
}): Promise<void> {
  const uid = await requireUserId();
  const { error } = await supabase()
    .from('push_tokens')
    .upsert(
      {
        user_id: uid,
        token: input.token,
        platform: input.platform,
        device_label: input.device_label ?? null,
      },
      { onConflict: 'user_id,token' }
    );
  if (error) throw new Error(error.message);
}

export async function unregisterPushToken(token: string): Promise<void> {
  const uid = await requireUserId();
  const { error } = await supabase()
    .from('push_tokens')
    .delete()
    .eq('user_id', uid)
    .eq('token', token);
  if (error) throw new Error(error.message);
}

// ---------- Modo familia ----------
export async function fetchFamilyMembers(): Promise<FamilyMember[]> {
  const { data, error } = await supabase().rpc('get_my_family');
  if (error) throw new Error(error.message);
  return Array.isArray(data) ? (data as FamilyMember[]) : [];
}

export async function addFamilyMember(email: string): Promise<FamilyMember> {
  const { data, error } = await supabase().rpc('add_family_member', { p_email: email.trim() });
  if (error) throw new Error(error.message);
  return data as FamilyMember;
}

export async function removeFamilyMember(memberId: string): Promise<void> {
  const { error } = await supabase().rpc('remove_family_member', { p_member_id: memberId });
  if (error) throw new Error(error.message);
}

// ---------- Recordatorios de medicamentos ----------
export async function fetchMedicationReminders(petId?: string): Promise<MedicationReminder[]> {
  let query = supabase().from('medication_reminders').select('*').order('created_at', { ascending: false });
  if (petId) query = query.eq('pet_id', petId);
  const { data, error } = await query;
  return unwrap(data as MedicationReminder[] | null, error, []);
}

export async function createMedicationReminder(input: {
  petId: string | null;
  prescriptionId?: string | null;
  medicationName: string;
  dosage?: string | null;
  reminderTime: string;
  startDate: string;
  endDate?: string | null;
}): Promise<MedicationReminder> {
  const uid = await requireUserId();
  const { data, error } = await supabase()
    .from('medication_reminders')
    .insert({
      user_id: uid,
      pet_id: input.petId,
      prescription_id: input.prescriptionId ?? null,
      medication_name: input.medicationName,
      dosage: input.dosage ?? null,
      reminder_time: input.reminderTime,
      start_date: input.startDate,
      end_date: input.endDate ?? null,
      active: true,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as MedicationReminder;
}

export async function updateMedicationReminder(
  id: string,
  patch: Partial<Pick<MedicationReminder, 'reminder_time' | 'active' | 'end_date'>>
): Promise<void> {
  const { error } = await supabase().from('medication_reminders').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteMedicationReminder(id: string): Promise<void> {
  const { error } = await supabase().from('medication_reminders').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------- Citas recurrentes ----------
export async function createRecurringFromAppointment(
  appointmentId: string,
  frequency: RecurringFrequency
): Promise<string> {
  const { data, error } = await supabase().rpc('create_recurring_from_appointment', {
    p_appointment_id: appointmentId,
    p_frequency: frequency,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

export async function fetchRecurringRules(): Promise<RecurringRule[]> {
  const { data, error } = await supabase()
    .from('recurring_appointments')
    .select('*')
    .order('next_run_date', { ascending: true });
  return unwrap(data as RecurringRule[] | null, error, []);
}

export async function setRecurringActive(id: string, isActive: boolean): Promise<void> {
  const { error } = await supabase().from('recurring_appointments').update({ is_active: isActive }).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteRecurringRule(id: string): Promise<void> {
  const { error } = await supabase().from('recurring_appointments').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function processMyRecurringAppointments(): Promise<{ created: number }> {
  const { data, error } = await supabase().rpc('process_my_recurring_appointments');
  if (error) throw new Error(error.message);
  const raw = (data ?? {}) as { created?: number };
  return { created: Number(raw.created ?? 0) };
}

// ---------- Urgencias 24h ----------
export async function createUrgentRequest(input: {
  petId?: string | null;
  branchId?: string | null;
  symptoms: string;
  phone?: string | null;
}): Promise<string> {
  const { data, error } = await supabase().rpc('create_urgent_request', {
    p_pet_id: input.petId ?? null,
    p_branch_id: input.branchId ?? null,
    p_symptoms: input.symptoms,
    p_phone: input.phone ?? null,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

export async function fetchMyUrgentRequests(): Promise<UrgentRequest[]> {
  const { data, error } = await supabase()
    .from('urgent_requests')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20);
  return unwrap(data as UrgentRequest[] | null, error, []);
}

/** Listado de urgencias para el panel administrativo (RLS permite staff). */
export async function fetchAllUrgentRequests(): Promise<UrgentRequest[]> {
  const { data, error } = await supabase()
    .from('urgent_requests')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  return unwrap(data as UrgentRequest[] | null, error, []);
}

export async function cancelUrgentRequest(id: string): Promise<void> {
  const { error } = await supabase().from('urgent_requests').update({ status: 'cancelled' }).eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------- Lista de espera ----------
export async function joinWaitlist(input: {
  branchId: string;
  petId?: string | null;
  serviceId?: string | null;
  preferredDate?: string | null;
  preferredTimeStart?: string | null;
  preferredTimeEnd?: string | null;
  notes?: string | null;
}): Promise<string> {
  const { data, error } = await supabase().rpc('join_waitlist', {
    p_branch_id: input.branchId,
    p_pet_id: input.petId ?? null,
    p_service_id: input.serviceId ?? null,
    p_preferred_date: input.preferredDate ?? null,
    p_preferred_time_start: input.preferredTimeStart ?? null,
    p_preferred_time_end: input.preferredTimeEnd ?? null,
    p_notes: input.notes?.trim() || null,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

export async function fetchMyWaitlist(): Promise<WaitlistEntry[]> {
  const { data, error } = await supabase()
    .from('waitlist_entries')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(30);
  return unwrap(data as WaitlistEntry[] | null, error, []);
}

export async function cancelWaitlistEntry(id: string): Promise<void> {
  const { error } = await supabase().from('waitlist_entries').update({ status: 'cancelled' }).eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------- Herramientas del panel administrativo ----------
export async function fetchAllVaccines(): Promise<VaccineRecord[]> {
  const { data, error } = await supabase()
    .from('pet_vaccines')
    .select('*')
    .order('next_due_date', { ascending: true, nullsFirst: false });
  const rows = unwrap(data as Record<string, unknown>[] | null, error, []);
  return rows.map((row) => ({ ...(row as unknown as VaccineRecord), vet_name: null }));
}

export async function fetchAllDewormings(): Promise<DewormingRecord[]> {
  const { data, error } = await supabase()
    .from('pet_dewormings')
    .select('*')
    .order('next_due_date', { ascending: true, nullsFirst: false });
  const rows = unwrap(data as Record<string, unknown>[] | null, error, []);
  return rows.map((row) => ({ ...(row as unknown as DewormingRecord), vet_name: null }));
}

export async function sendClinicalReminder(input: {
  petId: string;
  kind: 'vaccine' | 'deworming' | 'prescription' | 'custom';
  title: string;
  body?: string | null;
  dueAt?: string | null;
}): Promise<string> {
  const { data, error } = await supabase().rpc('staff_send_clinical_reminder', {
    p_pet_id: input.petId,
    p_kind: input.kind,
    p_title: input.title,
    p_body: input.body ?? null,
    p_due_at: input.dueAt ?? null,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

export async function updateUrgentRequestStatus(id: string, status: UrgentStatus): Promise<void> {
  const { error } = await supabase().rpc('staff_update_urgent_request', {
    p_id: id,
    p_status: status,
  });
  if (error) throw new Error(error.message);
}

export async function updateIncidentStatus(
  id: string,
  status: AppointmentIncident['status']
): Promise<void> {
  const { error } = await supabase().rpc('staff_update_incident', {
    p_id: id,
    p_status: status,
  });
  if (error) throw new Error(error.message);
}

export async function fetchAllWaitlistEntries(): Promise<WaitlistEntry[]> {
  const { data, error } = await supabase()
    .from('waitlist_entries')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(150);
  return unwrap(data as WaitlistEntry[] | null, error, []);
}

export async function updateWaitlistEntryStatus(
  id: string,
  status: WaitlistEntry['status']
): Promise<void> {
  const { error } = await supabase().rpc('staff_update_waitlist_entry', {
    p_id: id,
    p_status: status,
  });
  if (error) throw new Error(error.message);
}

export async function staffCollectPayment(
  kind: 'appointment' | 'order',
  id: string,
  method: 'cash' | 'card' | 'transfer' | 'online' = 'cash'
): Promise<PaymentReceipt> {
  const { data, error } = await supabase().rpc('staff_collect_payment', {
    p_kind: kind,
    p_id: id,
    p_method: method,
  });
  if (error) throw new Error(error.message);
  return data as PaymentReceipt;
}

export async function fetchAllPaymentReceipts(): Promise<PaymentReceipt[]> {
  const { data, error } = await supabase()
    .from('payment_receipts')
    .select('*, profiles(full_name)')
    .order('paid_at', { ascending: false })
    .limit(150);
  const rows = unwrap(data as Record<string, unknown>[] | null, error, []);
  return rows.map((row) => {
    const profiles = row.profiles as { full_name?: string | null } | null | undefined;
    const rest = { ...row };
    delete rest.profiles;
    return {
      ...(rest as unknown as PaymentReceipt),
      client_name: profiles?.full_name ?? null,
    } as PaymentReceipt;
  });
}

// ---------- Seguimiento y carnet compartibles (público) ----------
export async function fetchSharedTracking(token: string): Promise<SharedTracking | null> {
  const { data, error } = await supabase().rpc('get_shared_tracking', { p_token: token });
  if (error) throw new Error(error.message);
  return (data as SharedTracking | null) ?? null;
}

export async function fetchSharedPetCarnet(token: string): Promise<SharedPetCarnet | null> {
  const { data, error } = await supabase().rpc('get_shared_pet_carnet', { p_token: token });
  if (error) throw new Error(error.message);
  return (data as SharedPetCarnet | null) ?? null;
}

export async function fetchPetById(petId: string): Promise<PetRecord | null> {
  const { data, error } = await supabase().from('pets').select('*').eq('id', petId).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as PetRecord | null) ?? null;
}

export async function updatePetProfile(
  petId: string,
  patch: Partial<Pick<PetRecord, 'name' | 'breed' | 'age' | 'birth_date' | 'weight' | 'height_cm' | 'allergies' | 'medical_notes' | 'photo_url'>>
): Promise<void> {
  const { error } = await supabase().from('pets').update(patch).eq('id', petId);
  if (error) throw new Error(error.message);
}

export async function ensureShareTokens(petId?: string): Promise<void> {
  // Los share_token se generan por defecto en la base; esta función asegura
  // que las mascotas creadas antes de la migración tengan uno.
  if (petId) {
    const { error } = await supabase().from('pets').update({}).eq('id', petId);
    if (error) throw new Error(error.message);
  }
}
