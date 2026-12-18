-- Finora Complete Backend Schema, Triggers, Grants, and RLS Policies
-- Applied to project ljcwdqhzjtginnoictau via Supabase MCP

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  currency text not null default 'INR' check (currency in ('INR', 'USD', 'EUR')),
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  initial_balance numeric(14,2) not null default 0,
  notification_preferences jsonb not null default '{"overspendingAlerts": true, "budgetAlerts": true, "twoFactorAuth": true, "privacyMode": false, "readNotificationIds": []}'::jsonb,
  local_migration_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.handle_updated_at();

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  amount numeric(14,2) not null check (amount > 0),
  type text not null check (type in ('income', 'expense')),
  category text not null check (length(btrim(category)) > 0),
  transaction_date date not null,
  payment_method text not null default 'UPI',
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_date
  on public.transactions (user_id, transaction_date desc, created_at desc);
create index if not exists idx_transactions_user_type
  on public.transactions (user_id, type);
create index if not exists idx_transactions_user_category
  on public.transactions (user_id, category);

create trigger transactions_updated_at
  before update on public.transactions
  for each row execute function public.handle_updated_at();

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  category text not null check (length(btrim(category)) > 0),
  amount numeric(14,2) not null check (amount > 0),
  period text not null default 'monthly' check (period in ('monthly', 'yearly')),
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint budgets_valid_date_range check (end_date >= start_date)
);

create index if not exists idx_budgets_user_dates
  on public.budgets (user_id, start_date, end_date);
create index if not exists idx_budgets_user_category
  on public.budgets (user_id, category);

create trigger budgets_updated_at
  before update on public.budgets
  for each row execute function public.handle_updated_at();

create or replace function public.prevent_overlapping_budgets()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.budgets b
    where b.user_id = new.user_id
      and b.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
      and lower(btrim(b.category)) = lower(btrim(new.category))
      and b.period = new.period
      and daterange(b.start_date, b.end_date, '[]') && daterange(new.start_date, new.end_date, '[]')
  ) then
    raise exception 'Overlapping budget already exists for category "%" in this % period', new.category, new.period
      using errcode = '23505';
  end if;
  return new;
end;
$$;

create trigger budgets_no_overlap
  before insert or update on public.budgets
  for each row execute function public.prevent_overlapping_budgets();

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  target_amount numeric(14,2) not null check (target_amount > 0),
  target_date date,
  category text not null default 'General',
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint savings_goals_id_user_unique unique (id, user_id)
);

create index if not exists idx_savings_goals_user
  on public.savings_goals (user_id, created_at desc);

create trigger savings_goals_updated_at
  before update on public.savings_goals
  for each row execute function public.handle_updated_at();

create table if not exists public.savings_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null,
  amount numeric(14,2) not null check (amount > 0),
  contribution_date date not null default current_date,
  note text not null default '',
  created_at timestamptz not null default now(),
  constraint savings_contributions_goal_owner_fk
    foreign key (goal_id, user_id)
    references public.savings_goals (id, user_id)
    on delete cascade
);

create index if not exists idx_savings_contributions_user_goal_date
  on public.savings_contributions (user_id, goal_id, contribution_date desc);
create index if not exists idx_savings_contributions_goal_user
  on public.savings_contributions (goal_id, user_id);

create table if not exists public.ai_chat_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null default gen_random_uuid(),
  session_title text not null default 'New conversation',
  role text not null check (role in ('user', 'assistant')),
  message text not null check (length(btrim(message)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_chat_history_user_session_time
  on public.ai_chat_history (user_id, session_id, created_at asc);

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  display_name text;
begin
  display_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'User'), '@', 1)
  );

  insert into public.profiles (id, full_name, email, avatar_url)
  values (new.id, display_name, coalesce(new.email, ''), new.raw_user_meta_data ->> 'avatar_url')
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

revoke all on public.profiles, public.user_preferences, public.transactions, public.budgets, public.savings_goals, public.savings_contributions, public.ai_chat_history from anon;
grant select, insert, update, delete on public.profiles, public.user_preferences, public.transactions, public.budgets, public.savings_goals, public.savings_contributions, public.ai_chat_history to authenticated;

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.savings_goals enable row level security;
alter table public.savings_contributions enable row level security;
alter table public.ai_chat_history enable row level security;

create policy "profiles_select_own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "profiles_delete_own" on public.profiles for delete to authenticated using ((select auth.uid()) = id);

create policy "user_preferences_select_own" on public.user_preferences for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_preferences_insert_own" on public.user_preferences for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user_preferences_update_own" on public.user_preferences for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "user_preferences_delete_own" on public.user_preferences for delete to authenticated using ((select auth.uid()) = user_id);

create policy "transactions_select_own" on public.transactions for select to authenticated using ((select auth.uid()) = user_id);
create policy "transactions_insert_own" on public.transactions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "transactions_update_own" on public.transactions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "transactions_delete_own" on public.transactions for delete to authenticated using ((select auth.uid()) = user_id);

create policy "budgets_select_own" on public.budgets for select to authenticated using ((select auth.uid()) = user_id);
create policy "budgets_insert_own" on public.budgets for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "budgets_update_own" on public.budgets for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "budgets_delete_own" on public.budgets for delete to authenticated using ((select auth.uid()) = user_id);

create policy "savings_goals_select_own" on public.savings_goals for select to authenticated using ((select auth.uid()) = user_id);
create policy "savings_goals_insert_own" on public.savings_goals for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "savings_goals_update_own" on public.savings_goals for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "savings_goals_delete_own" on public.savings_goals for delete to authenticated using ((select auth.uid()) = user_id);

create policy "savings_contributions_select_own" on public.savings_contributions for select to authenticated using ((select auth.uid()) = user_id);
create policy "savings_contributions_insert_own" on public.savings_contributions for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (select 1 from public.savings_goals g where g.id = goal_id and g.user_id = (select auth.uid())));
create policy "savings_contributions_update_own" on public.savings_contributions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and exists (select 1 from public.savings_goals g where g.id = goal_id and g.user_id = (select auth.uid())));
create policy "savings_contributions_delete_own" on public.savings_contributions for delete to authenticated using ((select auth.uid()) = user_id);

create policy "ai_chat_history_select_own" on public.ai_chat_history for select to authenticated using ((select auth.uid()) = user_id);
create policy "ai_chat_history_insert_own" on public.ai_chat_history for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "ai_chat_history_update_own" on public.ai_chat_history for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "ai_chat_history_delete_own" on public.ai_chat_history for delete to authenticated using ((select auth.uid()) = user_id);
