import { supabaseBrowser } from "@/lib/supabase/client";

export type TaskRow = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_at: string | null;
  completed_at: string | null;
  created_at: string;
};

export const toast = (m: string) =>
  window.dispatchEvent(new CustomEvent("tq:toast", { detail: m }));

export const changed = () => window.dispatchEvent(new Event("tq:changed"));

export const COLS = "id,title,description,status,priority,due_at,completed_at,created_at";

export async function completeTask(t: TaskRow) {
  const { error } = await supabaseBrowser().rpc("complete_task", { p_task_id: t.id });
  if (error) toast("Couldn't complete task");
  else { toast("Task completed"); changed(); }
}

export async function deleteTask(t: TaskRow) {
  if (!confirm(`Delete "${t.title}"?`)) return;
  const { error } = await supabaseBrowser().from("tasks").delete().eq("id", t.id);
  if (error) toast("Couldn't delete task");
  else { toast("Task deleted"); changed(); }
}

export const editTask = (t: TaskRow) =>
  window.dispatchEvent(new CustomEvent("tq:edit", { detail: t }));

export const isOverdue = (t: TaskRow) =>
  t.status !== "completed" && !!t.due_at && new Date(t.due_at).getTime() < Date.now();

export const fmt = (d: string) =>
  new Date(d).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });