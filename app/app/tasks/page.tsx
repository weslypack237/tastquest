"use client";
import { useEffect, useState, useCallback } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
type Task={id:string;title:string;status:string;priority:string;due_at:string|null};
export default function Tasks(){
  const sb=supabaseBrowser();
  const [tasks,setTasks]=useState<Task[]>([]),[title,setTitle]=useState(""),[prio,setPrio]=useState("medium"),[due,setDue]=useState("");
  const [filter,setFilter]=useState("open"),[loading,setLoading]=useState(true),[err,setErr]=useState("");
  const load=useCallback(async()=>{
    const {data,error}=await sb.from("tasks").select("id,title,status,priority,due_at").neq("status","archived").order("due_at",{nullsFirst:false});
    if(error) setErr("Couldn't load tasks. Try refreshing."); else setTasks(data??[]); setLoading(false);
  },[]);
  useEffect(()=>{load()},[load]);
  async function add(e:React.FormEvent){e.preventDefault(); if(!title.trim()) return;
    const {data:{user}}=await sb.auth.getUser();
    const {error}=await sb.from("tasks").insert({user_id:user!.id,title:title.trim(),priority:prio,due_at:due?new Date(due).toISOString():null});
    if(error) return setErr(error.message); setTitle("");setDue("");setErr("");load();}
  async function complete(t:Task){if(t.status==="completed")return; const {error}=await sb.rpc("complete_task",{p_task_id:t.id}); if(error) setErr(error.message); load();}
  async function del(id:string){await sb.from("tasks").delete().eq("id",id);load();}
  const now=Date.now();
  const shown=tasks.filter(t=>filter==="all"||(filter==="done"?t.status==="completed":filter==="overdue"?t.status!=="completed"&&t.due_at&&new Date(t.due_at).getTime()<now:t.status!=="completed"));
  return(<div>
    <h1 className="font-display text-4xl font-semibold mb-6">My Tasks</h1>
    <form onSubmit={add} className="card p-4 flex flex-wrap gap-3">
      <input className="input flex-1 min-w-[200px]" placeholder="What needs doing?" aria-label="Task title" value={title} onChange={e=>setTitle(e.target.value)}/>
      <select className="input w-auto" aria-label="Priority" value={prio} onChange={e=>setPrio(e.target.value)}>{["low","medium","high","urgent"].map(p=><option key={p}>{p}</option>)}</select>
      <input className="input w-auto" type="datetime-local" aria-label="Due" value={due} onChange={e=>setDue(e.target.value)}/>
      <button className="btn">Add task</button></form>
    {err&&<p className="text-sm text-brick mt-3" role="alert">{err}</p>}
    <div className="flex gap-2 my-5">{[["open","Open"],["overdue","Overdue"],["done","Completed"],["all","All"]].map(([k,l])=>
      <button key={k} onClick={()=>setFilter(k)} aria-pressed={filter===k} className={filter===k?"btn":"btn-ghost"}>{l}</button>)}</div>
    {loading?<div className="card h-24 animate-pulse"/>:shown.length===0?<div className="card p-10 text-center text-mute">Nothing here. Add a task above to get started.</div>:
    <ul className="grid gap-3">{shown.map(t=>(
      <li key={t.id} className="card px-5 py-4 flex items-center gap-4">
        <input type="checkbox" className="h-5 w-5 accent-black" checked={t.status==="completed"} onChange={()=>complete(t)} aria-label={`Complete ${t.title}`}/>
        <div className="flex-1"><p className={t.status==="completed"?"line-through text-mute":""}>{t.title}</p>
          <p className="font-mono text-xs text-mute">{t.priority}{t.due_at&&` · ${new Date(t.due_at).toLocaleString([], {dateStyle:"medium",timeStyle:"short"})}`}</p></div>
        <button onClick={()=>del(t.id)} className="text-sm text-mute hover:text-brick" aria-label={`Delete ${t.title}`}>Delete</button>
      </li>))}</ul>}
  </div>);
}
