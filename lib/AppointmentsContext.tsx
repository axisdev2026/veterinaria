'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export type AppointmentStatus =
  | 'pending_assignment'
  | 'driver_assigned'
  | 'in_transit'
  | 'arrived_at_home'
  | 'picked_up'
  | 'arrived_at_clinic'
  | 'in_consultation'
  | 'completed';

export interface Appointment {
  id: string;
  petId: string;
  petName: string;
  petPhoto: string;
  species: string;
  breed: string;
  ownerName: string;
  ownerPhone: string;
  ownerPhoto: string;
  ownerAddress: string;
  service: string;
  type: 'home_visit' | 'clinic';
  scheduledDate: string;
  scheduledTime: string;
  assignedVet: string;
  assignedVetPhoto: string;
  assignedDriverId?: string;
  assignedDriverName?: string;
  assignedDriverUnit?: string;
  assignedDriverPlates?: string;
  assignedDriverPhoto?: string;
  assignedDriverPhone?: string;
  driverLat?: number;
  driverLng?: number;
  status: AppointmentStatus;
  cost: string;
  createdAt: string;
  diagnosis?: string;
  prescription?: string;
}

interface AppointmentsContextValue {
  appointments: Appointment[];
  assignDriver: (
    appointmentId: string,
    driver: {
      id: string;
      name: string;
      unit: string;
      plates: string;
      photoUrl: string;
      phone: string;
      lat: number;
      lng: number;
    }
  ) => void;
  updateStatus: (appointmentId: string, status: AppointmentStatus) => void;
  updateDriverLocation: (appointmentId: string, lat: number, lng: number) => void;
  completeConsultation: (appointmentId: string, diagnosis: string, prescription: string) => void;
  switchAppointmentModality: (appointmentId: string, targetType: 'home_visit' | 'clinic') => void;
  getAppointmentById: (id: string) => Appointment | undefined;
}

const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: '1',
    petId: '1',
    petName: 'Max',
    petPhoto: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=400',
    species: 'Perro',
    breed: 'Golden Retriever',
    ownerName: 'Carlos Mendoza',
    ownerPhone: '+52 55 1234 5678',
    ownerPhoto: 'https://randomuser.me/api/portraits/men/32.jpg',
    ownerAddress: 'Av. Insurgentes Sur #1204, Del Valle, CDMX',
    service: 'Baño de Estética + Vacuna Quíntuple',
    type: 'home_visit',
    scheduledDate: 'Hoy (Ahora)',
    scheduledTime: '16:30 - 17:30',
    assignedVet: 'Dr. Roberto Silva',
    assignedVetPhoto: 'https://randomuser.me/api/portraits/men/32.jpg',
    status: 'pending_assignment',
    cost: '$650.00',
    createdAt: 'Hace 10 min'
  },
  {
    id: '2',
    petId: '2',
    petName: 'Michi',
    petPhoto: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=400',
    species: 'Gato',
    breed: 'Persa Blanco',
    ownerName: 'Laura Gómez',
    ownerPhone: '+52 55 9876 5432',
    ownerPhoto: 'https://randomuser.me/api/portraits/women/44.jpg',
    ownerAddress: 'Sucursal Centro (Recepción)',
    service: 'Consulta de Especialidad en Clínica',
    type: 'clinic',
    scheduledDate: 'Hoy (Ahora)',
    scheduledTime: '17:00 - 18:00',
    assignedVet: 'Dra. Elena Ramos',
    assignedVetPhoto: 'https://randomuser.me/api/portraits/women/33.jpg',
    status: 'arrived_at_clinic',
    cost: '$500.00',
    createdAt: 'Hace 2 min'
  }
];

const LOCAL_STORAGE_KEY = 'vetcare_appointments_data_v1';

const AppointmentsContext = createContext<AppointmentsContextValue | undefined>(undefined);

