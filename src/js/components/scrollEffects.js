import { qs, qsa } from "../core/dom.js";

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Efeitos ligados à posição da rolagem, atualizados num único requestAnimationFrame.
export function mountScrollEffects() {
  const root = document.documentElement;
  const header = qs("[data-header]");
  const hero = qs(".hero");
  const process = qs("[data-process]");
  const steps = qsa("[data-process-step]");
  const currentEl = qs("[data-process-current]");
  const nameEl = qs("[data-process-name]");
  const lightSections = qsa(".band--paper");
  let ticking = false;

  function update() {
    ticking = false;
    const scrollY = window.scrollY;
    const viewport = window.innerHeight;
    const max = root.scrollHeight - viewport;

    root.style.setProperty("--page-progress", max > 0 ? (scrollY / max).toFixed(4) : "0");
    header?.classList.toggle("is-scrolled", scrollY > 12);

    // Tema do menu acompanha a seção que está passando por baixo dele.
    if (header) {
      const probe = header.getBoundingClientRect().bottom - 8;
      const under = lightSections.find((section) => {
        const rect = section.getBoundingClientRect();
        return rect.top <= probe && rect.bottom >= probe;
      });
      header.classList.toggle("is-light", Boolean(under));
    }

    if (hero) {
      hero.style.setProperty("--hero-exit", clamp01(scrollY / hero.offsetHeight).toFixed(4));
    }

    // Processo: a etapa mais próxima do meio da tela fica ativa e a barra acompanha.
    if (process && steps.length) {
      const middle = viewport * 0.5;
      let activeIndex = 0;
      steps.forEach((step, index) => {
        if (step.getBoundingClientRect().top < middle) activeIndex = index;
      });
      steps.forEach((step, index) => {
        step.classList.toggle("is-active", index === activeIndex);
        step.classList.toggle("is-done", index < activeIndex);
      });
      const first = steps[0].getBoundingClientRect();
      const last = steps[steps.length - 1].getBoundingClientRect();
      const progress = clamp01((middle - first.top) / Math.max(1, last.top - first.top));
      process.style.setProperty("--process-progress", progress.toFixed(4));
      if (currentEl) currentEl.textContent = String(activeIndex + 1).padStart(2, "0");
      if (nameEl) nameEl.textContent = steps[activeIndex].dataset.name;
    }
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();

  return () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
  };
}

// Números que contam de 0 até o valor quando aparecem.
export function mountCounters() {
  const items = qsa("[data-count]");
  if (reducedMotion() || !items.length) return () => {};

  function animate(item) {
    const target = Number(item.dataset.count);
    const suffix = item.dataset.suffix ?? "";
    const start = performance.now();

    function frame(now) {
      const t = clamp01((now - start) / 1400);
      item.textContent = `${Math.round(target * (1 - Math.pow(1 - t, 4)))}${suffix}`;
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animate(entry.target);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.6 }
  );

  items.forEach((item) => {
    item.textContent = `0${item.dataset.suffix ?? ""}`;
    observer.observe(item);
  });
  return () => observer.disconnect();
}
