import { NextResponse } from 'next/server';
import crypto from 'crypto';
import WebSocket from 'ws';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';

const STAFF_ROLES = ['admin', 'manager', 'vet', 'groomer', 'driver'];
const EMPLOYMENT_TYPES = ['salary', 'honorarios', 'mixed'];
const PAY_FREQUENCIES = ['weekly', 'biweekly', 'monthly'];
const HR_STATUSES = ['active', 'inactive'];

interface StaffRequestBody {
  fullName?: string;
  email?: string;
  password?: string;
  role?: string;
  branchId?: string | null;
  phone?: string | null;
  hr?: {
    positionTitle?: string | null;
    employmentType?: string;
    baseAmount?: number;
    payFrequency?: string;
    commissionRate?: number;
    perServiceFee?: number;
    hireDate?: string;
    paymentMethod?: string | null;
    paymentDetails?: string | null;
    status?: string;
    notes?: string | null;
  };
}

function generatePassword(): string {
  const part = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `Vet${part}${Math.floor(10 + Math.random() * 89)}`;
}

function normalizeNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export async function POST(request: Request) {
  try {
    // 1. Verificar sesión y rol del solicitante (solo admin)
    const supabase = createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Debes iniciar sesión.' }, { status: 401 });
    }
    const { data: requester } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();
    if (requester?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Solo un administrador puede crear cuentas de personal.' },
        { status: 403 }
      );
    }

    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!serviceKey || !supabaseUrl) {
      return NextResponse.json(
        {
          error:
            'Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor (Vercel/.env.local) para crear cuentas.',
        },
        { status: 500 }
      );
    }

    const body = (await request.json()) as StaffRequestBody;
    const fullName = (body.fullName ?? '').trim();
    const email = (body.email ?? '').trim().toLowerCase();
    const role = (body.role ?? '').trim();
    const branchId = body.branchId || null;
    const phone = (body.phone ?? '').trim() || null;

    if (!fullName) {
      return NextResponse.json({ error: 'Escribe el nombre completo de la persona.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Escribe un correo electrónico válido.' }, { status: 400 });
    }
    if (!STAFF_ROLES.includes(role)) {
      return NextResponse.json(
        { error: 'Selecciona un rol válido (veterinario, estilista, chofer, gerente o admin).' },
        { status: 400 }
      );
    }
    const requestedPassword = (body.password ?? '').trim();
    if (requestedPassword && requestedPassword.length < 6) {
      return NextResponse.json(
        { error: 'La contraseña debe tener al menos 6 caracteres.' },
        { status: 400 }
      );
    }

    const hr = body.hr ?? {};
    const employmentType = EMPLOYMENT_TYPES.includes(hr.employmentType ?? '')
      ? (hr.employmentType as string)
      : 'salary';
    const payFrequency = PAY_FREQUENCIES.includes(hr.payFrequency ?? '')
      ? (hr.payFrequency as string)
      : 'biweekly';
    const hrStatus = HR_STATUSES.includes(hr.status ?? '') ? (hr.status as string) : 'active';
    const commissionRate = Math.min(100, normalizeNumber(hr.commissionRate, 0));
    const baseAmount = normalizeNumber(hr.baseAmount, 0);
    const perServiceFee = normalizeNumber(hr.perServiceFee, 0);
    const hireDate = /^\d{4}-\d{2}-\d{2}$/.test(hr.hireDate ?? '')
      ? (hr.hireDate as string)
      : new Date().toISOString().slice(0, 10);

    const admin = createAdminClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      realtime: { transport: WebSocket as never },
    });

    if (branchId) {
      const { data: branch } = await admin
        .from('branches')
        .select('id')
        .eq('id', branchId)
        .maybeSingle();
      if (!branch) {
        return NextResponse.json({ error: 'La sucursal seleccionada no existe.' }, { status: 400 });
      }
    }

    const hrPayload = {
      position_title: (hr.positionTitle ?? '').trim() || null,
      employment_type: employmentType,
      base_amount: baseAmount,
      pay_frequency: payFrequency,
      commission_rate: commissionRate,
      per_service_fee: perServiceFee,
      hire_date: hireDate,
      payment_method: (hr.paymentMethod ?? '').trim() || null,
      payment_details: (hr.paymentDetails ?? '').trim() || null,
      status: hrStatus,
      notes: (hr.notes ?? '').trim() || null,
    };

    // 2. ¿Ya existe un perfil con ese correo? Se promueve/actualiza en lugar de duplicar.
    const { data: existingProfile } = await admin
      .from('profiles')
      .select('id, email, role')
      .ilike('email', email)
      .maybeSingle();

    let userId: string | null = existingProfile?.id ?? null;
    let mode: 'created' | 'existing' = 'existing';
    let password: string | undefined;

    if (existingProfile) {
      const { error: updateError } = await admin
        .from('profiles')
        .update({
          full_name: fullName,
          role,
          branch_id: branchId,
          phone,
        })
        .eq('id', existingProfile.id);
      if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 400 });
      }
    } else {
      const newPassword = requestedPassword || generatePassword();
      let createdId: string | null = null;
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password: newPassword,
        email_confirm: true,
        user_metadata: { full_name: fullName, phone },
      });

      if (createError) {
        // Puede existir en Auth sin perfil (registro incompleto). Lo buscamos y reutilizamos.
        const alreadyExists = /already|registered|exists/i.test(createError.message);
        if (alreadyExists) {
          let foundId: string | null = null;
          for (let page = 1; page <= 10 && !foundId; page++) {
            const { data: list } = await admin.auth.admin.listUsers({ page, perPage: 200 });
            const match = list?.users?.find((u) => (u.email ?? '').toLowerCase() === email);
            if (match) foundId = match.id;
            if (!list?.users || list.users.length < 200) break;
          }
          if (foundId) {
            createdId = foundId;
            mode = 'existing';
          } else {
            return NextResponse.json(
              { error: 'Ese correo ya existe en Supabase Auth pero no se encontró su usuario.' },
              { status: 400 }
            );
          }
        } else {
          return NextResponse.json(
            { error: `No se pudo crear la cuenta: ${createError.message}` },
            { status: 400 }
          );
        }
      } else {
        createdId = created.user?.id ?? null;
        mode = 'created';
        password = newPassword;
      }

      if (!createdId) {
        return NextResponse.json({ error: 'No se obtuvo el identificador del usuario creado.' }, { status: 500 });
      }
      userId = createdId;

      const { error: profileError } = await admin.from('profiles').upsert(
        {
          id: userId,
          email,
          full_name: fullName,
          role,
          branch_id: branchId,
          phone,
        },
        { onConflict: 'id' }
      );
      if (profileError) {
        return NextResponse.json(
          { error: `La cuenta se creó pero falló el perfil: ${profileError.message}` },
          { status: 500 }
        );
      }
    }

    if (!userId) {
      return NextResponse.json({ error: 'No se pudo determinar el usuario.' }, { status: 500 });
    }

    const { error: hrError } = await admin.from('staff_hr_profiles').upsert(
      {
        staff_id: userId,
        ...hrPayload,
      },
      { onConflict: 'staff_id' }
    );
    if (hrError) {
      return NextResponse.json(
        {
          error: `El acceso se configuró, pero falló el expediente de RH: ${hrError.message}`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      mode,
      id: userId,
      email,
      password: mode === 'created' ? password : undefined,
      role,
      message:
        mode === 'created'
          ? 'Cuenta creada. Comparte el correo y la contraseña temporal; la persona verá su panel al iniciar sesión.'
          : 'La persona ya tenía cuenta; se actualizó su rol, sucursal y esquema de RH. Usará su contraseña o acceso con Google actual.',
    });
  } catch (err) {
    console.error('[api/admin/staff] error', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error inesperado al crear la cuenta.' },
      { status: 500 }
    );
  }
}
