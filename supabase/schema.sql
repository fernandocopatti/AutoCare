-- Execute no SQL Editor do projeto Supabase. Requer revisão antes de produção.
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '',
 created_at timestamptz not null default now()
);
create table if not exists public.app_admins (
 user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.establishments (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 kind text not null check (kind in ('mecanica','lavagem')),
 status text not null default 'pendente' check (status in ('pendente','aprovada','rejeitada')),
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
create table if not exists public.establishment_members (
 establishment_id uuid not null references public.establishments(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 primary key(establishment_id,user_id)
);
create table if not exists public.vehicles (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 brand text not null, model text not null, year int,
 plate text, odometer_km numeric not null default 0 check (odometer_km >= 0),
 updated_at timestamptz not null default now()
);
create table if not exists public.maintenance (
 id uuid primary key default gen_random_uuid(),
 vehicle_id uuid not null references public.vehicles(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 description text not null, performed_on date, odometer_km numeric check (odometer_km >= 0),
 cost numeric check (cost >= 0), updated_at timestamptz not null default now()
);
create table if not exists public.fuel_entries (
 id uuid primary key default gen_random_uuid(),
 vehicle_id uuid not null references public.vehicles(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 filled_on date not null, odometer_km numeric check (odometer_km >= 0),
 liters numeric check (liters > 0), total numeric check (total >= 0),
 updated_at timestamptz not null default now()
);
create or replace function public.is_app_admin() returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.app_admins where user_id = (select auth.uid()));
$$;
revoke all on function public.is_app_admin() from public;
grant execute on function public.is_app_admin() to authenticated;
create or replace function public.owns_vehicle(vid uuid) returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.vehicles where id = vid and owner_id = (select auth.uid()));
$$;
revoke all on function public.owns_vehicle(uuid) from public;
grant execute on function public.owns_vehicle(uuid) to authenticated;
alter table public.profiles enable row level security;
alter table public.app_admins enable row level security;
alter table public.establishments enable row level security;
alter table public.establishment_members enable row level security;
alter table public.vehicles enable row level security;
alter table public.maintenance enable row level security;
alter table public.fuel_entries enable row level security;
create policy "profile self read" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profile self insert" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "profile self update" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "admin read self" on public.app_admins for select to authenticated using (user_id = (select auth.uid()));
-- Nenhuma policy INSERT/UPDATE/DELETE para app_admins. Provisionamento apenas via painel seguro/service_role.
create policy "establishment read" on public.establishments for select to authenticated using (status = 'aprovada' or created_by = (select auth.uid()) or public.is_app_admin());
create policy "establishment request" on public.establishments for insert to authenticated with check (created_by = (select auth.uid()) and status = 'pendente');
-- Aprovação e alterações em estabelecimentos devem ocorrer por backend administrativo.
create policy "member read own" on public.establishment_members for select to authenticated using (user_id = (select auth.uid()) or public.is_app_admin());
-- Associação de membros somente via backend autorizado.
create policy "vehicle read" on public.vehicles for select to authenticated using (owner_id = (select auth.uid()));
create policy "vehicle insert" on public.vehicles for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "vehicle update" on public.vehicles for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "vehicle delete" on public.vehicles for delete to authenticated using (owner_id = (select auth.uid()));
create policy "maintenance read" on public.maintenance for select to authenticated using (owner_id = (select auth.uid()) and public.owns_vehicle(vehicle_id));
create policy "maintenance insert" on public.maintenance for insert to authenticated with check (owner_id = (select auth.uid()) and public.owns_vehicle(vehicle_id));
create policy "maintenance update" on public.maintenance for update to authenticated using (owner_id = (select auth.uid()) and public.owns_vehicle(vehicle_id)) with check (owner_id = (select auth.uid()) and public.owns_vehicle(vehicle_id));
create policy "maintenance delete" on public.maintenance for delete to authenticated using (owner_id = (select auth.uid()) and public.owns_vehicle(vehicle_id));
create policy "fuel read" on public.fuel_entries for select to authenticated using (owner_id = (select auth.uid()) and public.owns_vehicle(vehicle_id));
create policy "fuel insert" on public.fuel_entries for insert to authenticated with check (owner_id = (select auth.uid()) and public.owns_vehicle(vehicle_id));
create policy "fuel update" on public.fuel_entries for update to authenticated using (owner_id = (select auth.uid()) and public.owns_vehicle(vehicle_id)) with check (owner_id = (select auth.uid()) and public.owns_vehicle(vehicle_id));
create policy "fuel delete" on public.fuel_entries for delete to authenticated using (owner_id = (select auth.uid()) and public.owns_vehicle(vehicle_id));
