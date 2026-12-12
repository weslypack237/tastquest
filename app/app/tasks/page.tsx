"use client";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { COLS, completeTask, deleteTask, editTask, isOverdue, fmt, type TaskRow } from "@/lib/tasks";

const FILTERS = [["open", "Open"], ["overdue", "Overdue"], ["done", "Completed"], ["all", "All"]];

export default function Tasks() {
  const sb = supabaseBrowser();
  const [tasks, setTasks] = useState<TaskRow[] | null>(null), [q, setQ] = useState(""), [f, setF] = useState("open"), [err, setErr] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await sb.from("tasks").select(COLS).neq("status", "archived").order("due_at", { nullsFirst: false });
    if (error) setErr("Couldn't load tasks. Refresh to try again.");
    else { setErr(""); setTasks(data ?? []); }
  }, []);
  useEffect(() => { load(); window.addEventListener("tq:changed", load); return () => window.removeEventListener("tq:changed", load); }, [load]);

  const shown = (tasks ?? []).filter(t =>
    (f === "all" || (f === "done" ? t.status === "completed" : f === "overdue" ? isOverdue(t) : t.status !== "completed")) &&
    t.title.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="grid gap-4">
      <div className="card p-4 flex flex-col sm:flex-row gap-3 sm:items-center">
        <input className="input flex-1" type="search" placeholder="Search tasks" aria-label="Search tasks" value={q} onChange={e => setQ(e.target.value)} />
        <div className="flex gap-2 overflow-x-auto">
          {FILTERS.map(([k, l]) => (
            <button key={k} onClick={() => setF(k)} aria-pressed={f === k} className={`${f === k ? "btn" : "btn-ghost"} shrink-0`}>{l}</button>
          ))}
        </div>
      </div>
      {err && <p className="text-sm text-brick" role="alert">{err}</p>}
      {!tasks && !err ? (
        <div className="grid gap-3">{[0, 1, 2].map(i => <div key={i} className="sk h-20" />)}</div>
      ) : shown.length === 0 && tasks ? (
        <div className="card p-10 text-center text-mute">{q ? "No tasks match your search." : "Nothing here yet. Use Create to add a task."}</div>
      ) : (
        <ul className="grid gap-3">
          {shown.map(t => (
            <li key={t.id} className="card px-4 sm:px-5 py-4 flex items-center gap-3 sm:gap-4">
              <input type="checkbox" className="h-6 w-6 accent-black shrink-0" checked={t.status === "completed"} disabled={t.status === "completed"} onChange={() => completeTask(t)} aria-label={`Complete ${t.title}`} />
              <div className="flex-1 min-w-0">
                <p className={`truncate ${t.status === "completed" ? "line-through text-mute" : ""}`}>{t.title}</p>
                <p className={`font-mono text-xs ${isOverdue(t) ? "text-brick" : "text-mute"}`}>{t.priority}{t.due_at && ` · ${fmt(t.due_at)}`}</p>
              </div>
              <button onClick={() => editTask(t)} className="text-sm px-3 min-h-[44px] rounded-full hover:bg-soft">Edit</button>
              <button onClick={() => deleteTask(t)} className="text-sm px-3 min-h-[44px] rounded-full text-brick hover:bg-soft">Delete</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}