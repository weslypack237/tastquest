-- Server-validated, idempotent XP award on task completion.
create or replace function public.complete_task(p_task_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare t public.tasks; pts int;
begin
  select * into t from public.tasks where id = p_task_id and user_id = auth.uid();
  if not found then raise exception 'task not found'; end if;
  update public.tasks set status='completed', completed_at=coalesce(completed_at, now()), updated_at=now() where id=t.id;
  pts := case when t.priority in ('high','urgent') then 15 else 10 end;
  insert into public.xp_events(user_id,event_key,event_type,points,metadata)
  values (auth.uid(),'task_complete:'||t.id,'task_complete',pts,jsonb_build_object('task_id',t.id))
  on conflict (user_id,event_key) do nothing;
  if found then
    update public.gamification_profiles set total_xp=total_xp+pts, updated_at=now() where user_id=auth.uid();
  end if;
end $$;
revoke all on function public.complete_task(uuid) from public, anon;
grant execute on function public.complete_task(uuid) to authenticated;
