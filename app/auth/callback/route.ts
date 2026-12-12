import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
export async function GET(req:Request){
  const u=new URL(req.url); const code=u.searchParams.get("code");
  const next=u.searchParams.get("next"); const dest=next&&next.startsWith("/")&&!next.startsWith("//")?next:"/app";
  if(code){const {error}=await supabaseServer().auth.exchangeCodeForSession(code); if(!error) return NextResponse.redirect(new URL(dest,u.origin));}
  return NextResponse.redirect(new URL("/login?error=callback",u.origin));
}
