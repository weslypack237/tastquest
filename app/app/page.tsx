"use client";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { COLS, completeTask, deleteTask, editTask, isOverdue, fmt, type TaskRow } from "@/lib/tasks";

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const monday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
const dayIdx = (iso: string | null, m: Date) => {
  if (!iso) return -1;
  const i = Math.floor((new Date(iso).getTime() - m.getTime()) / 864e5);
  return i >= 0 && i < 7 ? i : -1;
};
const monthKey = (d: Date) => d.getFullYear() * 12 + d.getMonth();

function Chart({ done, pending }: { done: number[]; pending: number[] }) {
  const [h, setH] = useState(-1);
  const W = 300, H = 130, max = Math.max(3, ...done, ...pending);
  const pts = (a: number[]) => a.map((v, i) => [10 + i * (W - 20) / 6, H - 12 - (v / max) * (H - 30)]);
  const path = (a: number[]) => pts(a).map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Weekly completed and pending tasks">
        {[0, 1, 2].map(i => <line key={i} x1="0" x2={W} y1={20 + i * 45} y2={20 + i * 45} stroke="#000" strokeOpacity=".06" />)}
        <path d={path(pending)} fill="none" stroke="#9a9a9a" strokeWidth="2" strokeLinecap="round" />
        <path d={path(done)} fill="none" stroke="#171717" strokeWidth="2.5" strokeLinecap="round" pathLength={1} style={{ strokeDasharray: 1, animation: "dr 1s ease-out" }} />
        {pts(done).map((p, i) => (
          <g key={i} onMouseEnter={() => setH(i)} onMouseLeave={() => setH(-1)} onClick={() => setH(i)}>
            <circle cx={p[0]} cy={p[1]} r="14" fill="transparent" />
            <circle cx={p[0]} cy={p[1]} r={h === i ? 4.5 : 2.5} fill="#171717" />
          </g>
        ))}
        <style>{"@keyframes dr{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}"}</style>
      </svg>
      <div className="flex justify-between font-mono text-xs text-mute px-1">
        {DAYS.map((d, i) => <span key={i} className={h === i ? "text-ink font-medium" : ""}>{d}</span>)}
      </div>
      <p className="text-xs text-mute mt-2 h-4" aria-live="polite">{h >= 0 ? `${done[h]} completed · ${pending[h]} due` : "Tap a point for details"}</p>
    </div>
  );
}

