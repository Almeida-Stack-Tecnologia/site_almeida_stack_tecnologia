import { el, qsa } from "../core/dom.js";
import { STACK_ROWS } from "../data/stackData.js";

function createChip(item) {
  return el("li", { class: "logo-chip" }, [
    el("img", {
      class: item.wide ? "logo-chip__img logo-chip__img--wide" : "logo-chip__img",
      src: item.src,
      alt: "",
      loading: "lazy",
      decoding: "async",
      width: 30,
      height: 30,
    }),
    el("span", { class: "logo-chip__name", text: item.name }),
  ]);
}

// Cada trilha recebe o conteúdo duplicado para o loop CSS (translateX -50%) ficar contínuo.
export function mountLogoMarquee() {
  qsa("[data-marquee-row]").forEach((track) => {
    const row = STACK_ROWS[Number(track.dataset.marqueeRow)] ?? [];
    const list = el("ul", { class: "marquee__list" }, row.map(createChip));
    const clone = list.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    track.append(list, clone);
  });

  // O card de números mostra quantas tecnologias existem na faixa.
  const counter = document.querySelector("[data-count-stack]");
  if (counter) {
    const total = STACK_ROWS.flat().length;
    counter.dataset.count = String(total);
    counter.textContent = `${total}${counter.dataset.suffix ?? ""}`;
  }

  return () => {};
}
