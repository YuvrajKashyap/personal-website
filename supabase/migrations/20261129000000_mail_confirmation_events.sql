create table public.mail_confirmation_events (
  event_id uuid primary key,
  subscriber_id bigint not null,
  receipt_hash text not null check (length(receipt_hash) = 64),
  kind text not null check (kind in ('activated', 'joined')),
  occurred_at timestamptz not null
);
create index mail_confirmation_events_receipt on public.mail_confirmation_events (receipt_hash, occurred_at);
alter table public.mail_confirmation_events enable row level security;
revoke all on public.mail_confirmation_events from public, anon, authenticated;
grant select, insert on public.mail_confirmation_events to service_role;