export default function Dashboard() {
  const sb = supabaseBrowser();
  const [tasks, setTasks] = useState<TaskRow[] | null>(null);
  const [g, setG] = useState<{ total_xp: number; current_streak: number } | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([
      sb.from("tasks").select(COLS).neq("status", "archived"),
      sb.from("gamification_profiles").select("total_xp,current_streak").single(),
    ]);
    if (a.error) return setErr("Couldn't load your tasks. Refresh to try again.");
    setErr(""); setTasks(a.data ?? []); setG(b.data);
  }, []);
  useEffect(() => { load(); window.addEventListener("tq:changed", load); return () => window.removeEventListener("tq:changed", load); }, [load]);

  if (err) return <div className="card p-8 text-brick" role="alert">{err}</div>;
  if (!tasks) return (
    <div className="grid gap-4">
      <div className="grid md:grid-cols-3 gap-4">{[0, 1, 2].map(i => <div key={i} className="sk h-60" />)}</div>
      <div className="sk h-56" />
    </div>
  );

  const m = monday(), done = Array(7).fill(0), pending = Array(7).fill(0);
  tasks.forEach(t => {
    const c = dayIdx(t.completed_at, m); if (c >= 0) done[c]++;
    if (t.status !== "completed") { const d = dayIdx(t.due_at, m); if (d >= 0) pending[d]++; }
  });
  const now = new Date(), cur = monthKey(now);
  const inMonth = (k: number) => tasks.filter(t => monthKey(new Date(t.due_at ?? t.created_at)) === k);
  const cm = inMonth(cur), pm = inMonth(cur - 1);
  const pct = (a: TaskRow[]) => a.length ? Math.round(a.filter(t => t.status === "completed").length / a.length * 100) : 0;
  const mp = pct(cm), delta = pm.length >= 3 ? mp - pct(pm) : null;
  const total = tasks.length, comp = tasks.filter(t => t.status === "completed").length,
    prog = tasks.filter(t => t.status === "in_progress").length, over = tasks.filter(isOverdue).length;
  const open = tasks.filter(t => t.status !== "completed").sort((a, b) => (a.due_at ?? "9").localeCompare(b.due_at ?? "9")).slice(0, 6);
  const xp = g?.total_xp ?? 0, level = Math.floor(xp / 100) + 1, R = 52, C = 2 * Math.PI * R;

  return (
    <div className="grid gap-4 lg:gap-5">
      <div className="grid md:grid-cols-2 xl:grid-cols-[1.05fr_1.2fr_1fr] gap-4 lg:gap-5">
        <section className="card-dark p-6" aria-label="Overall information">
          <h2 className="font-display text-xl font-semibold">Overall information</h2>
          <div className="flex items-end gap-4 mt-5">
            <p className="font-mono text-6xl leading-none">{total}</p>
            <p className="text-sm text-white/60 pb-1">tasks<br />in total</p>
          </div>
          <div className="h-1 rounded bg-white/15 mt-5"><div className="h-1 rounded bg-white transition-all duration-700" style={{ width: `${total ? comp / total * 100 : 0}%` }} /></div>
          <div className="grid grid-cols-3 gap-2.5 mt-6">
            {[["In progress", prog], ["Completed", comp], ["Overdue", over]].map(([l, v]) => (
              <div key={l as string} className="bg-white/90 text-ink rounded-2xl p-3 text-center">
                <p className="font-mono text-2xl">{v}</p><p className="text-[11px] text-mute">{l}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-6" aria-label="Weekly progress">
          <h2 className="font-display text-xl font-semibold">Weekly progress</h2>
          <p className="flex gap-4 text-xs text-mute my-3">
            <span><i className="inline-block w-2 h-2 rounded-full bg-ink mr-1.5" />Completed</span>
            <span><i className="inline-block w-2 h-2 rounded-full bg-[#9a9a9a] mr-1.5" />Pending</span>
          </p>
          <Chart done={done} pending={pending} />
        </section>

        <section className="card p-6 md:col-span-2 xl:col-span-1" aria-label="Month progress">
          <h2 className="font-display text-xl font-semibold">Month progress</h2>
          <p className="text-xs font-medium mt-1">{delta === null ? "Not enough history to compare yet" : `${delta >= 0 ? "+" : ""}${delta}% compared to last month`}</p>
          <div className="flex items-center gap-5 mt-4">
            <svg viewBox="0 0 120 120" className="w-32 h-32 -rotate-90 shrink-0" role="img" aria-label={`${mp}% of this month's tasks completed`}>
              <circle cx="60" cy="60" r={R} fill="none" stroke="#000" strokeOpacity=".08" strokeWidth="9" />
              <circle cx="60" cy="60" r={R} fill="none" stroke="#171717" strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - mp / 100)} style={{ transition: "stroke-dashoffset .9s ease" }} />
              <text x="60" y="66" textAnchor="middle" className="font-mono" fontSize="20" fill="#171717" transform="rotate(90 60 60)">{mp}%</text>
            </svg>
            <ul className="text-sm grid gap-1.5">
              <li><span className="font-mono">{cm.filter(t => t.status === "completed").length}</span> completed</li>
              <li><span className="font-mono">{cm.filter(t => t.status !== "completed").length}</span> remaining</li>
              <li className="text-mute pt-1">Level <span className="font-mono">{level}</span> · <span className="font-mono">{xp}</span> XP</li>
              <li className="text-mute">Streak <span className="font-mono">{g?.current_streak ?? 0}</span> days</li>
            </ul>
          </div>
          <div className="h-1.5 bg-black/10 rounded mt-4" title="Progress to next level"><div className="h-1.5 bg-ink rounded transition-all duration-700" style={{ width: `${xp % 100}%` }} /></div>
          <p className="font-mono text-[11px] text-mute mt-1.5">{100 - (xp % 100)} XP to level {level + 1}</p>
        </section>
      </div>

      <section aria-label="Tasks in progress">
        <h2 className="font-display text-xl font-semibold mb-3">Tasks in process ({open.length})</h2>
        <div className="flex lg:grid lg:grid-cols-3 xl:grid-cols-4 gap-4 overflow-x-auto snap-x pb-2 -mx-3 px-3 lg:mx-0 lg:px-0 lg:overflow-visible">
          {open.map(t => (
            <article key={t.id} className="card p-5 min-w-[78%] sm:min-w-[45%] lg:min-w-0 snap-start flex flex-col gap-3 hover:-translate-y-0.5 transition-transform">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] rounded-full bg-soft px-2.5 py-1">{t.priority}</span>
                <div className="flex gap-1">
                  <button onClick={() => editTask(t)} className="text-xs px-2.5 min-h-[36px] rounded-full hover:bg-soft" aria-label={`Edit ${t.title}`}>Edit</button>
                  <button onClick={() => deleteTask(t)} className="text-xs px-2.5 min-h-[36px] rounded-full text-brick hover:bg-soft" aria-label={`Delete ${t.title}`}>Delete</button>
                </div>
              </div>
              <h3 className="font-display text-lg font-semibold leading-snug">{t.title}</h3>
              {t.description && <p className="text-sm text-mute line-clamp-2">{t.description}</p>}
              <div className="mt-auto flex items-end justify-between gap-2">
                <p className={`font-mono text-xs ${isOverdue(t) ? "text-brick" : "text-mute"}`}>{t.due_at ? fmt(t.due_at) : "No due date"}<br />{t.status.replace("_", " ")}</p>
                <button onClick={() => completeTask(t)} aria-label={`Complete ${t.title}`} className="h-11 w-11 rounded-full bg-[#202020] text-white grid place-items-center active:scale-95">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
                </button>
              </div>
            </article>
          ))}
          <button onClick={() => window.dispatchEvent(new Event("tq:create"))}
            className="min-w-[60%] sm:min-w-[30%] lg:min-w-0 min-h-[180px] snap-start rounded-[28px] border-2 border-dashed border-black/25 text-sm font-medium grid place-items-center hover:bg-white/50 transition">+ Add task</button>
        </div>
      </section>
    </div>
  );
}