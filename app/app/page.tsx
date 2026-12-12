import { supabaseServer } from "@/lib/supabase/server";
export default async function Dashboard(){
  const sb=supabaseServer(); const {data:{user}}=await sb.auth.getUser();
  const [{data:p},{data:g},{count:done},{count:open}]=await Promise.all([
    sb.from("profiles").select("display_name").eq("id",user!.id).single(),
    sb.from("gamification_profiles").select("total_xp,current_streak").eq("user_id",user!.id).single(),
    sb.from("tasks").select("id",{count:"exact",head:true}).eq("status","completed"),
    sb.from("tasks").select("id",{count:"exact",head:true}).in("status",["todo","in_progress"])]);
  const xp=g?.total_xp??0, level=Math.floor(xp/100)+1;
  return(<div>
    <h1 className="font-display text-4xl font-semibold mb-6">Hi, {p?.display_name??"there"}!</h1>
    <div className="grid sm:grid-cols-3 gap-4">
      <div className="card-dark p-6"><p className="text-sm text-white/60">Completed</p><p className="font-mono text-5xl mt-2">{done??0}</p></div>
      <div className="card p-6"><p className="text-sm text-mute">Open tasks</p><p className="font-mono text-5xl mt-2">{open??0}</p></div>
      <div className="card p-6"><p className="text-sm text-mute">Level {level}</p><p className="font-mono text-3xl mt-3">{xp} XP</p>
        <div className="h-1.5 bg-soft rounded mt-4"><div className="h-1.5 bg-ink rounded" style={{width:`${xp%100}%`}}/></div></div>
    </div></div>);
}
