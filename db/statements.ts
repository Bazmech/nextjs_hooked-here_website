export const statements = [
  `create extension if not exists pgcrypto`,
  `create table if not exists catch_logs (
    id uuid primary key default gen_random_uuid(),
    branch_key text not null,
    owner_id text not null,
    owner_label text,
    name text not null,
    place_name text,
    website_url text,
    visibility text not null default 'private',
    cover_catch_id uuid,
    share_token text not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint catch_logs_visibility_check check (visibility in ('private', 'public'))
  )`,
  `create unique index if not exists catch_logs_share_token_key on catch_logs (share_token)`,
  `create index if not exists catch_logs_public_idx on catch_logs (branch_key, visibility, updated_at desc)`,
  `create index if not exists catch_logs_owner_idx on catch_logs (branch_key, owner_id, updated_at desc)`,
  `alter table catch_logs add column if not exists place_name text`,
  `alter table catch_logs add column if not exists website_url text`,
  `alter table catch_logs add column if not exists cover_catch_id uuid`,
  `create table if not exists catches (
    id uuid primary key default gen_random_uuid(),
    branch_key text not null,
    log_id uuid not null references catch_logs (id) on delete cascade,
    image_pathname text not null,
    title text,
    description text,
    latitude double precision,
    longitude double precision,
    captured_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint catches_latitude_check check (latitude is null or (latitude >= -90 and latitude <= 90)),
    constraint catches_longitude_check check (longitude is null or (longitude >= -180 and longitude <= 180))
  )`,
  `create index if not exists catches_log_idx on catches (branch_key, log_id, created_at)`,
  `create table if not exists fishing_countries (
    code text primary key,
    name text not null,
    iso3 text not null default '',
    description text not null default '',
    search_placeholder text not null default 'Search by name',
    sort_order integer not null,
    source text not null default 'seed',
    status text not null default 'approved',
    submitted_by text,
    submitted_by_label text,
    created_at timestamptz not null default now(),
    constraint fishing_countries_source_check check (source in ('seed', 'submitted')),
    constraint fishing_countries_status_check check (status in ('pending', 'approved', 'rejected'))
  )`,
  `create index if not exists fishing_countries_sort_idx on fishing_countries (sort_order, name)`,
  `create index if not exists fishing_countries_submitter_idx on fishing_countries (submitted_by, created_at)`,
  `alter table fishing_countries add column if not exists status text not null default 'approved'`,
  `alter table fishing_countries add column if not exists submitted_by_label text`,
  `alter table fishing_countries add column if not exists iso3 text not null default ''`,
  `alter table fishing_countries add column if not exists description text not null default ''`,
  `alter table fishing_countries add column if not exists search_placeholder text not null default 'Search by name'`,
  `create table if not exists fishing_country_kinds (
    country text not null,
    kind text not null,
    label text not null,
    sort_order integer not null,
    primary key (country, kind)
  )`,
  `create index if not exists fishing_country_kinds_country_idx on fishing_country_kinds (country, sort_order)`,
  `do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'fishing_countries_status_check'
  ) then
    alter table fishing_countries
      add constraint fishing_countries_status_check check (status in ('pending', 'approved', 'rejected'));
  end if;
end $$`,
  `create index if not exists fishing_countries_status_idx on fishing_countries (status, created_at)`,
  `create table if not exists fishing_spots (
    country text not null,
    id text not null,
    name text not null,
    latitude double precision not null,
    longitude double precision not null,
    kind text not null,
    note text,
    website_url text,
    sort_order integer not null,
    primary key (country, id),
    constraint fishing_spots_country_check check (country in ('UK', 'FR')),
    constraint fishing_spots_latitude_check check (latitude >= -90 and latitude <= 90),
    constraint fishing_spots_longitude_check check (longitude >= -180 and longitude <= 180)
  )`,
  `create index if not exists fishing_spots_country_idx on fishing_spots (country, sort_order)`,
  `alter table fishing_spots add column if not exists source text not null default 'seed'`,
  `alter table fishing_spots add column if not exists submitted_by text`,
  `alter table fishing_spots add column if not exists submitted_by_label text`,
  `alter table fishing_spots add column if not exists status text not null default 'approved'`,
  `alter table fishing_spots add column if not exists created_at timestamptz not null default now()`,
  `do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'fishing_spots_source_check'
  ) then
    alter table fishing_spots
      add constraint fishing_spots_source_check check (source in ('seed', 'submitted'));
  end if;
end $$`,
  `do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'fishing_spots_status_check'
  ) then
    alter table fishing_spots
      add constraint fishing_spots_status_check check (status in ('pending', 'approved', 'rejected'));
  end if;
end $$`,
  `create index if not exists fishing_spots_submitter_idx on fishing_spots (submitted_by, created_at)`,
  `create index if not exists fishing_spots_status_idx on fishing_spots (status, created_at)`,
  `alter table fishing_spots drop constraint if exists fishing_spots_country_check`,
];
