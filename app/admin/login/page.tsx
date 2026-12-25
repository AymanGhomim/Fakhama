import Link from "next/link";
import { redirect } from "next/navigation";
import { signInAdmin } from "../actions";
import { getAdminContext } from "../../../lib/admin-auth";

export const metadata = { title: "دخول الإدارة | فخامة" };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const params = await searchParams;
  const context = await getAdminContext();
  if (context.configured && context.user && context.isAdmin) redirect("/admin");
  const errorMessage = params.error === "not-admin" ? "الحساب مسجل، لكن لم يتم منحه صلاحية مدير بعد." : params.error === "credentials" ? "البريد أو كلمة المرور غير صحيحة." : "";
  return <main className="admin-login-shell" dir="rtl">
    <section className="admin-login-card">
      <Link className="admin-login-brand" href="/" aria-label="العودة إلى الموقع"><span>ف</span><strong>فخامة<small>لوحة إدارة الموقع</small></strong></Link>
      <div className="admin-login-heading"><span className="admin-eyebrow">مساحة آمنة</span><h1>تسجيل دخول المدير</h1><p>سجّل دخولك لإدارة محتوى الموقع وطلبات العملاء.</p></div>
      {!context.configured ? <div className="admin-setup-notice"><strong>إعداد Supabase مطلوب</strong><p>أضف NEXT_PUBLIC_SUPABASE_URL وNEXT_PUBLIC_SUPABASE_ANON_KEY إلى إعدادات البيئة، ثم نفّذ <code>supabase/schema.sql</code> في مشروع Supabase.</p></div> : <>
        {errorMessage && <p className="admin-alert admin-alert-error" role="alert">{errorMessage}</p>}
        <form action={signInAdmin} className="admin-login-form">
          <label>البريد الإلكتروني<input type="email" name="email" autoComplete="username" required maxLength={254} placeholder="admin@example.com" /></label>
          <label>كلمة المرور<input type="password" name="password" autoComplete="current-password" required maxLength={256} /></label>
          <button className="admin-primary-button" type="submit">دخول آمن <span aria-hidden="true">←</span></button>
        </form>
      </>}
      <Link className="admin-back-link" href="/">العودة للموقع</Link>
    </section>
    <p className="admin-login-caption">دهانات وديكورات فخامة · الرياض</p>
  </main>;
}
