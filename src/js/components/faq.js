import { qs, qsa } from "../core/dom.js";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const DURATION = 380;
const EASING = "cubic-bezier(0.16, 1, 0.3, 1)";

// Acordeão do FAQ: abre e fecha com animação de altura; várias respostas podem ficar abertas.
export function mountFaq() {
  const items = qsa("[data-faq-item]");
  if (!items.length) return () => {};

  function animate(item, open) {
    const answer = qs(".faq__answer", item);
    item.getAnimations?.().forEach((animation) => animation.cancel());
    answer.getAnimations?.().forEach((animation) => animation.cancel());

    if (reducedMotion()) {
      item.open = open;
      return;
    }

    if (open) {
      item.open = true;
      const height = answer.scrollHeight;
      answer.animate([{ height: "0px", opacity: 0 }, { height: `${height}px`, opacity: 1 }], { duration: DURATION, easing: EASING });
    } else {
      const height = answer.scrollHeight;
      const animation = answer.animate([{ height: `${height}px`, opacity: 1 }, { height: "0px", opacity: 0 }], { duration: DURATION * 0.8, easing: EASING });
      animation.onfinish = () => { item.open = false; };
    }
  }

  function onClick(event) {
    event.preventDefault();
    const item = event.currentTarget.parentElement;
    animate(item, !item.open);
  }

  const summaries = items.map((item) => qs("summary", item));
  summaries.forEach((summary) => summary.addEventListener("click", onClick));
  return () => summaries.forEach((summary) => summary.removeEventListener("click", onClick));
}
