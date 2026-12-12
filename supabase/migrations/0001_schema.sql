-- TaskQuest starter schema for Supabase PostgreSQL.
-- Review and apply as a migration in a new Supabase project.
-- This schema intentionally keeps privileged XP awards/reminder delivery server-side.

create extension if not exists pgcrypto;

create type public.task_status as enum ('todo', 'in_progress', 'completed', 'archived');
create type public.task_priority as enum ('low', 'medium', 'high', 'urgent');
create type public.reminder_channel as enum ('email', 'push', 'in_app');
create type public.reminder_status as enum ('pending', 'processing', 'sent', 'failed', 'cancelled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  timezone text not null default 'Africa/Douala',
  theme text not null default 'light' check (theme in ('light','dark','system')),
  email_reminders_enabled boolean not null default true,
  push_reminders_enabled boolean not null default false,
  quiet_hours_start time,
  quiet_hours_end time,
  leaderboard_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  status text not null default 'active' check (status in ('active','completed','archived')),
  color text,
  due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  color text,
  created_at timestamptz not null default now(),
  unique(user_id, name)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  description text,
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'medium',
  due_at timestamptz,
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes > 0),
  completed_at timestamptz,
  recurrence_rule text,
  parent_task_id uuid references public.tasks(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  is_completed boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  target_value integer,
  current_value integer not null default 0,
  due_at timestamptz,
  is_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  session_type text not null default 'focus' check (session_type in ('focus','short_break','long_break')),
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text not null,
  icon text,
  xp_reward integer not null default 0 check (xp_reward >= 0),
  criteria jsonb not null default '{}'::jsonb,
  is_active boolean not null default true
);

create table public.user_achievements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key(user_id, achievement_id)
);

create table public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_key text not null,
  event_type text not null,
  points integer not null check (points > 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(user_id, event_key)
);

create table public.gamification_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  total_xp bigint not null default 0 check (total_xp >= 0),
  coins bigint not null default 0 check (coins >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  last_activity_date date,
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  notification_type text not null,
  read_at timestamptz,
  related_task_id uuid references public.tasks(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  channel public.reminder_channel not null,
  scheduled_for timestamptz not null,
  status public.reminder_status not null default 'pending',
  idempotency_key text not null unique,
  sent_at timestamptz,
  provider_message_id text,
  last_error text,
  attempt_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index tasks_user_due_idx on public.tasks(user_id, due_at);
create index tasks_user_status_idx on public.tasks(user_id, status);
create index reminders_due_idx on public.reminders(scheduled_for) where status = 'pending';
create index notifications_user_created_idx on public.notifications(user_id, created_at desc);
create index xp_events_user_created_idx on public.xp_events(user_id, created_at desc);
create index projects_user_idx on public.projects(user_id);
create index focus_sessions_user_started_idx on public.focus_sessions(user_id, started_at desc);

-- Create a profile and gamification row after an auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));

  insert into public.gamification_profiles (user_id) values (new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- RLS: users can only access their own private records.
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.categories enable row level security;
alter table public.tasks enable row level security;
alter table public.subtasks enable row level security;
alter table public.goals enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.user_achievements enable row level security;
alter table public.xp_events enable row level security;
alter table public.gamification_profiles enable row level security;
alter table public.notifications enable row level security;
alter table public.reminders enable row level security;

create policy "profile owner can read" on public.profiles for select using (auth.uid() = id);
create policy "profile owner can update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "projects owner all" on public.projects for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "categories owner all" on public.categories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "tasks owner all" on public.tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "subtasks owner all" on public.subtasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goals owner all" on public.goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "focus sessions owner all" on public.focus_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "user achievements owner read" on public.user_achievements for select using (auth.uid() = user_id);
create policy "xp events owner read" on public.xp_events for select using (auth.uid() = user_id);
create policy "gamification profile owner read" on public.gamification_profiles for select using (auth.uid() = user_id);
create policy "notifications owner all" on public.notifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "reminders owner read" on public.reminders for select using (auth.uid() = user_id);

-- Deliberately no client write policies for XP ledger, achievement awards, or reminders.
-- Award XP and manage/send reminders only through trusted server-side functions.
-- The achievements catalogue is readable to authenticated users.
alter table public.achievements enable row level security;
create policy "authenticated users can read active achievements"
on public.achievements for select to authenticated using (is_active = true);