export function AppointmentsProvider({ children }: { children: React.ReactNode }) {
  const [appointments, setAppointments] = useState<Appointment[]>(INITIAL_APPOINTMENTS);

  // Load from localStorage on mount safely
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setAppointments(parsed);
          }
        }
      }
    } catch (e) {
      console.warn('Error al cargar citas de localStorage:', e);
    }
  }, []);

  const saveAppointments = (newApps: Appointment[]) => {
    setAppointments(newApps);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newApps));
      }
    } catch (e) {
      console.warn('Error al guardar citas en localStorage:', e);
    }
  };

  const assignDriver = (
    appointmentId: string,
    driver: {
      id: string;
      name: string;
      unit: string;
      plates: string;
      photoUrl: string;
      phone: string;
      lat: number;
      lng: number;
    }
  ) => {
    const updated = appointments.map(app =>
      app.id === appointmentId
        ? {
            ...app,
            assignedDriverId: driver.id,
            assignedDriverName: driver.name,
            assignedDriverUnit: driver.unit,
            assignedDriverPlates: driver.plates,
            assignedDriverPhoto: driver.photoUrl,
            assignedDriverPhone: driver.phone,
            driverLat: driver.lat,
            driverLng: driver.lng,
            status: 'driver_assigned' as AppointmentStatus
          }
        : app
    );
    saveAppointments(updated);
  };

  const updateStatus = (appointmentId: string, status: AppointmentStatus) => {
    const updated = appointments.map(app =>
      app.id === appointmentId ? { ...app, status } : app
    );
    saveAppointments(updated);
  };

  const updateDriverLocation = (appointmentId: string, lat: number, lng: number) => {
    const updated = appointments.map(app =>
      app.id === appointmentId ? { ...app, driverLat: lat, driverLng: lng } : app
    );
    saveAppointments(updated);
  };

  const completeConsultation = (appointmentId: string, diagnosis: string, prescription: string) => {
    const updated = appointments.map(app =>
      app.id === appointmentId
        ? { ...app, diagnosis, prescription, status: 'completed' as AppointmentStatus }
        : app
    );
    saveAppointments(updated);
  };

  const switchAppointmentModality = (appointmentId: string, targetType: 'home_visit' | 'clinic') => {
    const updated = appointments.map(app => {
      if (app.id !== appointmentId) return app;

      const rawNumericCost = parseFloat(app.cost.replace(/[^0-9.]/g, '')) || 500;

      if (targetType === 'home_visit' && app.type !== 'home_visit') {
        const newCostNum = rawNumericCost + 174.0;
        return {
          ...app,
          type: 'home_visit' as const,
          cost: `$${newCostNum.toFixed(2)}`,
          status: 'pending_assignment' as AppointmentStatus
        };
      } else if (targetType === 'clinic' && app.type !== 'clinic') {
        const newCostNum = Math.max(300, rawNumericCost - 174.0);
        return {
          ...app,
          type: 'clinic' as const,
          cost: `$${newCostNum.toFixed(2)}`,
          assignedDriverId: undefined,
          assignedDriverName: undefined,
          assignedDriverUnit: undefined,
          assignedDriverPlates: undefined,
          assignedDriverPhoto: undefined,
          assignedDriverPhone: undefined,
          driverLat: undefined,
          driverLng: undefined,
          status: 'arrived_at_clinic' as AppointmentStatus
        };
      }
      return app;
    });
    saveAppointments(updated);
  };

  const getAppointmentById = (id: string) => {
    return appointments.find(a => a.id === id) || appointments[0];
  };

  return (
    <AppointmentsContext.Provider
      value={{
        appointments,
        assignDriver,
        updateStatus,
        updateDriverLocation,
        completeConsultation,
        switchAppointmentModality,
        getAppointmentById
      }}
    >
      {children}
    </AppointmentsContext.Provider>
  );
}

export function useAppointments() {
  const context = useContext(AppointmentsContext);
  if (!context) {
    return {
      appointments: INITIAL_APPOINTMENTS,
      assignDriver: () => {},
      updateStatus: () => {},
      updateDriverLocation: () => {},
      completeConsultation: () => {},
      switchAppointmentModality: () => {},
      getAppointmentById: (id: string) => INITIAL_APPOINTMENTS.find(a => a.id === id) || INITIAL_APPOINTMENTS[0]
    };
  }
  return context;
}
