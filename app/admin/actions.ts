"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient, isSupabaseConfigured } from "../../lib/supabase/server";

export async function signInAdmin(formData: FormData) {
  if (!isSupabaseConfigured()) redirect("/admin/login?error=setup");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password || email.length > 254 || password.length > 256) redirect("/admin/login?error=credentials");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) redirect("/admin/login?error=credentials");
  const { data: profile } = await supabase.from("admin_profiles").select("is_admin").eq("user_id", data.user.id).maybeSingle();
  if (!profile?.is_admin) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=not-admin");
  }
  revalidatePath("/admin", "layout");
  redirect("/admin");
}

export async function signOutAdmin() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}
