create extension if not exists vector with schema extensions;
create extension if not exists pgcrypto with schema extensions;

alter table if exists public.todos enable row level security;
drop policy if exists "todos are publicly readable" on public.todos;
revoke all on public.todos from anon, authenticated;

create table public.events (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  join_code text not null unique check (char_length(join_code) between 16 and 64),
  access_mode text not null check (access_mode in ('link', 'allowlist')),
  created_at timestamptz not null default timezone('utc', now())
);

create table public.allowed_emails (
  event_id uuid not null references public.events(id) on delete cascade,
  email text not null check (email ~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
  primary key (event_id, email)
);

create table public.members (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  selfie_embedding extensions.vector(128),
  model_version text,
  consented_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (event_id, user_id),
  check ((selfie_embedding is null and model_version is null and consented_at is null)
      or (selfie_embedding is not null and model_version is not null and consented_at is not null))
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  uploader_id uuid not null references auth.users(id) on delete cascade,
  path text not null,
  thumb_path text not null,
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  status text not null default 'reserved'
    check (status in ('reserved', 'uploading', 'completed', 'failed')),
  created_at timestamptz not null default timezone('utc', now()),
  unique (event_id, sha256)
);

create table public.faces (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references public.photos(id) on delete cascade,
  embedding extensions.vector(128) not null,
  model_version text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index photos_event_idx on public.photos(event_id);
create index faces_photo_idx on public.faces(photo_id);
create index members_user_idx on public.members(user_id);
create index allowed_emails_email_idx on public.allowed_emails(email);

alter table public.events enable row level security;
alter table public.allowed_emails enable row level security;
alter table public.members enable row level security;
alter table public.photos enable row level security;
alter table public.faces enable row level security;

grant usage on schema public to anon, authenticated;
revoke all on public.events, public.allowed_emails, public.members, public.photos, public.faces from anon;
grant select, insert, update, delete on public.events, public.allowed_emails, public.members, public.photos, public.faces to authenticated;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function public.is_event_member(p_event_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (
    select 1
    from public.members m
    where m.event_id = p_event_id
      and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_event_host(p_event_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (
    select 1
    from public.events e
    where e.id = p_event_id
      and e.host_id = auth.uid()
  );
$$;

create or replace function private.can_read_photo(
  p_event_id uuid,
  p_photo_id uuid,
  p_uploader_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and exists (
      select 1
      from public.photos p
      where p.id = p_photo_id
        and p.event_id = p_event_id
        and p.status = 'completed'
        and (
          p.uploader_id = auth.uid()
          or exists (
            select 1
            from public.events e
            where e.id = p.event_id
              and e.host_id = auth.uid()
          )
          or exists (
            select 1
            from public.members m
            join public.faces f
              on f.photo_id = p.id
              and f.model_version = m.model_version
            where m.event_id = p.event_id
              and m.user_id = auth.uid()
              and m.selfie_embedding is not null
              and f.embedding OPERATOR(extensions.<->) m.selfie_embedding < 0.5
          )
        )
    );
$$;

revoke all on function private.can_read_photo(uuid, uuid, uuid) from public, anon;
grant execute on function private.can_read_photo(uuid, uuid, uuid) to authenticated;

create policy "members read event"
on public.events for select to authenticated
using (public.is_event_member(id));

create policy "host updates event"
on public.events for update to authenticated
using (host_id = auth.uid())
with check (host_id = auth.uid());

create policy "host deletes event"
on public.events for delete to authenticated
using (host_id = auth.uid());

create policy "host reads allowlist"
on public.allowed_emails for select to authenticated
using (public.is_event_host(event_id));

create policy "host manages allowlist"
on public.allowed_emails for all to authenticated
using (public.is_event_host(event_id))
with check (public.is_event_host(event_id));

create policy "members read membership"
on public.members for select to authenticated
using (user_id = auth.uid());

create policy "authorized users read completed photos"
on public.photos for select to authenticated
using (private.can_read_photo(event_id, id, uploader_id));

create policy "faces hidden from direct read"
on public.faces for select to authenticated
using (false);

create or replace function public.create_event(p_name text, p_access_mode text)
returns table(event_id uuid, name text, join_code text, access_mode text, created_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.events%rowtype;
  v_join_code text;
begin
  if auth.uid() is null then
    raise exception 'unauthenticated';
  end if;
  if p_name is null or char_length(btrim(p_name)) < 1 or char_length(p_name) > 120 then
    raise exception 'invalid_name';
  end if;
  if p_access_mode not in ('link', 'allowlist') then
    raise exception 'invalid_access_mode';
  end if;

  v_join_code := replace(replace(replace(encode(extensions.gen_random_bytes(24), 'base64'), '/', '_'), '+', '-'), '=', '');
  insert into public.events(host_id, name, join_code, access_mode)
  values (auth.uid(), btrim(p_name), v_join_code, p_access_mode)
  returning * into v_event;

  insert into public.members(event_id, user_id)
  values (v_event.id, auth.uid())
  on conflict do nothing;

  return query
  select v_event.id, v_event.name, v_event.join_code, v_event.access_mode, v_event.created_at;
end;
$$;

revoke all on function public.create_event(text, text) from public;
grant execute on function public.create_event(text, text) to authenticated;

create or replace function public.join_event(p_join_code text)
returns table(event_id uuid, event_name text, access_mode text, membership_status text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.events%rowtype;
  v_email text;
begin
  if auth.uid() is null then
    raise exception 'unauthenticated';
  end if;
  select * into v_event from public.events e where e.join_code = p_join_code;
  if v_event.id is null then
    raise exception 'invalid_join_code';
  end if;

  if v_event.access_mode = 'allowlist' then
    select lower(trim(email)) into v_email from auth.users where id = auth.uid();
    if not exists (
      select 1
      from public.allowed_emails ae
      where ae.event_id = v_event.id
        and ae.email = v_email
    ) then
      raise exception 'email_not_allowed';
    end if;
  end if;

  insert into public.members(event_id, user_id)
  values (v_event.id, auth.uid())
  on conflict do nothing;

  return query
  select v_event.id, v_event.name, v_event.access_mode, 'joined'::text;
end;
$$;

revoke all on function public.join_event(text) from public;
grant execute on function public.join_event(text) to authenticated;

create or replace function public.reserve_photo(p_event_id uuid, p_sha256 text)
returns table(photo_id uuid, original_path text, thumbnail_path text, upload_status text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_photo public.photos%rowtype;
  v_photo_id uuid := gen_random_uuid();
begin
  if auth.uid() is null then
    raise exception 'unauthenticated';
  end if;
  if not public.is_event_member(p_event_id) then
    raise exception 'not_event_member';
  end if;
  if p_sha256 !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_sha256';
  end if;

  insert into public.photos(id, event_id, uploader_id, sha256, path, thumb_path)
  values (
    v_photo_id,
    p_event_id,
    auth.uid(),
    p_sha256,
    'events/' || p_event_id::text || '/photos/' || v_photo_id::text || '/original',
    'events/' || p_event_id::text || '/photos/' || v_photo_id::text || '/thumbnail'
  )
  on conflict (event_id, sha256) do nothing
  returning * into v_photo;

  if v_photo.id is null then
    select * into v_photo
    from public.photos
    where event_id = p_event_id and sha256 = p_sha256;
  end if;

  return query
  select v_photo.id,
         v_photo.path,
         v_photo.thumb_path,
         v_photo.status;
end;
$$;

revoke all on function public.reserve_photo(uuid, text) from public;
grant execute on function public.reserve_photo(uuid, text) to authenticated;

create or replace function public.register_selfie(
  p_event_id uuid,
  p_embedding extensions.vector,
  p_model_version text
)
returns table(success boolean, registered_at timestamptz)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_registered_at timestamptz := timezone('utc', now());
begin
  if auth.uid() is null then
    raise exception 'unauthenticated';
  end if;
  if not public.is_event_member(p_event_id) then
    raise exception 'not_event_member';
  end if;
  if vector_dims(p_embedding) <> 128 then
    raise exception 'invalid_embedding_dimension';
  end if;
  if p_model_version is distinct from 'face-api-1.7.15-mobilenet' then
    raise exception 'unsupported_model_version';
  end if;

  update public.members
  set selfie_embedding = p_embedding,
      model_version = p_model_version,
      consented_at = v_registered_at
  where event_id = p_event_id and user_id = auth.uid();

  return query select true, v_registered_at;
end;
$$;

revoke all on function public.register_selfie(uuid, extensions.vector, text) from public;
grant execute on function public.register_selfie(uuid, extensions.vector, text) to authenticated;

create or replace function public.delete_my_face_data(p_event_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.members
  set selfie_embedding = null,
      model_version = null,
      consented_at = null
  where event_id = p_event_id and user_id = auth.uid();
  return found;
end;
$$;

revoke all on function public.delete_my_face_data(uuid) from public;
grant execute on function public.delete_my_face_data(uuid) to authenticated;

create or replace function public.persist_photo_faces(
  p_photo_id uuid,
  p_faces jsonb,
  p_model_version text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_photo public.photos%rowtype;
  v_face jsonb;
begin
  select * into v_photo from public.photos where id = p_photo_id;
  if v_photo.id is null then
    raise exception 'invalid_photo';
  end if;
  if v_photo.uploader_id <> auth.uid() then
    raise exception 'not_photo_uploader';
  end if;
  if p_model_version <> 'face-api-1.7.15-mobilenet' then
    raise exception 'unsupported_model_version';
  end if;

  delete from public.faces where photo_id = p_photo_id;
  for v_face in select * from jsonb_array_elements(coalesce(p_faces, '[]'::jsonb))
  loop
    insert into public.faces(photo_id, embedding, model_version)
    select p_photo_id,
           (v_face::text)::extensions.vector,
           p_model_version;
  end loop;
  update public.photos set status = 'completed' where id = p_photo_id;
  return true;
end;
$$;

revoke all on function public.persist_photo_faces(uuid, jsonb, text) from public;
grant execute on function public.persist_photo_faces(uuid, jsonb, text) to authenticated;

create or replace function public.complete_photo(p_photo_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.photos
  set status = 'completed'
  where id = p_photo_id and uploader_id = auth.uid();
  return found;
end;
$$;

revoke all on function public.complete_photo(uuid) from public;
grant execute on function public.complete_photo(uuid) to authenticated;

create or replace function public.get_my_photos(p_event_id uuid)
returns table(photo_id uuid, thumbnail_path text, original_path text, best_distance double precision)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_member public.members%rowtype;
begin
  if auth.uid() is null then
    raise exception 'unauthenticated';
  end if;
  select * into v_member
  from public.members
  where event_id = p_event_id and user_id = auth.uid();
  if v_member.event_id is null then
    raise exception 'not_event_member';
  end if;
  if v_member.selfie_embedding is null then
    raise exception 'selfie_not_registered';
  end if;

  return query
  with matches as (
    select p.id as matched_photo_id,
           p.thumb_path,
           p.path,
           min(f.embedding <-> v_member.selfie_embedding) as distance
    from public.photos p
    join public.faces f on f.photo_id = p.id
    where p.event_id = p_event_id
      and p.status = 'completed'
      and f.model_version = v_member.model_version
    group by p.id, p.thumb_path, p.path
  )
  select matched_photo_id,
         thumb_path,
         path,
         distance::double precision
  from matches
  where distance < 0.5
  order by distance asc;
end;
$$;

revoke all on function public.get_my_photos(uuid) from public;
grant execute on function public.get_my_photos(uuid) to authenticated;

create or replace function public.delete_event(p_event_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_event_host(p_event_id) then
    raise exception 'not_event_host';
  end if;
  delete from public.events where id = p_event_id;
  return found;
end;
$$;

revoke all on function public.delete_event(uuid) from public;
grant execute on function public.delete_event(uuid) to authenticated;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('event-photos', 'event-photos', false, 20971520, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false;

create policy "event members can read matching objects"
on storage.objects for select to authenticated
using (
  bucket_id = 'event-photos'
  and exists (
    select 1
    from public.photos p
    where (p.path = name or p.thumb_path = name)
      and private.can_read_photo(p.event_id, p.id, p.uploader_id)
  )
);

create policy "uploaders can read their pending objects"
on storage.objects for select to authenticated
using (
  bucket_id = 'event-photos'
  and exists (
    select 1
    from public.photos p
    where p.uploader_id = auth.uid()
      and p.status in ('reserved', 'uploading')
      and (p.path = name or p.thumb_path = name)
  )
);

create policy "uploader can insert event objects"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'event-photos'
  and exists (
    select 1
    from public.photos p
    where p.uploader_id = auth.uid()
      and p.status in ('reserved', 'uploading')
      and (p.path = name or p.thumb_path = name)
  )
);

create policy "uploader can update event objects"
on storage.objects for update to authenticated
using (
  bucket_id = 'event-photos'
  and exists (
    select 1
    from public.photos p
    where p.uploader_id = auth.uid()
      and p.status in ('reserved', 'uploading')
      and (p.path = name or p.thumb_path = name)
  )
)
with check (
  bucket_id = 'event-photos'
  and exists (
    select 1
    from public.photos p
    where p.uploader_id = auth.uid()
      and p.status in ('reserved', 'uploading')
      and (p.path = name or p.thumb_path = name)
  )
);

create policy "uploader and host can delete event objects"
on storage.objects for delete to authenticated
using (
  bucket_id = 'event-photos'
  and exists (
    select 1
    from public.photos p
    where (p.path = name or p.thumb_path = name)
      and (p.uploader_id = auth.uid() or public.is_event_host(p.event_id))
  )
);

notify pgrst, 'reload schema';
