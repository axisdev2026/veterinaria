# Veterinaria App

Aplicación web/móvil para clínica veterinaria: portal de clientes, panel administrativo y app de conductores.

**Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, Supabase (Auth + Postgres), Google Maps.

## Requisitos

- Node.js 20+
- Un proyecto de Supabase

## Configuración

1. Instala dependencias:

   ```bash
   npm install
   ```

2. Copia `.env.example` a `.env.local` y llena tus credenciales:

   ```bash
   cp .env.example .env.local
   ```

3. Aplica el esquema y las políticas RLS en Supabase. En el **SQL Editor** del dashboard, ejecuta:

   - `supabase/schema.sql` (instalación nueva), **o**
   - `supabase/migrations/20261228000000_auth_profiles_rls.sql` (base ya existente).

   Esto crea el trigger que genera `profiles` al registrarse y las políticas RLS por rol.

4. En Supabase → **Authentication → URL Configuration**, agrega `<tu-dominio>/auth/callback` en *Redirect URLs* (para desarrollo: `http://localhost:3000/auth/callback`).

5. (Opcional) Para habilitar Google/Apple OAuth, activa los proveedores en Supabase → **Authentication → Providers** y configura sus credenciales.

6. Levanta el proyecto:

   ```bash
   npm run dev
   ```

## Roles y rutas

| Rol | Ruta inicial |
| --- | --- |
| `admin`, `manager`, `vet`, `groomer` | `/admin/dashboard` |
| `driver` | `/driver` |
| `client` | `/client/pets` |

Los usuarios nuevos se crean con rol `client`. Para asignar roles de personal, actualiza `profiles.role` desde el SQL Editor de Supabase o como `admin`.

Rutas protegidas por `middleware.ts` y por guards de servidor (`lib/auth/guards.ts`). RLS en Supabase es la fuente de verdad de permisos.

## Estructura

- `app/` — páginas y layouts (App Router)
- `components/` — UI y mapas
- `lib/` — contextos, auth (`lib/auth/`) y clientes Supabase (`lib/supabase/`)
- `supabase/` — esquema y migraciones SQL

## Estado actual

- **Auth y control de acceso:** funcional con Supabase (pendiente: aplicar la migración SQL).
- **Datos de negocio** (citas, sucursales, mascotas del panel, finanzas, WhatsApp): aún usan datos mock/`localStorage`; falta conectarlos a Supabase.
