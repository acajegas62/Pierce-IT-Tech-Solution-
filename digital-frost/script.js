const yearNode = document.getElementById("year");
const footerYearNode = document.getElementById("footer-year");
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.getElementById("nav-links");
const siteNav = document.querySelector(".site-nav");
const siteFooter = document.querySelector(".site-footer");

if (yearNode) {
  yearNode.textContent = String(new Date().getFullYear());
}

if (footerYearNode) {
  footerYearNode.textContent = String(new Date().getFullYear());
}

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const expanded = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!expanded));
    navLinks.classList.toggle("is-open");
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navToggle.setAttribute("aria-expanded", "false");
      navLinks.classList.remove("is-open");
    });
  });
}

function supportsNavSvgFilter() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  const isWebkit = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);
  const isFirefox = /Firefox/.test(navigator.userAgent);

  if (isWebkit || isFirefox) {
    return false;
  }

  const probe = document.createElement("div");
  probe.style.backdropFilter = "url(#nav-glass-filter)";
  return probe.style.backdropFilter !== "";
}

if (siteNav) {
  const useSvg = supportsNavSvgFilter();
  siteNav.classList.toggle("glass-surface--svg", useSvg);
  siteNav.classList.toggle("glass-surface--fallback", !useSvg);

  if (siteFooter) {
    siteFooter.classList.toggle("glass-surface--svg", useSvg);
    siteFooter.classList.toggle("glass-surface--fallback", !useSvg);
  }
}
