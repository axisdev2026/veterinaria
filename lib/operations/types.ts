export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'driver_assigned'
  | 'in_transit'
  | 'arrived_at_home'
  | 'picked_up'
  | 'arrived_at_clinic'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type AppointmentLocationType = 'clinic' | 'home_visit';

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  driver_assigned: 'Chofer asignado',
  in_transit: 'En camino',
  arrived_at_home: 'En domicilio',
  picked_up: 'Mascota recogida',
  arrived_at_clinic: 'En clínica',
  in_progress: 'En consulta',
  completed: 'Completada',
  cancelled: 'Cancelada',
};

export const APPOINTMENT_STATUS_COLORS: Record<AppointmentStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  confirmed: 'bg-blue-50 text-blue-800 border-blue-200',
  driver_assigned: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  in_transit: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  arrived_at_home: 'bg-teal-50 text-teal-800 border-teal-200',
  picked_up: 'bg-teal-50 text-teal-800 border-teal-200',
  arrived_at_clinic: 'bg-violet-50 text-violet-800 border-violet-200',
  in_progress: 'bg-purple-50 text-purple-800 border-purple-200',
  completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
};

export const ACTIVE_STATUSES: AppointmentStatus[] = [
  'pending',
  'confirmed',
  'driver_assigned',
  'in_transit',
  'arrived_at_home',
  'picked_up',
  'arrived_at_clinic',
  'in_progress',
];

export interface AppointmentServiceItem {
  id: string | null;
  name: string;
  price: number;
  category: string | null;
  icon: string | null;
  duration_minutes: number | null;
}

export interface StatusHistoryItem {
  status: AppointmentStatus;
  note: string | null;
  created_at: string;
  changed_by: string | null;
}

export interface FeedAppointment {
  id: string;
  client_id: string;
  pet_id: string;
  branch_id: string | null;
  branch_name: string | null;
  branch_address: string | null;
  branch_lat: number | null;
  branch_lng: number | null;
  assigned_staff_id: string | null;
  assigned_driver_id: string | null;
  driver_accepted_at: string | null;
  location_type: AppointmentLocationType;
  address: string | null;
  lat: number | null;
  lng: number | null;
  scheduled_date: string;
  scheduled_start_time: string;
  scheduled_end_time: string;
  status: AppointmentStatus;
  subtotal: number;
  tax_amount: number;
  estimated_cost: number;
  final_cost: number | null;
  home_visit_fee: number | null;
  home_visit_distance_km: number | null;
  home_visit_mode: string | null;
  home_visit_km_included: number | null;
  home_visit_extra_km: number | null;
  payment_method: string;
  payment_status?: 'pending' | 'paid' | 'refunded';
  share_token?: string | null;
  notes: string | null;
  cancelled_reason: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  pet_name: string | null;
  pet_photo: string | null;
  species: string | null;
  breed: string | null;
  pet_age: number | null;
  pet_weight: number | null;
  pet_allergies: string[] | null;
  owner_name: string | null;
  owner_phone: string | null;
  owner_photo: string | null;
  owner_address: string | null;
  assigned_vet_name: string | null;
  assigned_vet_photo: string | null;
  driver_name: string | null;
  driver_phone: string | null;
  driver_photo: string | null;
  driver_vehicle: string | null;
  driver_plate: string | null;
  driver_rating?: number | null;
  driver_lat: number | null;
  driver_lng: number | null;
  driver_heading: number | null;
  driver_speed: number | null;
  tracking_updated_at: string | null;
  services: AppointmentServiceItem[];
  service_summary: string | null;
  status_history: StatusHistoryItem[];
}

export interface Branch {
  id: string;
  name: string;
  address: string;
  phone: string | null;
  lat: number | null;
  lng: number | null;
  manager_name: string | null;
  is_active: boolean;
  open_time: string;
  close_time: string;
  working_days: number[];
  home_visit_mode: 'fixed' | 'distance';
  home_visit_fee: number;
  home_visit_per_km: number;
  home_visit_km_included: number;
  home_visit_cap: number;
  delivery_fee?: number;
  created_at?: string;
}

export interface ServiceCatalogItem {
  id: string;
  title: string;
  description: string | null;
  category: string;
  duration_minutes: number;
  required_role: string;
  base_price: number;
  has_tax: boolean;
  tax_rate: number;
  is_active: boolean;
  icon: string | null;
  created_at?: string;
}

