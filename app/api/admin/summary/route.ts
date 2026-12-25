import { NextResponse } from "next/server";
import { getAdminApiClient } from "../../../../lib/admin-auth";

export async function GET() {
  const auth = await getAdminApiClient();
  if ("error" in auth) return NextResponse.json({ error: "غير مصرح." }, { status: auth.error === "setup" ? 503 : 401 });
  const tables = ["services","projects","articles","testimonials","faqs","contact_requests"] as const;
  const results = await Promise.all(tables.map((table) => auth.supabase.from(table).select("id", { count: "exact", head: true })));
  const recent = await auth.supabase.from("contact_requests").select("id,name,phone,service,status,created_at").order("created_at", { ascending: false }).limit(5);
  if (results.some((result) => result.error) || recent.error) return NextResponse.json({ error: "تعذر تحميل الملخص. تأكد من تشغيل schema.sql." }, { status: 500 });
  return NextResponse.json({ counts: Object.fromEntries(tables.map((table, index) => [table, results[index].count ?? 0])), recent: recent.data ?? [] });
}
