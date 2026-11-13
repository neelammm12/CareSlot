(() => {
  let theme;
  try { theme = localStorage.getItem("careslot-theme"); } catch { /* Browser storage can be disabled. */ }
  const dark = theme === "dark" || (theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
})();