export interface ServiceCatalogInput {
  title: string;
  description: string | null;
  category: string;
  duration_minutes: number;
  required_role: string;
  base_price: number;
  has_tax: boolean;
  tax_rate: number;
  is_active: boolean;
  icon: string | null;
}

export const SERVICE_CATEGORY_LABELS: Record<string, string> = {
  consultation: 'Consulta',
  grooming: 'Estética',
  vaccine: 'Vacunación',
  surgery: 'Cirugía',
  'de-worming': 'Desparasitación',
};

export const SERVICE_CATEGORY_OPTIONS: { value: string; label: string }[] = [
  { value: 'consultation', label: 'Consulta' },
  { value: 'grooming', label: 'Estética' },
  { value: 'vaccine', label: 'Vacunación' },
  { value: 'surgery', label: 'Cirugía' },
  { value: 'de-worming', label: 'Desparasitación' },
];

export const SERVICE_ROLE_OPTIONS: { value: string; label: string }[] = [
  { value: 'vet', label: 'Médico Veterinario' },
  { value: 'groomer', label: 'Estilista' },
  { value: 'manager', label: 'Gerente' },
  { value: 'admin', label: 'Administrador' },
];

/** Iconos precargados para seleccionar al crear o editar un servicio. */
export const SERVICE_ICON_OPTIONS: { emoji: string; label: string }[] = [
  { emoji: '🩺', label: 'Consulta' },
  { emoji: '💉', label: 'Vacuna' },
  { emoji: '💊', label: 'Medicamento' },
  { emoji: '🩹', label: 'Curas' },
  { emoji: '🦴', label: 'Cirugía / huesos' },
  { emoji: '🦷', label: 'Dental' },
  { emoji: '🔬', label: 'Laboratorio' },
  { emoji: '🩻', label: 'Rayos X' },
  { emoji: '🧬', label: 'Genética' },
  { emoji: '🌡️', label: 'Signos vitales' },
  { emoji: '🧪', label: 'Análisis' },
  { emoji: '🩸', label: 'Muestra de sangre' },
  { emoji: '💧', label: 'Hidratación' },
  { emoji: '🏥', label: 'Hospitalización' },
  { emoji: '🚑', label: 'Urgencias' },
  { emoji: '🛡️', label: 'Prevención' },
  { emoji: '✂️', label: 'Estética' },
  { emoji: '🛁', label: 'Baño' },
  { emoji: '🧼', label: 'Limpieza' },
  { emoji: '🪮', label: 'Cepillado' },
  { emoji: '🐾', label: 'General' },
  { emoji: '🐶', label: 'Perros' },
  { emoji: '🐱', label: 'Gatos' },
  { emoji: '🐰', label: 'Conejos' },
  { emoji: '🐦', label: 'Aves' },
  { emoji: '🦎', label: 'Reptiles' },
  { emoji: '🐹', label: 'Roedores' },
  { emoji: '🐛', label: 'Desparasitación' },
  { emoji: '🦟', label: 'Antipulgas' },
  { emoji: '❤️', label: 'Cuidado especial' },
];

export type DayOfWeek =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface StaffScheduleRecord {
  id: string;
  staff_id: string;
  branch_id: string;
  day_of_week: DayOfWeek;
  start_time: string;
  end_time: string;
  is_working: boolean;
  created_at?: string;
}

export interface ScheduleBlockRecord {
  id: string;
  staff_id: string;
  block_date: string;
  start_time: string;
  end_time: string;
  reason: string | null;
  created_at?: string;
}

export interface StaffMember {
  id: string;
  full_name: string;
  role: string;
  avatar_url: string | null;
  branch_id: string | null;
  phone: string | null;
  vehicle_model: string | null;
  license_plate: string | null;
  is_online?: boolean | null;
  driver_lat?: number | null;
  driver_lng?: number | null;
  driver_status_updated_at?: string | null;
  active_trip_count?: number | null;
}

export interface DriverStatus {
  driver_id: string;
  is_online: boolean;
  current_lat: number | null;
  current_lng: number | null;
  heading: number | null;
  speed: number | null;
  accuracy: number | null;
  updated_at: string;
}

