"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import TaskModal from "./TaskModel";

const Ic = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);
const ICON = {
  dash: "M3 3h7v7H3zM14 3h7v4h-7zM14 11h7v10h-7zM3 14h7v7H3z",
  tasks: "M4 5h4v4H4zM4 15h4v4H4zM12 7h8M12 17h8",
  cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  stat: "M4 20V4M4 20h16M8 16l4-5 3 3 5-7",
  doc: "M3 7h7l2 2h9v10H3z",
  set: "M12 15a3 3 0 100-6 3 3 0 000 6zM19 12a7 7 0 00-.1-1l2-1.5-2-3.4-2.4 1a7 7 0 00-1.7-1L14.5 3h-4l-.3 3.1a7 7 0 00-1.7 1l-2.4-1-2 3.4 2 1.5a7 7 0 000 2l-2 1.5 2 3.4 2.4-1a7 7 0 001.7 1l.3 3.1h4l.3-3.1a7 7 0 001.7-1l2.4 1 2-3.4-2-1.5c.1-.3.1-.7.1-1z",
  plus: "M12 5v14M5 12h14",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-5-5",
};
const NAV = [{ h: "/app", l: "Dashboard", i: ICON.dash }, { h: "/app/tasks", l: "My Tasks", i: ICON.tasks }];
const SOON = [["Calendar", ICON.cal], ["Statistics", ICON.stat], ["Documents", ICON.doc]];

export default function Shell({ name, children }: { name: string; children: React.ReactNode }) {
  const path = usePathname();
  const [msg, setMsg] = useState("");
  useEffect(() => {
    let t: any;
    const f = (e: Event) => { setMsg((e as CustomEvent<string>).detail); clearTimeout(t); t = setTimeout(() => setMsg(""), 2400); };
    window.addEventListener("tq:toast", f);
    return () => window.removeEventListener("tq:toast", f);
  }, []);
  const create = () => window.dispatchEvent(new Event("tq:create"));
  const on = (h: string) => (h === "/app" ? path === "/app" : path.startsWith(h));
  const initial = (name[0] ?? "?").toUpperCase();

  const Avatar = (
    <details className="relative">
      <summary className="list-none cursor-pointer h-11 w-11 rounded-full bg-[#202020] text-white grid place-items-center font-display font-semibold" aria-label="Account menu">{initial}</summary>
      <form action="/auth/signout" method="post" className="absolute right-0 mt-2 w-40 card p-2 z-40">
        <button className="w-full text-left text-sm rounded-2xl px-3 py-2.5 hover:bg-soft">Sign out</button>
      </form>
    </details>
  );

  return (
    <div className="mx-auto max-w-[1440px] p-3 lg:p-6 grid lg:grid-cols-[230px_1fr] gap-4 lg:gap-6">
      <aside className="hidden lg:flex card flex-col p-5 sticky top-6 h-[calc(100vh-3rem)] !bg-white/90">
        <span className="font-display text-xl font-bold px-3 mb-8">TaskQuest</span>
        <nav className="grid gap-1">
          {NAV.map(n => (
            <Link key={n.h} href={n.h} aria-current={on(n.h) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition ${on(n.h) ? "bg-[#202020] text-white" : "hover:bg-soft"}`}>
              <Ic d={n.i} />{n.l}
            </Link>
          ))}
          {SOON.map(([l, i]) => (
            <span key={l} className="flex items-center gap-3 px-4 py-2.5 text-sm text-mute/70 cursor-not-allowed">
              <Ic d={i} />{l}<span className="ml-auto font-mono text-[10px]">soon</span>
            </span>
          ))}
        </nav>
        <span className="mt-auto flex items-center gap-3 px-4 py-2.5 text-sm text-mute/70 cursor-not-allowed"><Ic d={ICON.set} />Settings</span>
      </aside>

      <div className="min-w-0 pb-24 lg:pb-0">
        <header className="flex items-center justify-between gap-3 mb-5">
          <div className="min-w-0">
            <span className="lg:hidden font-display font-bold text-lg block leading-none mb-1">TaskQuest</span>
            <h1 className="font-display text-2xl sm:text-4xl font-semibold truncate">Hi, {name}!</h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button onClick={create} className="btn hidden sm:inline-flex"><Ic d={ICON.plus} />Create</button>
            <Link href="/app/tasks" aria-label="Search tasks" className="h-11 w-11 rounded-full bg-white grid place-items-center hover:bg-soft"><Ic d={ICON.search} /></Link>
            {Avatar}
          </div>
        </header>
        <main key={path} className="page">{children}</main>
      </div>

      <nav className="lg:hidden fixed bottom-3 inset-x-3 z-30 card !bg-white/90 flex items-center justify-around px-2 py-1.5" aria-label="Primary">
        {NAV.map(n => (
          <Link key={n.h} href={n.h} aria-current={on(n.h) ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 min-w-[72px] min-h-[48px] justify-center rounded-2xl text-[11px] font-medium ${on(n.h) ? "text-ink" : "text-mute"}`}>
            <Ic d={n.i} />{n.l}
          </Link>
        ))}
        <button onClick={create} aria-label="Create task" className="btn !px-0 h-12 w-12 !min-h-0"><Ic d={ICON.plus} /></button>
      </nav>

      <TaskModal />
      {msg && <div role="status" className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] bg-[#202020] text-white text-sm rounded-full px-5 py-3 page">{msg}</div>}
    </div>
  );
}