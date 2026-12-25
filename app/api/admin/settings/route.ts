import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminApiClient } from "../../../../lib/admin-auth";
import { defaultCmsSettings } from "../../../../lib/cms";
import { validateSettings } from "../../../../lib/admin-validation";

export async function GET() {
  const auth = await getAdminApiClient();
  if ("error" in auth) return NextResponse.json({ error: "الإعدادات غير جاهزة أو غير مصرح." }, { status: auth.error === "setup" ? 503 : 401 });
  const { data, error } = await auth.supabase.from("site_settings").select("settings").eq("id", 1).maybeSingle();
  if (error) return NextResponse.json({ error: "تعذر تحميل الإعدادات. تأكد من تشغيل schema.sql." }, { status: 500 });
  return NextResponse.json({ data: { ...defaultCmsSettings, ...(data?.settings ?? {}) } });
}

export async function PUT(request: Request) {
  const auth = await getAdminApiClient();
  if ("error" in auth) return NextResponse.json({ error: "غير مصرح." }, { status: auth.error === "setup" ? 503 : 401 });
  const input = await request.json().catch(() => null);
  const parsed = validateSettings(input);
  if (!parsed.success) return NextResponse.json({ error: "راجع بيانات الإعدادات." }, { status: 400 });
  const { error } = await auth.supabase.from("site_settings").upsert({ id: 1, settings: parsed.data, updated_at: new Date().toISOString() });
  if (error) return NextResponse.json({ error: "تعذر حفظ الإعدادات." }, { status: 500 });
  revalidatePath("/", "layout");
  return NextResponse.json({ success: true, data: parsed.data });
}
