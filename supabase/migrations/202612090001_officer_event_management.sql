-- Officer event management (#65). Apply after 202610280002_event_tickets.sql.
-- Re-runnable. Officers edit and cancel events with ordinary updates (RLS
-- "officers manage events"); everything that touches member tickets, attendance
-- or check-in codes goes through the officer-only SECURITY DEFINER functions below.

-- ---------------------------------------------------------------------------
-- Cancellation. Cancel instead of delete so members keep tickets and history.
-- ---------------------------------------------------------------------------
alter table public.events add column if not exists cancelled_at timestamptz;
grant select (cancelled_at) on public.events to anon, authenticated;

-- Deleting cascades to tickets and attendance, so only officer_delete_event may
-- delete, and only when nothing would be lost.
revoke delete on public.events from public, anon, authenticated;

-- Internal guard for the functions below.
create or replace function public.require_officer()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception using errcode = 'PT401', message = 'Sign in to continue';
  end if;
  if not public.is_officer() then
    raise exception using errcode = 'PT403', message = 'Officer access required';
  end if;
end;
$$;
revoke all on function public.require_officer() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Capacity can't drop below the confirmed RSVP count. The update holds the
-- event row lock that rsvp_for_event also takes, so the count can't race.
-- ---------------------------------------------------------------------------
create or replace function public.guard_event_capacity()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.capacity is not null and new.capacity is distinct from old.capacity and
    (select count(*) from public.event_registrations r
      where r.event_id = new.id and r.status = 'confirmed') > new.capacity then
    raise exception using errcode = 'PT409', message = 'Capacity is below the confirmed RSVP count';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_event_capacity() from public, anon, authenticated;

drop trigger if exists events_capacity_guard on public.events;
create trigger events_capacity_guard
  before update of capacity on public.events
  for each row execute function public.guard_event_capacity();

-- ---------------------------------------------------------------------------
-- Member RPCs: cancelled events take no new RSVPs or check-ins.
-- ---------------------------------------------------------------------------
create or replace function public.rsvp_for_event(p_event_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_event public.events%rowtype; v_ticket public.event_registrations%rowtype;
begin
  if auth.uid() is null then raise exception using errcode = 'PT401', message = 'Sign in to RSVP'; end if;
  if not exists(select 1 from public.profiles where id = auth.uid()) then
    raise exception using errcode = 'PT404', message = 'Membership profile not found';
  end if;
  -- Consistent event-first locking serializes capacity checks and cancellations.
  select * into v_event from public.events where id = p_event_id for update;
  if not found then raise exception using errcode = 'PT404', message = 'Event not found'; end if;
  select * into v_ticket from public.event_registrations where profile_id = auth.uid() and event_id = p_event_id;
  -- A successful retry still returns its original ticket after registration closes.
  if found and v_ticket.status = 'confirmed' then return v_ticket.id; end if;
  if v_event.cancelled_at is not null then
    raise exception using errcode = 'PT409', message = 'This event was cancelled';
  end if;
  if not v_event.rsvp_enabled or now() >= coalesce(v_event.rsvp_closes_at, v_event.starts_at) then
    raise exception using errcode = 'PT409', message = 'Registration is closed';
  end if;
  if v_event.capacity is not null and (select count(*) from public.event_registrations where event_id = p_event_id and status = 'confirmed') >= v_event.capacity then
    raise exception using errcode = 'PT409', message = 'This event is full';
  end if;
  insert into public.event_registrations(profile_id, event_id) values(auth.uid(), p_event_id)
  on conflict(profile_id, event_id) do update set status = 'confirmed', cancelled_at = null,
    issued_at = now() returning * into v_ticket;
  return v_ticket.id;
end;
$$;
revoke all on function public.rsvp_for_event(uuid) from public;
grant execute on function public.rsvp_for_event(uuid) to authenticated;

create or replace function public.check_in(code text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  target public.events%rowtype;
begin
  if auth.uid() is null then
    return 'Not signed in';
  end if;

  select * into target from public.events e where lower(e.checkin_code) = lower(trim(code));

  if not found then
    return 'No event matches that code';
  end if;
  if target.cancelled_at is not null then
    return 'This event was cancelled';
  end if;

  insert into public.attendance (profile_id, event_id)
  values (auth.uid(), target.id)
  on conflict do nothing;

  return 'Checked in to ' || target.title;
end;
$$;
grant execute on function public.check_in(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Officer RPCs. Officers still can't select event_registrations or
-- checkin_code directly; these are the only way in.
-- ---------------------------------------------------------------------------
create or replace function public.officer_list_events()
returns table(
  id uuid, title text, starts_at timestamptz, ends_at timestamptz, location text,
  category text, committee_id text, capacity integer, rsvp_enabled boolean,
  cancelled_at timestamptz, confirmed_count bigint, cancelled_count bigint, checkin_count bigint
) language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public.require_officer();
  return query
    select e.id, e.title, e.starts_at, e.ends_at, e.location, e.category, e.committee_id,
      e.capacity, e.rsvp_enabled, e.cancelled_at,
      (select count(*) from public.event_registrations r where r.event_id = e.id and r.status = 'confirmed'),
      (select count(*) from public.event_registrations r where r.event_id = e.id and r.status = 'cancelled'),
      (select count(*) from public.attendance a where a.event_id = e.id)
    from public.events e
    order by e.starts_at, e.id;
end;
$$;
revoke all on function public.officer_list_events() from public;
grant execute on function public.officer_list_events() to authenticated;

-- Everyone who RSVP'd (confirmed or cancelled) plus walk-ins who only checked in.
create or replace function public.officer_event_roster(p_event_id uuid)
returns table(
  profile_id uuid, full_name text, email text, major text, grad_year integer,
  membership_number bigint, ticket_number bigint, rsvp_status text,
  issued_at timestamptz, checked_in_at timestamptz
) language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public.require_officer();
  if not exists(select 1 from public.events e where e.id = p_event_id) then
    raise exception using errcode = 'PT404', message = 'Event not found';
  end if;
  return query
    select p.id, p.full_name, p.email, p.major, p.grad_year, p.membership_number,
      r.ticket_number, r.status, r.issued_at, a.checked_in_at
    from (
      select r2.profile_id from public.event_registrations r2 where r2.event_id = p_event_id
      union
      select a2.profile_id from public.attendance a2 where a2.event_id = p_event_id
    ) people
    join public.profiles p on p.id = people.profile_id
    left join public.event_registrations r on r.event_id = p_event_id and r.profile_id = p.id
    left join public.attendance a on a.event_id = p_event_id and a.profile_id = p.id
    order by lower(coalesce(p.full_name, p.email)), p.id;
end;
$$;
revoke all on function public.officer_event_roster(uuid) from public;
grant execute on function public.officer_event_roster(uuid) to authenticated;

-- Manual check-in for members whose phones died.
create or replace function public.officer_check_in(p_event_id uuid, p_profile_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_cancelled_at timestamptz;
begin
  perform public.require_officer();
  select e.cancelled_at into v_cancelled_at from public.events e where e.id = p_event_id;
  if not found then raise exception using errcode = 'PT404', message = 'Event not found'; end if;
  if v_cancelled_at is not null then
    raise exception using errcode = 'PT409', message = 'This event was cancelled';
  end if;
  if not exists(select 1 from public.profiles p where p.id = p_profile_id) then
    raise exception using errcode = 'PT404', message = 'Member not found';
  end if;
  insert into public.attendance (profile_id, event_id) values (p_profile_id, p_event_id)
  on conflict do nothing;
  return true;
end;
$$;
revoke all on function public.officer_check_in(uuid, uuid) from public;
grant execute on function public.officer_check_in(uuid, uuid) to authenticated;

create or replace function public.officer_undo_check_in(p_event_id uuid, p_profile_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_officer();
  delete from public.attendance a where a.event_id = p_event_id and a.profile_id = p_profile_id;
  return true;
end;
$$;
revoke all on function public.officer_undo_check_in(uuid, uuid) from public;
grant execute on function public.officer_undo_check_in(uuid, uuid) to authenticated;

create or replace function public.officer_event_checkin_code(p_event_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_code text;
begin
  perform public.require_officer();
  select e.checkin_code into v_code from public.events e where e.id = p_event_id;
  if not found then raise exception using errcode = 'PT404', message = 'Event not found'; end if;
  return v_code;
end;
$$;
revoke all on function public.officer_event_checkin_code(uuid) from public;
grant execute on function public.officer_event_checkin_code(uuid) to authenticated;

-- Replaces a leaked code. The old code stops working immediately.
create or replace function public.officer_regenerate_checkin_code(p_event_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_code text;
begin
  perform public.require_officer();
  if not exists(select 1 from public.events e where e.id = p_event_id) then
    raise exception using errcode = 'PT404', message = 'Event not found';
  end if;
  loop
    v_code := 'acm-' || substr(md5(gen_random_uuid()::text), 1, 6);
    -- check_in matches codes case-insensitively, so compare the same way.
    continue when exists(select 1 from public.events e where lower(e.checkin_code) = v_code);
    begin
      update public.events set checkin_code = v_code where id = p_event_id;
      return v_code;
    exception when unique_violation then
      -- Another officer took this code at the same moment; try another.
    end;
  end loop;
end;
$$;
revoke all on function public.officer_regenerate_checkin_code(uuid) from public;
grant execute on function public.officer_regenerate_checkin_code(uuid) to authenticated;

create or replace function public.officer_delete_event(p_event_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_officer();
  -- Same event-first lock as rsvp_for_event, so no RSVP can slip in meanwhile.
  perform 1 from public.events e where e.id = p_event_id for update;
  if not found then raise exception using errcode = 'PT404', message = 'Event not found'; end if;
  if exists(select 1 from public.event_registrations r where r.event_id = p_event_id)
    or exists(select 1 from public.attendance a where a.event_id = p_event_id) then
    raise exception using errcode = 'PT409', message = 'Events with RSVPs or check-ins cannot be deleted';
  end if;
  delete from public.events e where e.id = p_event_id;
  return true;
end;
$$;
revoke all on function public.officer_delete_event(uuid) from public;
grant execute on function public.officer_delete_event(uuid) to authenticated;
