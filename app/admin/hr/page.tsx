'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import type { CreateStaffAccountResult, ProfileDirectoryItem } from '@/lib/operations/api';
import type { StaffHrProfile } from '@/lib/operations/types';
import { Button3D } from '@/components/ui/Button3D';
import { Card3D } from '@/components/ui/Card3D';
import StaffCompensationPanel from '@/components/hr/StaffCompensationPanel';
import PayrollPanel from '@/components/hr/PayrollPanel';
import AddStaffModal from '@/components/hr/AddStaffModal';
import {
  Users,
  UserPlus,
  Wallet,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Copy,
  X,
} from 'lucide-react';

type TabKey = 'team' | 'payroll';

export default function AdminHrPage() {
  const { profile, branches } = useOperations();
  const isAdmin = profile?.role === 'admin';

  const [users, setUsers] = useState<ProfileDirectoryItem[]>([]);
  const [hrProfiles, setHrProfiles] = useState<StaffHrProfile[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>('team');
  const [showAdd, setShowAdd] = useState(false);
  const [lastResult, setLastResult] = useState<CreateStaffAccountResult | null>(null);
  const [copied, setCopied] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [u, hr] = await Promise.all([api.fetchProfilesDirectory(), api.fetchStaffHrProfiles()]);
      setUsers(u);
      setHrProfiles(hr);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la información de RH.');
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreated = (result: CreateStaffAccountResult) => {
    setLastResult(result);
    setCopied(false);
    void loadAll();
  };

  const copyLastCredentials = async () => {
    if (!lastResult) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const text = lastResult.password
      ? `Acceso VetCare\nCorreo: ${lastResult.email}\nContraseña temporal: ${lastResult.password}\nEntra en: ${origin}/auth`
      : `Acceso VetCare\nCorreo: ${lastResult.email}\nLa persona ya tenía cuenta; usa su acceso actual.\nEntra en: ${origin}/auth`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">
            Personas, accesos y compensación
          </p>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">Recursos Humanos</h1>
          <p className="text-slate-500 text-xs md:text-sm font-semibold mt-1">
            Da de alta veterinarios, estilistas, choferes y gerentes; cada uno entra directo a su panel. Configura
            sueldo fijo, honorarios o mixto y registra pagos con base en servicios reales.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button3D
            variant="outline"
            size="sm"
            onClick={() => {
              setRefreshing(true);
              void loadAll();
            }}
            disabled={refreshing}
            icon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
          >
            Actualizar
          </Button3D>
          {isAdmin && (
            <Button3D
              variant="blue"
              size="sm"
              onClick={() => setShowAdd(true)}
              icon={<UserPlus className="w-4 h-4" />}
            >
              Agregar persona
            </Button3D>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}

      {lastResult && (
        <div className="bg-emerald-50 border-2 border-emerald-200 text-emerald-800 rounded-3xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-2 min-w-0">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-black">{lastResult.message}</p>
              <p className="text-[11px] font-bold mt-0.5 break-all">
                {lastResult.email}
                {lastResult.password ? ` · Contraseña temporal: ${lastResult.password}` : ' · Usa su acceso actual'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button3D
              variant="outline"
              size="sm"
              onClick={() => void copyLastCredentials()}
              icon={<Copy className="w-3.5 h-3.5" />}
            >
              {copied ? 'Copiado' : 'Copiar'}
            </Button3D>
            <button
              type="button"
              onClick={() => setLastResult(null)}
              className="w-8 h-8 rounded-xl bg-white border border-emerald-200 text-emerald-700 flex items-center justify-center"
              title="Cerrar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="inline-flex bg-white border-2 border-slate-100 rounded-2xl p-1 gap-1 w-full sm:w-auto self-start">
        <button
          type="button"
          onClick={() => setTab('team')}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition ${
            tab === 'team' ? 'bg-pawsBlue-500 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Users className="w-4 h-4" /> Equipo y compensación
        </button>
        <button
          type="button"
          onClick={() => setTab('payroll')}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition ${
            tab === 'payroll' ? 'bg-pawsBlue-500 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Wallet className="w-4 h-4" /> Nómina y pagos
        </button>
      </div>

      {initialLoading ? (
        <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-10">
          <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-pawsBlue-500" />
            <span className="text-[10px] font-black uppercase">Cargando equipo y RH...</span>
          </div>
        </Card3D>
      ) : tab === 'team' ? (
        <StaffCompensationPanel
          users={users}
          branches={branches}
          hrProfiles={hrProfiles}
          onReload={loadAll}
          onAddStaff={() => setShowAdd(true)}
          isAdmin={isAdmin}
        />
      ) : (
        <PayrollPanel users={users} branches={branches} hrProfiles={hrProfiles} />
      )}

      <AddStaffModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        branches={branches}
        onCreated={handleCreated}
      />
    </div>
  );
}
