(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const bar = document.querySelector(".progress");
  let ticking = false;
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    ticking = false;
  };
  addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(updateProgress);
  }, { passive: true });
  updateProgress();

  const slider = document.getElementById("baSlider");
  const range = document.getElementById("baRange");
  if (!slider || !range) return;
  let touched = false;
  range.addEventListener("pointerdown", () => { touched = true; }, { once: true, passive: true });
  range.addEventListener("keydown", () => { touched = true; }, { once: true });
  new IntersectionObserver((entries, observer) => {
    if (!entries[0].isIntersecting) return;
    observer.disconnect();
    const started = performance.now();
    const step = now => {
      if (touched) return;
      const progress = Math.min((now - started) / 1800, 1);
      range.value = String(50 + 35 * Math.sin(progress * Math.PI * 2));
      range.dispatchEvent(new Event("input", { bubbles: true }));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: .6 }).observe(slider);
})();
