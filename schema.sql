-- Run once in the Supabase SQL editor. No browser role can grant access.
create table if not exists public.gpat_access (
 user_id uuid primary key references auth.users(id) on delete cascade,
 paid_until timestamptz not null,
 source text not null default 'manual',
 payment_reference text unique
);
create table if not exists public.gpat_activity (
 user_id uuid primary key references auth.users(id) on delete cascade,
 attempt uuid, ids jsonb, submitted jsonb, started timestamptz,
 window_start timestamptz default now(), requests integer default 0
);
alter table public.gpat_access enable row level security;
alter table public.gpat_activity enable row level security;
revoke all on public.gpat_activity,public.gpat_access from public,anon,authenticated;
grant select,insert,update,delete on public.gpat_access,public.gpat_activity to service_role;

create or replace function public.gpat_gate(uid uuid,sid uuid,op text,run_id uuid,payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 a public.gpat_activity;
 paid boolean;
begin
 if not exists(select 1 from auth.sessions where id=sid and user_id=uid and (not_after is null or not_after>now())) then
  return null;
 end if;
 select exists(select 1 from public.gpat_access where user_id=uid and paid_until>now()) into paid;
 if op in ('start','check','submit') then
  insert into public.gpat_activity(user_id) values(uid) on conflict do nothing;
  select * into a from public.gpat_activity where user_id=uid for update;
  if a.window_start < now()-interval '1 minute' then
    a.requests=0; a.window_start=now();
  end if;
  if a.requests>=40 then return jsonb_build_object('error',429); end if;
  update public.gpat_activity set requests=a.requests+1,window_start=a.window_start where user_id=uid;
  if op='start' then
   update public.gpat_activity set attempt=run_id,ids=payload,submitted=null,started=now() where user_id=uid;
  elsif op='check' then
   if a.submitted is null and a.started>now()-interval '6 hours' and a.ids ? (payload->>'id') then
    return jsonb_build_object('error',409);
   end if;
  else
   if a.attempt is distinct from run_id or a.ids is distinct from (payload->'ids') or
    (a.submitted is not null and a.submitted is distinct from (payload->'answers')) then
    return jsonb_build_object('error',409);
   end if;
   update public.gpat_activity set submitted=payload->'answers' where user_id=uid;
  end if;
 end if;
 return jsonb_build_object('paid',paid);
end $$;
revoke all on function public.gpat_gate(uuid,uuid,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.gpat_gate(uuid,uuid,text,uuid,jsonb) to service_role;
