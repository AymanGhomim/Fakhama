/* المحتوى الثابت (الخدمات والأسئلة) يُعرض من الخادم لتقليل تغيّر التخطيط. */
const faqList = document.getElementById("faqList");
const colorPreview = document.getElementById("colorPreview");
const selectedColorName = document.getElementById("selectedColorName");
document.querySelectorAll(".color-swatch").forEach(swatch => {
  swatch.addEventListener("click", () => {
    document.querySelectorAll(".color-swatch").forEach(button => button.setAttribute("aria-pressed", "false"));
    swatch.setAttribute("aria-pressed", "true");
    colorPreview.style.setProperty("--preview-color", swatch.dataset.color);
    selectedColorName.textContent = swatch.dataset.colorName;
  });
});

faqList.querySelectorAll(".faq-item").forEach(item => {
  const btn = item.querySelector(".faq-q");
  const ans = item.querySelector(".faq-a");
  btn.addEventListener("click", () => {
    const isOpen = item.classList.contains("open");
    faqList.querySelectorAll(".faq-item.open").forEach(o => {
      o.classList.remove("open");
      o.querySelector(".faq-a").style.maxHeight = null;
      o.querySelector(".faq-q").setAttribute("aria-expanded","false");
    });
    if (!isOpen) {
      item.classList.add("open");
      ans.style.maxHeight = ans.scrollHeight + "px";
      btn.setAttribute("aria-expanded","true");
    }
  });
});

/* ===== الهيدر عند التمرير ===== */
const header = document.getElementById("header");
addEventListener("scroll", () => header.classList.toggle("scrolled", scrollY > 40), {passive:true});
header.classList.toggle("scrolled", scrollY > 40);

/* ===== قائمة الموبايل ===== */
const nav = document.getElementById("nav");
const toggle = document.getElementById("navToggle");
toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  toggle.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", open);
  toggle.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
});
nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
  nav.classList.remove("open"); toggle.classList.remove("open");
}));

/* ===== فلترة المعرض ===== */
document.getElementById("filterBar").addEventListener("click", e => {
  const btn = e.target.closest(".filter-btn");
  if (!btn) return;
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  const f = btn.dataset.filter;
  document.querySelectorAll(".gallery-item").forEach(item => {
    item.classList.toggle("hidden", f !== "all" && item.dataset.cat !== f);
  });
});

/* ===== سلايدر قبل / بعد ===== */
const range = document.getElementById("baRange");
const before = document.getElementById("baBefore");
const handle = document.getElementById("baHandle");
range.addEventListener("input", () => {
  before.style.width = range.value + "%";
  handle.style.right = range.value + "%";
});

/* ===== عدّادات الإحصائيات ===== */
const counters = document.querySelectorAll("[data-count]");
const countObs = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target, target = +el.dataset.count, dur = 1400, t0 = performance.now();
    const suffix = el.dataset.suffix ?? (target >= 100 ? "" : "+");
    const step = now => {
      const p = Math.min((now - t0) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target + suffix;
    };
    requestAnimationFrame(step);
    countObs.unobserve(el);
  });
}, {threshold:.6});
counters.forEach(c => countObs.observe(c));

/* ===== أنيميشن الظهور عند التمرير ===== */
const revealObs = new IntersectionObserver(entries => {
  entries.forEach((en, i) => {
    if (en.isIntersecting) {
      setTimeout(() => en.target.classList.add("visible"), (en.target.dataset.delay || 0));
      revealObs.unobserve(en.target);
    }
  });
}, {threshold:.12, rootMargin:"0px 0px -40px 0px"});
document.querySelectorAll(".reveal").forEach((el, i) => {
  el.dataset.delay = (i % 3) * 90;
  revealObs.observe(el);
});

/* ===== تفعيل الرابط النشط ===== */
const sections = document.querySelectorAll("section[id]");
const navObs = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (en.isIntersecting) {
      nav.querySelectorAll("a").forEach(a =>
        a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
    }
  });
}, {rootMargin:"-45% 0px -50% 0px"});
sections.forEach(s => navObs.observe(s));

/* ===== نموذج التواصل ===== */
document.getElementById("contactForm").addEventListener("submit", e => {
  e.preventDefault();
  const form = e.target;
  const data = new FormData(form);
  const note = document.getElementById("formNote");
  const message = [
    "السلام عليكم، أرغب في عرض سعر.",
    `الاسم: ${data.get("name")}`,
    `رقم التواصل: ${data.get("phone")}`,
    `الخدمة: ${data.get("service")}`,
    data.get("message") ? `التفاصيل: ${data.get("message")}` : "",
  ].filter(Boolean).join("\n");
  const url = `https://wa.me/967737446671?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
  note.textContent = "تم تجهيز طلبك في واتساب. اضغط إرسال لإكمال الطلب.";
});
