-- Avatars storage bucket + SQL-side financial summary RPC (RLS-preserving)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create policy "avatars_select_public"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "avatars_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create or replace function public.get_financial_summary(p_month text)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_total_income numeric := 0;
  v_total_expenses numeric := 0;
  v_month_income numeric := 0;
  v_month_expenses numeric := 0;
  v_total_savings numeric := 0;
  v_tx_count bigint := 0;
  v_month_categories jsonb := '{}'::jsonb;
  v_initial_balance numeric := 0;
  v_currency text := 'INR';
  v_start_date date;
  v_end_date date;
begin
  if p_month ~ '^\d{4}-\d{2}$' then
    v_start_date := to_date(p_month || '-01', 'YYYY-MM-DD');
    v_end_date := (date_trunc('month', v_start_date) + interval '1 month - 1 day')::date;
  else
    v_start_date := date_trunc('month', current_date)::date;
    v_end_date := (date_trunc('month', current_date) + interval '1 month - 1 day')::date;
  end if;

  select coalesce(up.initial_balance, 0), coalesce(up.currency, 'INR')
    into v_initial_balance, v_currency
    from public.user_preferences up
   limit 1;

  select
    count(*),
    coalesce(sum(case when type = 'income' then amount else 0 end), 0),
    coalesce(sum(case when type = 'expense' then amount else 0 end), 0),
    coalesce(sum(case when type = 'income' and transaction_date between v_start_date and v_end_date then amount else 0 end), 0),
    coalesce(sum(case when type = 'expense' and transaction_date between v_start_date and v_end_date then amount else 0 end), 0)
  into v_tx_count, v_total_income, v_total_expenses, v_month_income, v_month_expenses
  from public.transactions;

  select coalesce(jsonb_object_agg(category, total), '{}'::jsonb)
    into v_month_categories
    from (
      select category, sum(amount) as total
      from public.transactions
      where type = 'expense'
        and transaction_date between v_start_date and v_end_date
      group by category
    ) cat;

  select coalesce(sum(amount), 0)
    into v_total_savings
    from public.savings_contributions;

  return jsonb_build_object(
    'currency', v_currency,
    'initial_balance', v_initial_balance,
    'total_income', v_total_income,
    'total_expenses', v_total_expenses,
    'net_balance', v_initial_balance + v_total_income - v_total_expenses,
    'total_savings', v_total_savings,
    'month_income', v_month_income,
    'month_expenses', v_month_expenses,
    'month_net', v_month_income - v_month_expenses,
    'month_categories', v_month_categories,
    'transaction_count', v_tx_count
  );
end;
$$;

revoke all on function public.get_financial_summary(text) from public, anon;
grant execute on function public.get_financial_summary(text) to authenticated;
