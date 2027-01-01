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
