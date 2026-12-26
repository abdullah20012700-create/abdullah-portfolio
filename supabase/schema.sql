-- =====================================================================
-- Supabase / PostgreSQL Schema for Interactive Bilingual Portfolio & CMS
-- Run this in Supabase SQL Editor (safe & idempotent to re-run).
-- Security: Row Level Security (RLS) is ENABLED with least-privilege
-- grants. Only server-side SUPABASE_SERVICE_ROLE_KEY can write rows
-- or read contact_messages.
-- =====================================================================

create extension if not exists "pgcrypto";

create table if not exists public.portfolio_content (
  id smallint primary key default 1 check (id = 1),
  profile jsonb not null,
  education jsonb not null,
  skills jsonb not null default '[]'::jsonb,
  social jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id text primary key,
  slug text unique not null,
  title_en text not null,
  title_ar text not null,
  description_en text not null,
  description_ar text not null,
  category text not null default 'fullstack' check (category in ('backend', 'fullstack', 'api', 'devops')),
  tech_stack jsonb not null default '[]'::jsonb,
  live_url text not null default '',
  github_url text not null default '',
  featured boolean not null default false,
  display_order integer not null default 0,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- Idempotent Integrity Constraints (matches Zod validation rules)
-- =====================================================================
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'portfolio_content_skills_is_array'
      and conrelid = 'public.portfolio_content'::regclass
  ) then
    alter table public.portfolio_content
      add constraint portfolio_content_skills_is_array
      check (jsonb_typeof(skills) = 'array');
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'projects_tech_stack_is_array'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_tech_stack_is_array
      check (jsonb_typeof(tech_stack) = 'array');
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'projects_display_order_non_negative'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_display_order_non_negative
      check (display_order >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'projects_slug_format'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_slug_format
      check (slug ~ '^[a-z0-9-]+$');
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'contact_messages_length_bounds'
      and conrelid = 'public.contact_messages'::regclass
  ) then
    alter table public.contact_messages
      add constraint contact_messages_length_bounds
      check (
        char_length(name) between 2 and 100
        and char_length(email) between 3 and 254
        and char_length(subject) between 3 and 140
        and char_length(message) between 10 and 2000
      );
  end if;
end $$;

-- =====================================================================
-- Performance Indexes (query, composite, partial, and JSONB GIN)
-- =====================================================================

-- Deterministic ordering for readFromSupabase() (ORDER BY display_order ASC, id ASC)
create index if not exists projects_display_order_idx
  on public.projects (display_order asc, id asc);

-- Composite index for category filter tabs + ordered listing (equality column first)
create index if not exists projects_category_order_idx
  on public.projects (category, display_order asc, id asc);

-- Partial index for featured projects showcase queries
create index if not exists projects_featured_order_idx
  on public.projects (display_order asc, id asc)
  where featured = true;

-- GIN jsonb_path_ops index for fast tech_stack containment queries (@>)
create index if not exists projects_tech_stack_gin_idx
  on public.projects using gin (tech_stack jsonb_path_ops);

-- Descending index for contact inbox review and retention cleanup
create index if not exists contact_messages_created_at_idx
  on public.contact_messages (created_at desc);

-- =====================================================================
-- Hardened Trigger Function (fixed search_path prevents hijacking)
-- =====================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_portfolio_content_updated on public.portfolio_content;
create trigger trg_portfolio_content_updated
before update on public.portfolio_content
for each row execute function public.set_updated_at();

drop trigger if exists trg_projects_updated on public.projects;
create trigger trg_projects_updated
before update on public.projects
for each row execute function public.set_updated_at();

-- =====================================================================
-- Row Level Security (RLS) & Least-Privilege Grants
-- =====================================================================
alter table public.portfolio_content enable row level security;
alter table public.projects enable row level security;
alter table public.contact_messages enable row level security;

-- Lock down table privileges explicitly for public Supabase roles
revoke all on public.portfolio_content from anon, authenticated;
revoke all on public.projects from anon, authenticated;
revoke all on public.contact_messages from anon, authenticated;

grant select on public.portfolio_content to anon, authenticated;
grant select on public.projects to anon, authenticated;

-- Public read-only policies scoped explicitly to anon & authenticated roles
drop policy if exists "Public can read portfolio_content" on public.portfolio_content;
create policy "Public can read portfolio_content"
  on public.portfolio_content for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read projects" on public.projects;
create policy "Public can read projects"
  on public.projects for select
  to anon, authenticated
  using (true);

-- No public select/insert/update/delete policy on contact_messages:
-- writes happen strictly through the server API route using service_role.