// ---------- RRHH / Nómina ----------
export type EmploymentType = 'salary' | 'honorarios' | 'mixed';
export type PayFrequency = 'weekly' | 'biweekly' | 'monthly';
export type HrStatus = 'active' | 'inactive';

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  salary: 'Sueldo fijo',
  honorarios: 'Honorarios',
  mixed: 'Mixto (sueldo + comisiones)',
};

export const PAY_FREQUENCY_LABELS: Record<PayFrequency, string> = {
  weekly: 'Semanal',
  biweekly: 'Quincenal',
  monthly: 'Mensual',
};

export const PAY_FREQUENCY_DAYS: Record<PayFrequency, number> = {
  weekly: 7,
  biweekly: 15,
  monthly: 30,
};

export interface StaffHrProfile {
  staff_id: string;
  position_title: string | null;
  employment_type: EmploymentType;
  base_amount: number;
  pay_frequency: PayFrequency;
  commission_rate: number;
  per_service_fee: number;
  hire_date: string;
  payment_method: string | null;
  payment_details: string | null;
  status: HrStatus;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface StaffHrProfileInput {
  staff_id: string;
  position_title: string | null;
  employment_type: EmploymentType;
  base_amount: number;
  pay_frequency: PayFrequency;
  commission_rate: number;
  per_service_fee: number;
  hire_date: string;
  payment_method: string | null;
  payment_details: string | null;
  status: HrStatus;
  notes: string | null;
}

export interface StaffPayment {
  id: string;
  staff_id: string;
  period_start: string;
  period_end: string;
  base_amount: number;
  services_count: number;
  sales_total: number;
  commission_total: number;
  service_fee_total: number;
  bonus: number;
  deduction: number;
  total_amount: number;
  status: 'paid';
  paid_at: string;
  payment_method: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
}

export interface PayrollPreviewRow {
  staff_id: string;
  full_name: string;
  email: string;
  role: string;
  branch_id: string | null;
  position_title: string | null;
  employment_type: EmploymentType;
  pay_frequency: PayFrequency;
  base_amount: number;
  base_for_period: number;
  commission_rate: number;
  per_service_fee: number;
  services_count: number;
  sales_total: number;
  commission_total: number;
  service_fee_total: number;
  total_estimated: number;
  hr_status: HrStatus;
  payment_id: string | null;
  payment_total: number | null;
  payment_paid_at: string | null;
  payment_method: string | null;
}

export interface MyHrDashboard {
  profile: StaffHrProfile | null;
  role: string | null;
  period_start: string;
  period_end: string;
  base_for_period: number;
  services_count: number;
  sales_total: number;
  commission_total: number;
  service_fee_total: number;
  total_estimated: number;
  paid_in_period: number | null;
  paid_at: string | null;
  payments: StaffPayment[];
  lifetime_services: number;
}

export interface PetRecord {
  id: string;
  owner_id: string;
  name: string;
  species: string;
  breed: string | null;
  birth_date: string | null;
  age: number | null;
  weight: number | null;
  height_cm: number | null;
  photo_url: string | null;
  allergies: string[] | null;
  medical_notes: string | null;
  share_token?: string | null;
  created_at: string;
}

export interface ProductRecord {
  id: string;
  branch_id: string;
  name: string;
  description: string | null;
  category: string;
  price: number;
  cost_price: number | null;
  has_tax: boolean;
  tax_rate: number;
  stock: number;
  image_url: string | null;
  is_active: boolean;
}

export interface PromotionRecord {
  id: string;
  branch_id: string | null;
  title: string;
  description: string | null;
  image_url: string | null;
  target_service_category: string | null;
  discount_percentage: number | null;
  is_active: boolean;
  created_at?: string;
}

export interface ConsultationRecord {
  id: string;
  pet_id: string;
  vet_id: string | null;
  branch_id: string | null;
  date: string;
  reason: string;
  diagnosis: string;
  temperature: number | null;
  weight: number | null;
  notes: string | null;
  cost: number;
  vet_name?: string | null;
  vet_photo?: string | null;
}

export interface PrescriptionRecord {
  id: string;
  consultation_id: string | null;
  pet_id: string;
  medication_name: string;
  dosage: string;
  duration: string;
  applied_in_clinic: boolean;
  start_date: string;
  end_date: string | null;
  instructions: string | null;
  created_at: string;
}

export interface VaccineRecord {
  id: string;
  pet_id: string;
  name: string;
  applied_at: string;
  next_due_date: string | null;
  notes: string | null;
  vet_id: string | null;
  vet_name: string | null;
  created_at: string;
}

export interface DewormingRecord {
  id: string;
  pet_id: string;
  product_name: string;
  applied_at: string;
  next_due_date: string | null;
  weight_kg: number | null;
  notes: string | null;
  vet_id: string | null;
  vet_name: string | null;
  created_at: string;
}

export interface PetCarnet {
  vaccines: VaccineRecord[];
  dewormings: DewormingRecord[];
}

export interface NotificationItem {
  id: string;
  source: 'notification' | 'reminder' | string;
  title: string;
  body: string | null;
  kind: string;
  link: string | null;
  due_at: string | null;
  read_at: string | null;
  created_at: string;
  appointment_id: string | null;
  pet_id: string | null;
}

export interface NotificationsCenter {
  notifications: NotificationItem[];
  reminders: NotificationItem[];
}

export interface ProfileLite {
  id: string;
  role: string;
  full_name: string;
  email: string;
  phone: string | null;
  address: string | null;
  avatar_url: string | null;
  onboarding_completed: boolean;
  vehicle_model: string | null;
  license_plate: string | null;
  branch_id: string | null;
  lat?: number | null;
  lng?: number | null;
}

export interface CreateAppointmentInput {
  petId: string;
  branchId: string;
  serviceIds: string[];
  locationType: AppointmentLocationType;
  address: string | null;
  lat: number | null;
  lng: number | null;
  /** Distancia de manejo (km) calculada con OSRM o estimada; el servidor calcula el cargo. */
  distanceKm?: number | null;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  notes?: string | null;
  paymentMethod?: string;
  assignedStaffId?: string | null;
}


// ---------- Experiencia completa del cliente ----------
export type PaymentStatus = 'pending' | 'paid' | 'refunded';

export interface SavedAddress {
  id: string;
  user_id: string;
  label: string;
  icon: string;
  address: string;
  lat: number | null;
  lng: number | null;
  notes: string | null;
  is_default: boolean;
  created_at: string;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Recibido',
  confirmed: 'Confirmado',
  preparing: 'En preparación',
  ready: 'Listo para recoger',
  out_for_delivery: 'En camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  confirmed: 'bg-blue-50 text-blue-800 border-blue-200',
  preparing: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  ready: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  out_for_delivery: 'bg-violet-50 text-violet-800 border-violet-200',
  delivered: 'bg-mint-50 text-mint-800 border-mint-200',
  cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
};

export interface CustomerOrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  name: string;
  unit_price: number;
  quantity: number;
  has_tax: boolean;
  tax_rate: number;
  line_subtotal: number;
  line_tax: number;
  created_at: string;
}

