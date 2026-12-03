import { qsa } from "../core/dom.js";

export function mountReveal() {
  const items = qsa("[data-reveal]");
  if (!("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-revealed"));
    return () => {};
  }

  // Itens irmãos entram em cascata.
  items.forEach((item) => {
    const siblings = Array.from(item.parentElement.children).filter((child) => child.hasAttribute("data-reveal"));
    item.style.setProperty("--delay", `${Math.min(siblings.indexOf(item), 6) * 80}ms`);
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.1 }
  );

  items.forEach((item) => observer.observe(item));
  return () => observer.disconnect();
}

// Brilho que acompanha o ponteiro nos cards (lê --mx / --my no CSS).
export function mountPointerGlow() {
  const cards = qsa("[data-glow]");

  function onMove(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
  }

  cards.forEach((card) => card.addEventListener("pointermove", onMove));
  return () => cards.forEach((card) => card.removeEventListener("pointermove", onMove));
}


// Nome gigante do rodapé: o círculo iluminado acompanha o cursor.
export function mountFooterMark() {
  const mark = document.querySelector("[data-footer-mark]");
  const footer = document.querySelector("[data-footer]");
  if (!mark || !footer) return () => {};

  function onMove(event) {
    const rect = mark.getBoundingClientRect();
    mark.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    mark.style.setProperty("--my", `${event.clientY - rect.top}px`);
  }

  footer.addEventListener("pointermove", onMove);
  return () => footer.removeEventListener("pointermove", onMove);
}
