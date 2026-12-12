"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export type TaskRow = {
  id: string; title: string; description: string | null; status: string;
  priority: string; due_at: string | null; completed_at: string | null; created_at: string;
};
export const toast = (m: string) => window.dispatchEvent(new CustomEvent("tq:toast", { detail: m }));
export const changed = () => window.dispatchEvent(new Event("tq:changed"));
const local = (iso: string | null) =>
  iso ? new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : "";

export default function TaskModal() {
  const sb = supabaseBrowser();
  const [open, setOpen] = useState(false), [id, setId] = useState<string | null>(null),
    [title, setTitle] = useState(""), [desc, setDesc] = useState(""), [prio, setPrio] = useState("medium"),
    [due, setDue] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);

  useEffect(() => {
    const c = () => { setId(null); setTitle(""); setDesc(""); setPrio("medium"); setDue(""); setErr(""); setOpen(true); };
    const e = (ev: Event) => {
      const t = (ev as CustomEvent<TaskRow>).detail;
      setId(t.id); setTitle(t.title); setDesc(t.description ?? ""); setPrio(t.priority); setDue(local(t.due_at)); setErr(""); setOpen(true);
    };
    const k = (ev: KeyboardEvent) => ev.key === "Escape" && setOpen(false);
    window.addEventListener("tq:create", c); window.addEventListener("tq:edit", e); window.addEventListener("keydown", k);
    return () => { window.removeEventListener("tq:create", c); window.removeEventListener("tq:edit", e); window.removeEventListener("keydown", k); };
  }, []);

  async function save(ev: React.FormEvent) {
    ev.preventDefault();
    if (!title.trim()) return setErr("Give the task a title.");
    setBusy(true);
    const row = { title: title.trim(), description: desc.trim() || null, priority: prio, due_at: due ? new Date(due).toISOString() : null };
    let error;
    if (id) ({ error } = await sb.from("tasks").update({ ...row, updated_at: new Date().toISOString() }).eq("id", id));
    else {
      const { data: { user } } = await sb.auth.getUser();
      ({ error } = await sb.from("tasks").insert({ ...row, user_id: user!.id }));
    }
    setBusy(false);
    if (error) return setErr("Couldn't save the task. " + error.message);
    toast(id ? "Task updated" : "Task created"); changed(); setOpen(false);
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/30 backdrop-blur-sm p-0 sm:p-4"
      onMouseDown={e => e.target === e.currentTarget && setOpen(false)}>
      <form onSubmit={save} role="dialog" aria-modal="true" aria-label={id ? "Edit task" : "New task"}
        className="page bg-white w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] p-6 max-h-[92vh] overflow-y-auto grid gap-4">
        <h2 className="font-display text-2xl font-semibold">{id ? "Edit task" : "New task"}</h2>
        <label className="grid gap-1.5 text-sm font-medium">Title
          <input autoFocus className="input" value={title} onChange={e => setTitle(e.target.value)} maxLength={200} /></label>
        <label className="grid gap-1.5 text-sm font-medium">Description
          <textarea className="input min-h-[80px]" value={desc} onChange={e => setDesc(e.target.value)} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1.5 text-sm font-medium">Priority
            <select className="input" value={prio} onChange={e => setPrio(e.target.value)}>
              {["low", "medium", "high", "urgent"].map(p => <option key={p}>{p}</option>)}</select></label>
          <label className="grid gap-1.5 text-sm font-medium">Due
            <input className="input" type="datetime-local" value={due} onChange={e => setDue(e.target.value)} /></label>
        </div>
        {err && <p className="text-sm text-brick" role="alert">{err}</p>}
        <div className="flex gap-3 justify-end">
          <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
          <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save task"}</button>
        </div>
      </form>
    </div>
  );
}