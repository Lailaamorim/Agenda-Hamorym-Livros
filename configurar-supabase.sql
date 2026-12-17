create table public.agenda_livros (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.agenda_livros enable row level security;
create policy "cada pessoa so ve e grava a propria agenda" on public.agenda_livros
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
