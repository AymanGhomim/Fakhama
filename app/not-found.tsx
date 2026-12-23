import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found-page" dir="rtl">
      <div className="not-found-glow not-found-glow-one" aria-hidden="true" />
      <div className="not-found-glow not-found-glow-two" aria-hidden="true" />
      <section className="not-found-card" aria-labelledby="notFoundTitle">
        <Link className="not-found-brand" href="/" aria-label="فخامة - الصفحة الرئيسية">
          <span className="not-found-brand-mark" aria-hidden="true">ف</span>
          <span>فخامة<small>دهانات وديكورات الرياض</small></span>
        </Link>

        <div className="not-found-art" aria-hidden="true">
          <span className="not-found-number">404</span>
          <svg className="not-found-house" viewBox="0 0 180 160" fill="none">
            <path d="m25 76 65-54 65 54v65H25V76Z" />
            <path d="M70 141V94h40v47M43 75h94" />
            <path d="m137 32 14-11M39 44 29 34" />
            <circle cx="91" cy="72" r="5" />
          </svg>
          <span className="not-found-spark not-found-spark-one">✦</span>
          <span className="not-found-spark not-found-spark-two">✧</span>
        </div>

        <p className="not-found-eyebrow">يبدو أننا في المكان الخطأ</p>
        <h1 id="notFoundTitle">الصفحة دي مش موجودة</h1>
        <p className="not-found-description">يمكن الرابط اتغيّر أو الصفحة اتحذفت. ارجع للرئيسية أو اختار الخدمة اللي بتدور عليها.</p>

        <div className="not-found-actions">
          <Link className="btn btn-gold btn-lg" href="/">العودة للرئيسية</Link>
          <Link className="not-found-secondary" href="/#services">استعراض الخدمات <span aria-hidden="true">←</span></Link>
        </div>

        <div className="not-found-help">
          <span className="not-found-help-dot" aria-hidden="true" />
          محتاج مساعدة؟
          <a href="https://wa.me/967737446671" target="_blank" rel="noopener noreferrer">كلمنا على واتساب</a>
        </div>
      </section>
      <span className="not-found-copyright">دهانات وديكورات فخامة · الرياض</span>
    </main>
  );
}
