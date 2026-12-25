import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminApiClient } from "../../../../lib/admin-auth";
import { isAdminResource, resourceSchemas } from "../../../../lib/admin-validation";

type RouteContext = { params: Promise<{ resource: string }> };
function authFailure(error: string) {
  const status = error === "setup" ? 503 : error === "unauthorized" ? 401 : 403;
  return NextResponse.json({ error: error === "setup" ? "Supabase غير مهيأ بعد." : "غير مصرح." }, { status });
}
function refreshContent() { revalidatePath("/"); revalidatePath("/service/[slug]", "page"); revalidatePath("/articles/[slug]", "page"); }

export async function GET(_request: Request, { params }: RouteContext) {
  const { resource } = await params;
  if (!isAdminResource(resource)) return NextResponse.json({ error: "قسم غير معروف." }, { status: 404 });
  const auth = await getAdminApiClient();
  if (!("supabase" in auth)) return authFailure(auth.error);
  const db: any = auth.supabase;
  let query = db.from(resource).select("*").order("created_at", { ascending: false }).limit(100);
  if (resource !== "contact_requests") query = db.from(resource).select("*").order("sort_order", { ascending: true }).limit(100);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "تعذر تحميل البيانات." }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST(request: Request, { params }: RouteContext) {
  const { resource } = await params;
  if (!isAdminResource(resource) || resource === "contact_requests") return NextResponse.json({ error: "إنشاء هذا النوع غير متاح." }, { status: 404 });
  const auth = await getAdminApiClient();
  if (!("supabase" in auth)) return authFailure(auth.error);
  const input = await request.json().catch(() => null);
  const parsed = resourceSchemas[resource].safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: "راجع الحقول المطلوبة.", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
  const db: any = auth.supabase;
  const { data, error } = await db.from(resource).insert(parsed.data).select().single();
  if (error) return NextResponse.json({ error: error.code === "23505" ? "الرابط المختصر مستخدم بالفعل." : "تعذر حفظ العنصر." }, { status: error.code === "23505" ? 409 : 500 });
  refreshContent();
  return NextResponse.json({ data }, { status: 201 });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { resource } = await params;
  if (!isAdminResource(resource)) return NextResponse.json({ error: "قسم غير معروف." }, { status: 404 });
  const auth = await getAdminApiClient();
  if (!("supabase" in auth)) return authFailure(auth.error);
  const input = await request.json().catch(() => null);
  const id = typeof input?.id === "string" ? input.id : "";
  if (!id) return NextResponse.json({ error: "معرف العنصر مطلوب." }, { status: 400 });
  if (resource === "contact_requests") {
    if (!["new","contacted","in_progress","closed"].includes(input?.status)) return NextResponse.json({ error: "حالة الطلب غير صحيحة." }, { status: 400 });
    const db: any = auth.supabase;
    const { data, error } = await db.from(resource).update({ status: input.status }).eq("id", id).select().single();
    if (error) return NextResponse.json({ error: "تعذر تحديث الطلب." }, { status: 500 });
    return NextResponse.json({ data });
  }
  const parsed = resourceSchemas[resource].safeParse(input?.data);
  if (!parsed.success) return NextResponse.json({ error: "راجع الحقول المطلوبة.", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
  const db: any = auth.supabase;
  const { data, error } = await db.from(resource).update({ ...parsed.data, updated_at: new Date().toISOString() }).eq("id", id).select().single();
  if (error) return NextResponse.json({ error: error.code === "23505" ? "الرابط المختصر مستخدم بالفعل." : "تعذر تحديث العنصر." }, { status: error.code === "23505" ? 409 : 500 });
  refreshContent();
  return NextResponse.json({ data });
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const { resource } = await params;
  if (!isAdminResource(resource) || resource === "contact_requests") return NextResponse.json({ error: "حذف هذا النوع غير متاح." }, { status: 404 });
  const auth = await getAdminApiClient();
  if (!("supabase" in auth)) return authFailure(auth.error);
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "معرف العنصر مطلوب." }, { status: 400 });
  const db: any = auth.supabase;
  const { error } = await db.from(resource).delete().eq("id", id);
  if (error) return NextResponse.json({ error: "تعذر حذف العنصر." }, { status: 500 });
  refreshContent();
  return NextResponse.json({ success: true });
}