export interface CustomerOrder {
  id: string;
  client_id: string;
  branch_id: string;
  branch_name?: string | null;
  branch_address?: string | null;
  status: OrderStatus;
  fulfillment: 'pickup' | 'delivery';
  payment_method: string;
  payment_status: PaymentStatus;
  subtotal: number;
  tax_amount: number;
  delivery_fee: number;
  total: number;
  address: string | null;
  lat: number | null;
  lng: number | null;
  notes: string | null;
  share_token?: string | null;
  created_at: string;
  updated_at: string;
  items?: CustomerOrderItem[];
  client_name?: string | null;
}

export interface PaymentReceipt {
  id: string;
  user_id: string;
  appointment_id: string | null;
  order_id: string | null;
  concept: string;
  amount: number;
  method: string;
  status: PaymentStatus;
  reference: string;
  details: Record<string, unknown> | null;
  paid_at: string;
  created_at: string;
  client_name?: string | null;
}

export interface AppointmentReview {
  id: string;
  appointment_id: string;
  client_id: string;
  driver_id: string | null;
  staff_id: string | null;
  driver_rating: number | null;
  service_rating: number | null;
  comment: string | null;
  created_at: string;
}

export interface AppointmentIncident {
  id: string;
  appointment_id: string;
  client_id: string;
  category: string;
  description: string;
  status: 'open' | 'in_review' | 'resolved';
  created_at: string;
  updated_at: string;
}

