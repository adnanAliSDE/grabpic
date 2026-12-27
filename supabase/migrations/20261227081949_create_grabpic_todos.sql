create table public.todos (
  id bigint generated always as identity primary key,
  title text not null,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.todos enable row level security;

revoke all on table public.todos from anon, authenticated;
grant select on table public.todos to anon;

create policy "todos are publicly readable"
  on public.todos
  for select
  to anon
  using (true);

insert into public.todos (title)
values ('Welcome to GrabPic');