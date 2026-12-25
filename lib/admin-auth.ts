import { redirect } from "next/navigation";
import { createSupabaseServerClient, isSupabaseConfigured } from "./supabase/server";

export async function requireAdmin() {
  if (!isSupabaseConfigured()) throw new Error("Supabase is not configured.");
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/admin/login");
  const { data: profile, error: profileError } = await supabase
    .from("admin_profiles").select("is_admin").eq("user_id", user.id).maybeSingle();
  if (profileError || !profile?.is_admin) redirect("/admin/login?error=not-admin");
  return { supabase, user };
}

export async function getAdminContext() {
  if (!isSupabaseConfigured()) return { configured: false as const };
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { configured: true as const, user: null, isAdmin: false };
  const { data: profile } = await supabase.from("admin_profiles").select("is_admin").eq("user_id", user.id).maybeSingle();
  return { configured: true as const, user, isAdmin: Boolean(profile?.is_admin) };
}

export async function getAdminApiClient() {
  if (!isSupabaseConfigured()) return { error: "setup" as const };
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "unauthorized" as const };
  const { data: profile, error } = await supabase.from("admin_profiles").select("is_admin").eq("user_id", user.id).maybeSingle();
  if (error || !profile?.is_admin) return { error: "forbidden" as const };
  return { supabase, user };
}
