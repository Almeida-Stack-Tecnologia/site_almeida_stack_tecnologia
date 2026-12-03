import { qs, qsa } from "../core/dom.js";
import { observeSections } from "../core/scrollObserver.js";

export function mountHeader() {
  const nav = qs("[data-nav]");
  const toggle = qs("[data-nav-toggle]");
  const links = qsa("[data-nav-link]");

  function setOpen(open) {
    if (!nav || !toggle) return;
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  toggle?.addEventListener("click", () => {
    setOpen(!nav.classList.contains("is-open"));
  });

  links.forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });

  const sectionIds = [
    "inicio",
    ...links
      .map((link) => link.getAttribute("href")?.replace("#", ""))
      .filter(Boolean),
  ];

  const stopObserver = observeSections(sectionIds, (activeId) => {
    links.forEach((link) => {
      const isCurrent = link.getAttribute("href") === `#${activeId}`;
      link.setAttribute("aria-current", isCurrent ? "true" : "false");
    });
  });

  return () => stopObserver();
}
