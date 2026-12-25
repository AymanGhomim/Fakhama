import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabasePublicClient } from "../../../lib/supabase/public";

const requestSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(30).regex(/^[+\d\s()-]+$/),
  service: z.string().trim().min(2).max(120),
  message: z.string().trim().max(3000).default(""),
  website: z.string().max(0).optional(),
});

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: "الطلب غير صالح." }, { status: 403 });
  const supabase = createSupabasePublicClient();
  if (!supabase) return NextResponse.json({ error: "استقبال الطلبات غير مهيأ حاليًا." }, { status: 503 });
  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "راجع الاسم ورقم الهاتف والخدمة." }, { status: 400 });
  if (parsed.data.website) return NextResponse.json({ success: true }, { status: 201 });
  const { website: _website, ...lead } = parsed.data;
  const { error } = await supabase.from("contact_requests").insert(lead);
  if (error) return NextResponse.json({ error: "تعذر تسجيل الطلب. حاول التواصل عبر واتساب." }, { status: 500 });
  return NextResponse.json({ success: true }, { status: 201 });
}
