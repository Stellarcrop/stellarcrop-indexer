create table if not exists credential_events (
  id bigserial primary key,
  contract_id text not null,
  event_type text not null,
  tx_hash text,
  ledger bigint not null,
  event_index integer not null,
  schema_version text not null default '1',
  payload jsonb not null default '{}'::jsonb,
  decoded_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (contract_id, ledger, tx_hash, event_index)
);

create table if not exists credentials (
  id bigserial primary key,
  contract_id text not null,
  credential_id bigint not null,
  issuer text not null,
  recipient text not null,
  metadata_hash text not null,
  issued_at timestamptz not null,
  expires_at timestamptz,
  revoked_at timestamptz,
  status text not null default 'Active',
  last_event_id bigint references credential_events(id),
  updated_at timestamptz not null default now(),
  unique (contract_id, credential_id)
);

create table if not exists issuers (
  id bigserial primary key,
  contract_id text not null,
  wallet_address text not null,
  is_active boolean not null default true,
  last_event_id bigint references credential_events(id),
  created_at timestamptz not null default now(),
  unique (contract_id, wallet_address)
);

create table if not exists indexer_checkpoints (
  name text primary key,
  last_ledger bigint not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_credential_events_contract on credential_events(contract_id, ledger);
create index if not exists idx_credentials_status on credentials(contract_id, status);
create index if not exists idx_credentials_issuer on credentials(contract_id, issuer);
create index if not exists idx_credentials_recipient on credentials(contract_id, recipient);
