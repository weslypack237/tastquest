"use client";
import { useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/client";
type Mode="login"|"signup"|"forgot";
const G=process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH==="true", A=process.env.NEXT_PUBLIC_ENABLE_APPLE_AUTH==="true";
const origin=()=>process.env.NEXT_PUBLIC_SITE_URL||window.location.origin;
export default function AuthForm({mode}:{mode:Mode}){
  const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[name,setName]=useState("");
  const [busy,setBusy]=useState(false),[err,setErr]=useState(""),[note,setNote]=useState("");
  const sb=supabaseBrowser();
  async function submit(e:React.FormEvent){
    e.preventDefault();setErr("");setNote("");
    if(!/^\S+@\S+\.\S+$/.test(email)) return setErr("Enter a valid email address.");
    if(mode!=="forgot"&&password.length<8) return setErr("Password must be at least 8 characters.");
    setBusy(true);
    if(mode==="signup"){
      const {data,error}=await sb.auth.signUp({email,password,options:{data:{display_name:name||undefined},emailRedirectTo:`${origin()}/auth/callback`}});
      if(error) setErr(error.message); else if(data.session) location.href="/app"; else setNote("Check your inbox and confirm your email to finish signing up.");
    } else if(mode==="login"){
      const {error}=await sb.auth.signInWithPassword({email,password});
      if(error) setErr(error.message==="Invalid login credentials"?"That email and password don't match.":error.message); else location.href="/app";
    } else {
      const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:`${origin()}/auth/callback?next=/app`});
      if(error) setErr(error.message); else setNote("If that email has an account, a reset link is on its way.");
    }
    setBusy(false);
  }
  async function oauth(provider:"google"|"apple"){
    setErr("");
    const {error}=await sb.auth.signInWithOAuth({provider,options:{redirectTo:`${origin()}/auth/callback`}});
    if(error) setErr(`${provider==="google"?"Google":"Apple"} sign-in isn't available yet. ${error.message}`);
  }
  const title={login:"Welcome back",signup:"Create your account",forgot:"Reset your password"}[mode];
  return(
    <main className="min-h-screen grid place-items-center p-5">
      <div className="card w-full max-w-md p-8 sm:p-10">
        <Link href="/" className="font-display text-xl font-bold">TaskQuest</Link>
        <h1 className="font-display text-3xl font-semibold mt-8 mb-6">{title}</h1>
        {mode!=="forgot"&&(G||A)&&<div className="grid gap-3 mb-6">
          {G&&<button type="button" onClick={()=>oauth("google")} className="btn-ghost w-full">Continue with Google</button>}
          {A&&<button type="button" onClick={()=>oauth("apple")} className="btn w-full">Continue with Apple</button>}
          <p className="text-center text-xs text-mute">or use your email</p></div>}
        <form onSubmit={submit} className="grid gap-4" noValidate>
          {mode==="signup"&&<label className="grid gap-1.5 text-sm font-medium">Display name<input className="input" value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label>}
          <label className="grid gap-1.5 text-sm font-medium">Email<input className="input" type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required/></label>
          {mode!=="forgot"&&<label className="grid gap-1.5 text-sm font-medium">Password<input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="signup"?"new-password":"current-password"} required/></label>}
          <div aria-live="polite">{err&&<p className="text-sm text-brick">{err}</p>}{note&&<p className="text-sm text-sage">{note}</p>}</div>
          <button className="btn" disabled={busy}>{busy?"Working…":mode==="signup"?"Create account":mode==="login"?"Sign in":"Send reset link"}</button>
        </form>
        <div className="mt-6 text-sm text-mute flex justify-between">
          {mode==="login"&&<><Link href="/forgot-password" className="underline">Forgot password?</Link><Link href="/signup" className="underline">Create account</Link></>}
          {mode==="signup"&&<Link href="/login" className="underline">Already have an account? Sign in</Link>}
          {mode==="forgot"&&<Link href="/login" className="underline">Back to sign in</Link>}
        </div>
      </div>
    </main>);
}
