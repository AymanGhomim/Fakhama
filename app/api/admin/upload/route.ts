import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getAdminApiClient } from "../../../../lib/admin-auth";

const allowedTypes = new Set(["image/jpeg","image/png","image/webp","image/avif"]);
export async function POST(request: Request) {
  const auth = await getAdminApiClient();
  if (!("supabase" in auth)) return NextResponse.json({ error: "غير مصرح." }, { status: auth.error === "setup" ? 503 : 401 });
  const supabase = auth.supabase!;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "اختار صورة للرفع." }, { status: 400 });
  if (!allowedTypes.has(file.type) || file.size > 6 * 1024 * 1024) return NextResponse.json({ error: "الصورة لازم تكون JPG أو PNG أو WebP أو AVIF وبحجم أقل من 6 ميجابايت." }, { status: 400 });
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  const validSignature = file.type === "image/jpeg" ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    : file.type === "image/png" ? ascii(0, 8) === "\x89PNG\r\n\x1a\n"
    : file.type === "image/webp" ? ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP"
    : file.type === "image/avif" ? ascii(4, 12) === "ftypavif" || ascii(4, 12) === "ftypavis" : false;
  if (!validSignature) return NextResponse.json({ error: "محتوى الملف لا يطابق نوع الصورة." }, { status: 400 });
  const extensions = { "image/jpeg":"jpg", "image/png":"png", "image/webp":"webp", "image/avif":"avif" } as const;
  const extension = extensions[file.type as keyof typeof extensions];
  const path = `${new Date().toISOString().slice(0,10)}/${randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from("site-media").upload(path, file, { contentType: file.type, upsert: false });
  if (error) return NextResponse.json({ error: "تعذر رفع الصورة. تأكد من إعداد bucket site-media." }, { status: 500 });
  const { data } = supabase.storage.from("site-media").getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl });
}
