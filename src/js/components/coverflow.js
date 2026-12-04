import { el, qs, qsa } from "../core/dom.js";
import { observeVisibility } from "../core/scrollObserver.js";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Carrossel em perspectiva (coverflow): o card ativo fica no centro e os vizinhos
// giram em 3D. Aceita arrastar, setas, teclado, bolinhas e avanço automático.
export function mountCoverflow(root, { autoplay = 5200, spread = 0.78, angle = 32 } = {}) {
  if (!root) return () => {};

  const stage = qs("[data-cf-stage]", root);
  let slides = qsa("[data-cf-slide]:not([hidden])", root);
  const prev = qs("[data-cf-prev]", root);
  const next = qs("[data-cf-next]", root);
  const dotsHost = qs("[data-cf-dots]", root);
  if (!stage || !slides.length) return () => {};

  let active = 0;
  let timerId;
  let paused = false;
  let visible = false;
  let drag = null;

  let dots = [];

  function buildDots() {
    dots.forEach((dot) => dot.remove());
    dots = slides.map((slide, index) => {
      const dot = el("button", { class: "cf__dot", type: "button", "aria-label": `Ir para ${slide.dataset.cfLabel || `item ${index + 1}`}` });
      dot.addEventListener("click", () => go(index));
      dotsHost?.append(dot);
      return dot;
    });
  }
  buildDots();

  function layout(dragOffset = 0) {
    const width = slides[0].offsetWidth;
    slides.forEach((slide, index) => {
      const offset = index - active + dragOffset;
      const abs = Math.abs(offset);
      const x = offset * width * spread;
      const rotate = Math.max(-1, Math.min(1, offset)) * -angle;
      const scale = 1 - Math.min(abs, 2) * 0.12;
      slide.style.transform = `translate(-50%, 0) translateX(${x}px) translateZ(${-abs * 140}px) rotateY(${rotate}deg) scale(${scale})`;
      slide.style.opacity = abs > 2.2 ? "0" : String(1 - Math.min(abs, 2) * 0.35);
      slide.style.zIndex = String(100 - Math.round(abs * 10));
      slide.style.filter = abs < 0.5 ? "none" : `saturate(${1 - Math.min(abs, 1) * 0.4}) brightness(${1 - Math.min(abs, 1) * 0.25})`;
      slide.classList.toggle("is-active", Math.round(offset) === 0);
      slide.setAttribute("aria-hidden", String(Math.round(offset) !== 0));
      slide.inert = Math.round(offset) !== 0;
    });
    dots.forEach((dot, index) => dot.setAttribute("aria-current", String(index === active)));
    const tallest = Math.max(...slides.map((slide) => slide.offsetHeight));
    stage.style.height = `${tallest}px`;
  }

  function go(index) {
    active = (index + slides.length) % slides.length;
    layout();
    schedule();
  }

  function schedule() {
    clearInterval(timerId);
    if (!autoplay || reducedMotion() || slides.length < 2) return;
    timerId = setInterval(() => {
      if (!paused && visible && !drag) go(active + 1);
    }, autoplay);
  }

  // Clicar num card lateral traz ele para o centro.
  qsa("[data-cf-slide]", root).forEach((slide) => {
    slide.addEventListener("click", (event) => {
      const index = slides.indexOf(slide);
      if (index !== -1 && index !== active) {
        event.preventDefault();
        go(index);
      }
    }, true);
  });

  function onPointerDown(event) {
    if (event.button !== 0) return;
    drag = { startX: event.clientX, offset: 0, moved: false, id: event.pointerId };
    root.classList.add("is-dragging");
  }

  function onPointerMove(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX;
    if (Math.abs(dx) > 6) drag.moved = true;
    if (drag.moved && !stage.hasPointerCapture(event.pointerId)) stage.setPointerCapture(event.pointerId);
    drag.offset = dx / (slides[0].offsetWidth * spread);
    layout(drag.offset);
  }

  function onPointerUp() {
    if (!drag) return;
    const shift = Math.round(-drag.offset);
    const moved = drag.moved;
    drag = null;
    root.classList.remove("is-dragging");
    if (moved) go(Math.max(0, Math.min(slides.length - 1, active + shift)));
    else layout();
  }

  function onKey(event) {
    if (event.key === "ArrowLeft") go(active - 1);
    if (event.key === "ArrowRight") go(active + 1);
  }

  prev?.addEventListener("click", () => go(active - 1));
  next?.addEventListener("click", () => go(active + 1));
  stage.addEventListener("pointerdown", onPointerDown);
  stage.addEventListener("pointermove", onPointerMove);
  stage.addEventListener("pointerup", onPointerUp);
  stage.addEventListener("pointercancel", onPointerUp);
  root.addEventListener("keydown", onKey);
  root.addEventListener("pointerenter", () => { paused = true; });
  root.addEventListener("pointerleave", () => { paused = false; });

  const resizeObserver = new ResizeObserver(() => layout());
  slides.forEach((slide) => resizeObserver.observe(slide));
  const stopVisibility = observeVisibility(root, (isVisible) => { visible = isVisible; });

  // Recalcula os cards visíveis (usado pelos filtros).
  function refresh() {
    slides = qsa("[data-cf-slide]:not([hidden])", root);
    active = 0;
    buildDots();
    root.classList.toggle("is-single", slides.length < 2);
    layout();
    schedule();
  }

  root.classList.toggle("is-single", slides.length < 2);
  layout();
  schedule();

  const cleanup = () => {
    clearInterval(timerId);
    stopVisibility();
    resizeObserver.disconnect();
  };
  cleanup.refresh = refresh;
  return cleanup;
}

// Inclinação 3D que segue o mouse (efeito "tilt") e define --mx/--my para o brilho.
export function mountTilt(selector, { max = 8 } = {}) {
  // Vale mesmo com "reduzir movimento": a inclinação só acontece sob o mouse da pessoa.
  const cards = qsa(selector);

  function onMove(event) {
    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    card.style.setProperty("--mx", `${px * 100}%`);
    card.style.setProperty("--my", `${py * 100}%`);
    card.style.setProperty("--tilt-x", `${(0.5 - py) * max}deg`);
    card.style.setProperty("--tilt-y", `${(px - 0.5) * max}deg`);
  }

  function onLeave(event) {
    event.currentTarget.style.setProperty("--tilt-x", "0deg");
    event.currentTarget.style.setProperty("--tilt-y", "0deg");
  }

  cards.forEach((card) => {
    card.addEventListener("pointermove", onMove);
    card.addEventListener("pointerleave", onLeave);
  });

  return () => cards.forEach((card) => {
    card.removeEventListener("pointermove", onMove);
    card.removeEventListener("pointerleave", onLeave);
  });
}
