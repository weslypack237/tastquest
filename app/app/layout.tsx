import Link from "next/link";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
export default async function Shell({children}:{children:React.ReactNode}){
  const sb=supabaseServer(); const {data:{user}}=await sb.auth.getUser(); if(!user) redirect("/login");
  const {data:p}=await sb.from("profiles").select("display_name").eq("id",user.id).single();
  const nav=[["/app","Dashboard"],["/app/tasks","My Tasks"]];
  return(
  <div className="mx-auto max-w-[1400px] p-3 sm:p-6 grid lg:grid-cols-[240px_1fr] gap-4 lg:gap-6">
    <aside className="card p-5 lg:min-h-[calc(100vh-3rem)] flex lg:flex-col gap-4 items-center lg:items-stretch justify-between">
      <span className="font-display text-xl font-bold lg:mb-8">TaskQuest</span>
      <nav className="flex lg:flex-col gap-1 flex-1">{nav.map(([h,l])=><Link key={h} href={h} className="rounded-full px-4 py-2.5 text-sm font-medium hover:bg-soft">{l}</Link>)}</nav>
      <form action="/auth/signout" method="post"><button className="btn-ghost w-full">Sign out</button></form>
    </aside>
    <div data-name={p?.display_name}>{children}</div>
  </div>);
}
