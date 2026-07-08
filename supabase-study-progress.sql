create table if not exists public.study_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  vocabulary_entry_id uuid not null references public.vocabulary_entries(id) on delete cascade,
  known_count integer not null default 0 check (known_count >= 0),
  review_count integer not null default 0 check (review_count >= 0),
  last_result text not null check (last_result in ('known', 'review')),
  last_studied_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, vocabulary_entry_id)
);

create index if not exists study_progress_user_id_idx
  on public.study_progress (user_id);

create index if not exists study_progress_vocabulary_entry_id_idx
  on public.study_progress (vocabulary_entry_id);

create or replace function public.set_study_progress_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_study_progress_updated_at on public.study_progress;

create trigger set_study_progress_updated_at
before update on public.study_progress
for each row
execute function public.set_study_progress_updated_at();

alter table public.study_progress enable row level security;

drop policy if exists "Allow public read study progress" on public.study_progress;
create policy "Allow public read study progress"
on public.study_progress
for select
to anon
using (true);

drop policy if exists "Allow public insert study progress" on public.study_progress;
create policy "Allow public insert study progress"
on public.study_progress
for insert
to anon
with check (
  exists (
    select 1
    from public.vocabulary_entries
    where vocabulary_entries.id = study_progress.vocabulary_entry_id
      and vocabulary_entries.user_id = study_progress.user_id
  )
);

drop policy if exists "Allow public update study progress" on public.study_progress;
create policy "Allow public update study progress"
on public.study_progress
for update
to anon
using (true)
with check (
  exists (
    select 1
    from public.vocabulary_entries
    where vocabulary_entries.id = study_progress.vocabulary_entry_id
      and vocabulary_entries.user_id = study_progress.user_id
  )
);

drop policy if exists "Allow public delete study progress" on public.study_progress;
create policy "Allow public delete study progress"
on public.study_progress
for delete
to anon
using (true);
