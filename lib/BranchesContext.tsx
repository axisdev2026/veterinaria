'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export interface Branch {
  id: string;
  name: string;
  address: string;
  phone: string;
  manager: string;
  status: string;
  lat: number;
  lng: number;
}

interface BranchesContextValue {
  branches: Branch[];
  activeBranchId: string;
  activeBranch: Branch;
  setActiveBranchId: (id: string) => void;
  addBranch: (newBranchData: Omit<Branch, 'id'>) => Branch;
  updateBranch: (id: string, updatedBranch: Partial<Branch>) => void;
  deleteBranch: (id: string) => void;
}

const INITIAL_BRANCHES: Branch[] = [
  {
    id: '1',
    name: 'Sucursal Centro',
    address: 'Av. Insurgentes Sur #1204, Del Valle, CDMX',
    phone: '+52 55 1234 5678',
    manager: 'Dr. Roberto Silva',
    status: 'Operativa',
    lat: 19.3824,
    lng: -99.1762
  },
  {
    id: '2',
    name: 'Sucursal Norte',
    address: 'Plaza Satélite, Local 45, Naucalpan',
    phone: '+52 55 9876 5432',
    manager: 'Dra. Elena Ramos',
    status: 'Operativa',
    lat: 19.5101,
    lng: -99.2341
  }
];

const LOCAL_STORAGE_KEY = 'vetcare_branches_data_v1';

const BranchesContext = createContext<BranchesContextValue | undefined>(undefined);

export function BranchesProvider({ children }: { children: React.ReactNode }) {
  const [branches, setBranches] = useState<Branch[]>(INITIAL_BRANCHES);
  const [activeBranchId, setActiveBranchId] = useState<string>('1');

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setBranches(parsed);
          setActiveBranchId(parsed[0].id);
        }
      }
    } catch (e) {
      console.warn('Error al cargar sucursales de localStorage:', e);
    }
  }, []);

  // Save to localStorage when branches state changes
  const saveBranches = (newBranches: Branch[]) => {
    setBranches(newBranches);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newBranches));
    } catch (e) {
      console.warn('Error al guardar sucursales en localStorage:', e);
    }
  };

  const addBranch = (data: Omit<Branch, 'id'>): Branch => {
    const newBranch: Branch = {
      ...data,
      id: `${Date.now()}`
    };
    const updated = [...branches, newBranch];
    saveBranches(updated);
    setActiveBranchId(newBranch.id);
    return newBranch;
  };

  const updateBranch = (id: string, updatedFields: Partial<Branch>) => {
    const updated = branches.map(b => b.id === id ? { ...b, ...updatedFields } : b);
    saveBranches(updated);
  };

  const deleteBranch = (id: string) => {
    const remaining = branches.filter(b => b.id !== id);
    if (remaining.length > 0) {
      saveBranches(remaining);
      if (activeBranchId === id) {
        setActiveBranchId(remaining[0].id);
      }
    }
  };

  const activeBranch = branches.find(b => b.id === activeBranchId) || branches[0] || INITIAL_BRANCHES[0];

  return (
    <BranchesContext.Provider
      value={{
        branches,
        activeBranchId,
        activeBranch,
        setActiveBranchId,
        addBranch,
        updateBranch,
        deleteBranch
      }}
    >
      {children}
    </BranchesContext.Provider>
  );
}

export function useBranches() {
  const context = useContext(BranchesContext);
  if (!context) {
    // Fallback if rendered outside provider
    return {
      branches: INITIAL_BRANCHES,
      activeBranchId: '1',
      activeBranch: INITIAL_BRANCHES[0],
      setActiveBranchId: () => {},
      addBranch: (data: Omit<Branch, 'id'>) => ({ ...data, id: '1' }),
      updateBranch: () => {},
      deleteBranch: () => {},
    };
  }
  return context;
}
