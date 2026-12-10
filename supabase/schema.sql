-- ============================================================================
-- RecetaLink — Esquema opcional de Supabase con políticas RLS completas
-- ============================================================================
-- Nota: RecetaLink funciona 100% en local (localStorage + copias JSON) sin
-- necesidad de crear base de datos. Este esquema está preparado si en el futuro
-- quieres activar cuentas de usuario y sincronización en la nube con Supabase.

create extension if not exists pgcrypto;

-- 1. PERFILES DE USUARIO
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  avatar_url text,
  plan text not null default 'free' check (plan in ('free', 'premium')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. RECETAS IMPORTADAS O CREADAS
create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_platform text not null default 'other'
    check (source_platform in ('instagram', 'tiktok', 'facebook', 'x', 'youtube', 'pinterest', 'blog', 'manual', 'other')),
  source_url text,
  author_name text,
  title text not null,
  thumbnail_url text,
  description text,
  category text not null default 'Comidas',
  servings int not null default 2 check (servings > 0 and servings <= 100),
  prep_time_minutes int check (prep_time_minutes is null or prep_time_minutes >= 0),
  cook_time_minutes int check (cook_time_minutes is null or cook_time_minutes >= 0),
  is_favorite boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_recipes_user_id on public.recipes(user_id);
create index if not exists idx_recipes_platform on public.recipes(source_platform);
create index if not exists idx_recipes_favorite on public.recipes(user_id, is_favorite);

-- 3. PASOS DE RECETA (CON TEMPORIZADOR INTEGRADO)
create table if not exists public.recipe_steps (
  id bigserial primary key,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  step_number int not null check (step_number > 0),
  instruction text not null,
  timer_seconds int check (timer_seconds is null or timer_seconds > 0),
  unique (recipe_id, step_number)
);

create index if not exists idx_recipe_steps_recipe_id on public.recipe_steps(recipe_id);

-- 4. INGREDIENTES ESTRUCTURADOS
create table if not exists public.recipe_ingredients (
  id bigserial primary key,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  sort_order int not null default 0,
  amount numeric,
  amount_max numeric,
  unit text,
  ingredient text not null,
  notes text,
  aisle text not null default 'Otros',
  normalized_name text
);

create index if not exists idx_recipe_ingredients_recipe_id on public.recipe_ingredients(recipe_id);

-- 5. CATEGORÍAS COMPARTIDAS Y RELACIÓN N:M
create table if not exists public.categories (
  id bigserial primary key,
  name text not null unique
);

create table if not exists public.recipe_categories (
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  category_id bigint not null references public.categories(id) on delete cascade,
  primary key (recipe_id, category_id)
);

-- 6. PLANIFICADOR SEMANAL
create table if not exists public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  week_start date not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_meal_plans_user_id on public.meal_plans(user_id);

create table if not exists public.meal_plan_entries (
  id bigserial primary key,
  meal_plan_id uuid not null references public.meal_plans(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  meal_date date not null,
  meal_slot text not null check (meal_slot in ('breakfast', 'lunch', 'dinner', 'snack'))
);

create index if not exists idx_meal_plan_entries_plan_id on public.meal_plan_entries(meal_plan_id);

-- 7. LISTA DE LA COMPRA AGRUPADA
create table if not exists public.shopping_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  meal_plan_id uuid references public.meal_plans(id) on delete set null,
  title text not null default 'Lista de la compra',
  created_at timestamptz not null default now()
);

create index if not exists idx_shopping_lists_user_id on public.shopping_lists(user_id);

create table if not exists public.shopping_list_items (
  id bigserial primary key,
  shopping_list_id uuid not null references public.shopping_lists(id) on delete cascade,
  item_name text not null,
  amount numeric,
  unit text,
  quantity text,
  aisle text not null default 'Otros',
  recipe_title text,
  checked boolean not null default false
);

create index if not exists idx_shopping_list_items_list_id on public.shopping_list_items(shopping_list_id);

-- ============================================================================
-- TRIGGERS DE AUTOMATIZACIÓN (PERFIL AUTOMÁTICO Y UPDATED_AT)
-- ============================================================================

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_recipes_updated_at on public.recipes;
create trigger trg_recipes_updated_at
  before update on public.recipes
  for each row execute function public.handle_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) COMPLETO EN TODAS LAS TABLAS
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_steps enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.categories enable row level security;
alter table public.recipe_categories enable row level security;
alter table public.meal_plans enable row level security;
alter table public.meal_plan_entries enable row level security;
alter table public.shopping_lists enable row level security;
alter table public.shopping_list_items enable row level security;

