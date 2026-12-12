export const statements = [
  `create extension if not exists pgcrypto`,
  `create table if not exists catch_logs (
    id uuid primary key default gen_random_uuid(),
    branch_key text not null,
    owner_id text not null,
    owner_label text,
    name text not null,
    visibility text not null default 'private',
    share_token text not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint catch_logs_visibility_check check (visibility in ('private', 'public'))
  )`,
  `create unique index if not exists catch_logs_share_token_key on catch_logs (share_token)`,
  `create index if not exists catch_logs_public_idx on catch_logs (branch_key, visibility, updated_at desc)`,
  `create index if not exists catch_logs_owner_idx on catch_logs (branch_key, owner_id, updated_at desc)`,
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
];
