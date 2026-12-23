-- Identity, accounts and roles. No password column anywhere: passwords live only in Auth0 (ADR-0008).
create extension if not exists citext;
create extension if not exists pgcrypto;

create table accounts (
  id uuid primary key default gen_random_uuid(),
  auth0_sub text not null unique,
  email citext not null unique,
  failed_attempts int not null default 0,
  locked_until timestamptz null,
  created_at timestamptz not null default now()
);

create table account_roles (
  account_id uuid not null references accounts(id) on delete cascade,
  role text not null check (role in ('buyer', 'seller', 'warehouse_staff', 'admin', 'delivery_partner')),
  primary key (account_id, role)
);

create table partner_applications (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null unique references accounts(id) on delete cascade,
  full_name text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  submitted_at timestamptz not null default now(),
  decided_at timestamptz null,
  decided_by uuid null references accounts(id)
);

create table password_reset_tokens (
  token_hash text primary key,
  account_id uuid not null references accounts(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz null
);

create table invitations (
  token_hash text primary key,
  email citext not null,
  role text not null check (role in ('warehouse_staff', 'admin')),
  invited_by uuid null references accounts(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz null,
  account_id uuid null references accounts(id)
);
create index invitations_email_idx on invitations (email);

create table sessions (
  id text primary key,
  account_id uuid not null references accounts(id) on delete cascade,
  last_activity_at timestamptz not null,
  revoked_at timestamptz null
);

create table email_outbox (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  template text not null check (template in ('password-reset', 'invitation')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  sent_at timestamptz null,
  attempts int not null default 0
);
create index email_outbox_unsent_idx on email_outbox (created_at) where sent_at is null;

-- Rollback (the tables are new and used by nothing else):
-- drop table email_outbox, sessions, invitations, password_reset_tokens, partner_applications, account_roles, accounts;