-- PROFILES
drop policy if exists "Profile owner" on public.profiles;
create policy "Profile owner" on public.profiles
  for all
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- RECIPES
drop policy if exists "Recipes owner" on public.recipes;
create policy "Recipes owner" on public.recipes
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- RECIPE STEPS (solo propietario de la receta)
drop policy if exists "Recipe steps owner" on public.recipe_steps;
create policy "Recipe steps owner" on public.recipe_steps
  for all
  to authenticated
  using (
    exists (
      select 1 from public.recipes r
      where r.id = recipe_steps.recipe_id
        and r.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.recipes r
      where r.id = recipe_steps.recipe_id
        and r.user_id = auth.uid()
    )
  );

-- RECIPE INGREDIENTS (solo propietario de la receta)
drop policy if exists "Recipe ingredients owner" on public.recipe_ingredients;
create policy "Recipe ingredients owner" on public.recipe_ingredients
  for all
  to authenticated
  using (
    exists (
      select 1 from public.recipes r
      where r.id = recipe_ingredients.recipe_id
        and r.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.recipes r
      where r.id = recipe_ingredients.recipe_id
        and r.user_id = auth.uid()
    )
  );

-- CATEGORIES (lectura pública para autenticados; alta permitida para autenticados)
drop policy if exists "Categories readable by authenticated" on public.categories;
create policy "Categories readable by authenticated" on public.categories
  for select
  to authenticated
  using (true);

drop policy if exists "Categories insertable by authenticated" on public.categories;
create policy "Categories insertable by authenticated" on public.categories
  for insert
  to authenticated
  with check (length(trim(name)) > 0);

-- RECIPE CATEGORIES (solo propietario de la receta)
drop policy if exists "Recipe categories owner" on public.recipe_categories;
create policy "Recipe categories owner" on public.recipe_categories
  for all
  to authenticated
  using (
    exists (
      select 1 from public.recipes r
      where r.id = recipe_categories.recipe_id
        and r.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.recipes r
      where r.id = recipe_categories.recipe_id
        and r.user_id = auth.uid()
    )
  );

-- MEAL PLANS
drop policy if exists "Meal plans owner" on public.meal_plans;
create policy "Meal plans owner" on public.meal_plans
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- MEAL PLAN ENTRIES (solo propietario del plan Y de la receta)
drop policy if exists "Meal plan entries owner" on public.meal_plan_entries;
create policy "Meal plan entries owner" on public.meal_plan_entries
  for all
  to authenticated
  using (
    exists (
      select 1 from public.meal_plans mp
      where mp.id = meal_plan_entries.meal_plan_id
        and mp.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.meal_plans mp
      where mp.id = meal_plan_entries.meal_plan_id
        and mp.user_id = auth.uid()
    )
    and exists (
      select 1 from public.recipes r
      where r.id = meal_plan_entries.recipe_id
        and r.user_id = auth.uid()
    )
  );

-- SHOPPING LISTS
drop policy if exists "Shopping lists owner" on public.shopping_lists;
create policy "Shopping lists owner" on public.shopping_lists
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- SHOPPING LIST ITEMS (solo propietario de la lista)
drop policy if exists "Shopping list items owner" on public.shopping_list_items;
create policy "Shopping list items owner" on public.shopping_list_items
  for all
  to authenticated
  using (
    exists (
      select 1 from public.shopping_lists sl
      where sl.id = shopping_list_items.shopping_list_id
        and sl.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.shopping_lists sl
      where sl.id = shopping_list_items.shopping_list_id
        and sl.user_id = auth.uid()
    )
  );

-- Categorías iniciales por defecto
insert into public.categories (name) values
  ('Desayunos'),
  ('Comidas'),
  ('Cenas'),
  ('Postres'),
  ('Saludable'),
  ('Panadería'),
  ('Salsas y básicos'),
  ('Bebidas')
on conflict (name) do nothing;
