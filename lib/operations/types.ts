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
  payment_method: string;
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
  driver_lat: number | null;
  driver_lng: number | null;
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
}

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
  photo_url: string | null;
  allergies: string[] | null;
  medical_notes: string | null;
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
  scheduledDate: string;
  startTime: string;
  endTime: string;
  notes?: string | null;
  paymentMethod?: string;
  assignedStaffId?: string | null;
}