export const INCIDENT_STATUS_LABELS: Record<AppointmentIncident['status'], string> = {
  open: 'Recibida',
  in_review: 'En revisión',
  resolved: 'Resuelta',
};

export interface LoyaltySummary {
  points: number;
  tier: 'estandar' | 'plata' | 'oro' | 'platino' | string;
  is_prime: boolean;
  membership_plan: string | null;
  membership_active_until: string | null;
  ledger: { id: string; points: number; reason: string; created_at: string }[];
}

export interface FamilyMember {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  phone: string | null;
}

export interface MedicationReminder {
  id: string;
  user_id: string;
  pet_id: string | null;
  prescription_id: string | null;
  medication_name: string;
  dosage: string | null;
  reminder_time: string;
  start_date: string;
  end_date: string | null;
  active: boolean;
  created_at: string;
}

export type RecurringFrequency = 'weekly' | 'biweekly' | 'monthly';

export const RECURRING_FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
  weekly: 'Cada semana',
  biweekly: 'Cada 2 semanas',
  monthly: 'Cada mes',
};

export interface RecurringRule {
  id: string;
  client_id: string;
  pet_id: string;
  branch_id: string;
  source_appointment_id: string | null;
  service_ids: string[];
  duration_minutes: number;
  location_type: AppointmentLocationType;
  address: string | null;
  lat: number | null;
  lng: number | null;
  frequency: RecurringFrequency;
  weekday: number;
  start_time: string;
  next_run_date: string;
  payment_method: string;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type UrgentStatus = 'open' | 'contacted' | 'resolved' | 'cancelled';

export const URGENT_STATUS_LABELS: Record<UrgentStatus, string> = {
  open: 'Recibida · esperando contacto',
  contacted: 'En contacto',
  resolved: 'Atendida',
  cancelled: 'Cancelada',
};

export interface UrgentRequest {
  id: string;
  client_id: string;
  pet_id: string | null;
  branch_id: string | null;
  symptoms: string;
  phone: string | null;
  status: UrgentStatus;
  created_at: string;
  updated_at: string;
}

export const WAITLIST_STATUS_LABELS: Record<WaitlistEntry['status'], string> = {
  waiting: 'En espera',
  notified: 'Notificado',
  booked: 'Agendado',
  cancelled: 'Cancelado',
};

export interface WaitlistEntry {
  id: string;
  client_id: string;
  pet_id: string | null;
  branch_id: string;
  service_id: string | null;
  preferred_date: string | null;
  preferred_time_start: string | null;
  preferred_time_end: string | null;
  notes: string | null;
  status: 'waiting' | 'notified' | 'booked' | 'cancelled';
  created_at: string;
}

export interface NotificationPreferences {
  user_id: string;
  push_enabled: boolean;
  reminders_enabled: boolean;
  orders_enabled: boolean;
  promotions_enabled: boolean;
}

export interface SharedTracking {
  id: string;
  status: AppointmentStatus;
  location_type: AppointmentLocationType;
  scheduled_date: string;
  scheduled_start_time: string;
  scheduled_end_time: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  pet_name: string | null;
  pet_photo: string | null;
  species: string | null;
  service_summary: string;
  branch_name: string | null;
  branch_address: string | null;
  branch_phone: string | null;
  branch_lat: number | null;
  branch_lng: number | null;
  driver_name: string | null;
  driver_photo: string | null;
  driver_vehicle: string | null;
  driver_plate: string | null;
  driver_lat: number | null;
  driver_lng: number | null;
  driver_heading: number | null;
  tracking_updated_at: string | null;
  assigned_driver_id: string | null;
}

export interface SharedPetCarnet {
  pet: {
    id: string;
    name: string;
    species: string;
    breed: string | null;
    birth_date: string | null;
    age: number | null;
    weight: number | null;
    photo_url: string | null;
    allergies: string[] | null;
    medical_notes: string | null;
    owner_first_name: string | null;
    share_token: string;
  };
  vaccines: { id: string; name: string; applied_at: string; next_due_date: string | null; notes: string | null; vet_name?: string | null }[];
  dewormings: { id: string; product_name: string; applied_at: string; next_due_date: string | null; weight_kg: number | null; notes: string | null; vet_name?: string | null }[];
}
