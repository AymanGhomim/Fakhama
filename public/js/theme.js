(() => {
  const root = document.documentElement;
  const buttons = document.querySelectorAll(".theme-toggle");
  let theme = "light";
  try {
    theme = localStorage.getItem("dehanat-theme") || "light";
  } catch {}

  const applyTheme = nextTheme => {
    theme = nextTheme;
    root.dataset.theme = theme;
    buttons.forEach(button => {
      const dark = theme === "dark";
      button.setAttribute("aria-label", dark ? "التبديل للوضع الفاتح" : "التبديل للوضع الداكن");
      button.title = dark ? "الوضع الفاتح" : "الوضع الداكن";
      const icon = button.querySelector("span");
      if (icon) icon.textContent = dark ? "☀" : "☾";
    });
  };

  applyTheme(theme);
  buttons.forEach(button => button.addEventListener("click", () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    try { localStorage.setItem("dehanat-theme", nextTheme); } catch {}
  }));
})();
