import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import Shell from "@/components/Shell";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login");
  const { data: p } = await sb.from("profiles").select("display_name").eq("id", user.id).single();
  return <Shell name={p?.display_name ?? user.email?.split("@")[0] ?? "there"}>{children}</Shell>;
}