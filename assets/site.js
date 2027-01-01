const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".primary-nav");

if (menuButton && navigation) {
  menuButton.addEventListener("click", () => {
    const isOpen = navigation.classList.toggle("is-open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
  });

  navigation.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navigation.classList.remove("is-open");
      menuButton.setAttribute("aria-expanded", "false");
    });
  });
}

const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

// The contact form intentionally does not send or store submissions yet.
// Native browser validation still requires a valid email address.
const contactForm = document.querySelector("#contact-form");
if (contactForm) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
  });
}


// Persist the public site's Light / System / Dark appearance preference.
const themeButtons = document.querySelectorAll("[data-theme-choice]");
const themeRoot = document.documentElement;
const savedTheme = (() => {
  try { return localStorage.getItem("jmb-site-theme"); } catch { return null; }
})();
const validThemes = ["light", "system", "dark"];
const initialTheme = validThemes.includes(savedTheme) ? savedTheme : "system";
themeRoot.dataset.theme = initialTheme;

function applySiteTheme(theme) {
  if (!validThemes.includes(theme)) return;
  themeRoot.dataset.theme = theme;
  themeButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.themeChoice === theme));
  });
  try { localStorage.setItem("jmb-site-theme", theme); } catch { /* Storage may be unavailable. */ }
}
themeButtons.forEach((button) => {
  button.addEventListener("click", () => applySiteTheme(button.dataset.themeChoice));
});
applySiteTheme(initialTheme);


// Open and close the compact appearance menu from its single lightbulb button.
const themeToggle = document.querySelector(".theme-toggle");
const themeMenu = document.querySelector("#theme-menu");
if (themeToggle && themeMenu) {
  const setThemeMenuOpen = (open) => {
    themeMenu.hidden = !open;
    themeToggle.setAttribute("aria-expanded", String(open));
  };
  themeToggle.addEventListener("click", () => {
    setThemeMenuOpen(themeMenu.hidden);
  });
  themeMenu.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.addEventListener("click", () => setThemeMenuOpen(false));
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".theme-control")) setThemeMenuOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !themeMenu.hidden) {
      setThemeMenuOpen(false);
      themeToggle.focus();
    }
  });
}
