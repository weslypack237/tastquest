import Link from "next/link";
export default function Welcome(){
  return(
  <main className="mx-auto max-w-6xl p-5 sm:p-8">
    <header className="flex items-center justify-between py-4">
      <span className="font-display text-xl font-bold">TaskQuest</span>
      <nav className="flex gap-3"><Link href="/login" className="btn-ghost">Sign in</Link><Link href="/signup" className="btn">Get started</Link></nav>
    </header>
    <section className="grid lg:grid-cols-[1.1fr_1fr] gap-10 items-center mt-10 lg:mt-20">
      <div>
        <h1 className="font-display font-bold text-5xl sm:text-7xl leading-[0.95] tracking-tight">Finish the day,<br/>not the list.</h1>
        <p className="mt-6 max-w-md text-mute text-lg">A quiet to-do list with reminders that actually arrive, focus sessions, and XP that only ever goes up.</p>
        <div className="mt-8 flex gap-3"><Link href="/signup" className="btn">Create free account</Link><Link href="/login" className="btn-ghost">I have an account</Link></div>
      </div>
      <div className="relative h-[380px]" aria-hidden>
        <div className="card-dark absolute left-0 top-4 w-64 p-6 -rotate-3"><p className="text-sm text-white/60">Done all time</p><p className="font-mono text-6xl mt-2">43</p><div className="h-1 bg-white/15 rounded mt-5"><div className="h-1 w-2/3 bg-white rounded"/></div></div>
        <div className="card absolute right-0 top-0 w-60 p-6 rotate-2"><p className="font-display font-semibold">Today</p><ul className="mt-3 space-y-2 text-sm"><li className="line-through text-mute">Read two chapters</li><li>Send invoice</li><li>Book dentist</li></ul></div>
        <div className="card absolute right-6 bottom-0 w-64 p-6 -rotate-1"><p className="text-sm text-mute">Level 4</p><p className="font-mono text-2xl">340 / 500 XP</p></div>
      </div>
    </section>
  </main>);
}
