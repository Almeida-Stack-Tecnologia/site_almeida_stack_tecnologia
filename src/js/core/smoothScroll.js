import { qs } from "./dom.js";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

let animationId = null;

function cancelAnimation() {
  if (animationId) cancelAnimationFrame(animationId);
  animationId = null;
}

// Animação própria só para cliques em links: a rolagem do mouse continua nativa.
function animateTo(top) {
  cancelAnimation();
  const start = window.scrollY;
  const distance = top - start;
  if (Math.abs(distance) < 2) return;
  const duration = Math.min(1100, Math.max(450, Math.abs(distance) * 0.35));
  const begin = performance.now();

  function step(now) {
    const t = Math.min(1, (now - begin) / duration);
    window.scrollTo(0, start + distance * easeInOutCubic(t));
    animationId = t < 1 ? requestAnimationFrame(step) : null;
  }
  animationId = requestAnimationFrame(step);
}

// Ponto de enquadramento de cada seção (em px): o início do conteúdo dela,
// descontando o espaçamento interno, logo abaixo do menu flutuante.
function headerOffset() {
  const header = qs("[data-header] .site-header__inner");
  const bottom = header ? header.getBoundingClientRect().bottom : 80;
  return bottom + 28;
}

function anchorTarget(id) {
  if (!id || id === "inicio") return 0;
  const section = document.getElementById(id);
  if (!section) return null;
  const top = section.getBoundingClientRect().top + window.scrollY;
  const padding = parseFloat(getComputedStyle(section).paddingTop) || 0;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return Math.max(0, Math.min(max, Math.round(top + padding - headerOffset())));
}

export function scrollToTarget(top) {
  if (top == null) return;
  if (reducedMotion()) window.scrollTo(0, top);
  else animateTo(top);
}

// Rolagem nativa (lisa como a do navegador) + links internos que enquadram cada seção.
export function mountSmoothScroll() {
  // Se a pessoa mexer na rodinha, no toque ou no teclado, a animação para na hora.
  const stopOnInput = () => cancelAnimation();
  window.addEventListener("wheel", stopOnInput, { passive: true });
  window.addEventListener("touchstart", stopOnInput, { passive: true });
  window.addEventListener("keydown", stopOnInput);

  function onClick(event) {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute("href").slice(1);
    const target = anchorTarget(id);
    if (target == null) return;
    event.preventDefault();
    scrollToTarget(target);
    history.replaceState(null, "", id === "inicio" ? location.pathname : `#${id}`);
  }

  document.addEventListener("click", onClick);

  // Abrindo a página já com #secao, enquadra do mesmo jeito.
  if (location.hash) {
    const target = anchorTarget(location.hash.slice(1));
    if (target != null) setTimeout(() => scrollToTarget(target), 150);
  }

  return () => {
    cancelAnimation();
    document.removeEventListener("click", onClick);
    window.removeEventListener("wheel", stopOnInput);
    window.removeEventListener("touchstart", stopOnInput);
    window.removeEventListener("keydown", stopOnInput);
  };
}

// Botão flutuante de voltar ao topo, com anel de progresso da página.
export function mountBackToTop() {
  const button = qs("[data-back-to-top]");
  if (!button) return () => {};

  let ticking = false;
  function update() {
    ticking = false;
    button.classList.toggle("is-visible", window.scrollY > window.innerHeight * 0.8);
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  button.addEventListener("click", () => scrollToTarget(0));
  window.addEventListener("scroll", onScroll, { passive: true });
  update();

  return () => window.removeEventListener("scroll", onScroll);
}

