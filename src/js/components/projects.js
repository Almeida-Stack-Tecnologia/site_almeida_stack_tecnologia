import { el, qs, qsa } from "../core/dom.js";
import { PROJECTS } from "../data/projects.js";
import { mountCoverflow } from "./coverflow.js";

const SLIDE_MS = 3200;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function createProjectCard(project) {
  const slides = project.images.map((image, index) =>
    el("img", {
      class: index === 0 ? "project-card__slide is-active" : "project-card__slide",
      src: image.src,
      alt: image.alt,
      loading: index === 0 ? "eager" : "lazy",
      draggable: "false",
      width: 1220,
      height: 891,
    })
  );

  return el("article", { class: "cf__slide project-card", style: `--accent:${project.accent}`, dataset: { cfSlide: "", cfLabel: project.name } }, [
    el("div", { class: "project-card__inner tilt" }, [
      el("div", { class: "project-card__media", dataset: { slideshow: "" } }, slides),
      el("div", { class: "project-card__body" }, [
        el("p", { class: "project-card__category", text: project.category }),
        project.logo
          ? el("img", { class: "project-card__logo", src: project.logo, alt: project.name, width: 150, height: 40, draggable: "false" })
          : el("h3", { class: "project-card__name", text: project.name }),
        el("p", { class: "project-card__desc", text: project.description }),
        el("ul", { class: "project-card__highlights" }, project.highlights.map((item) => el("li", { text: item }))),
        el("a", { class: "link-arrow", href: project.url, target: "_blank", rel: "noopener noreferrer" }, [
          project.linkLabel,
          el("span", { "aria-hidden": "true", text: "↗" }),
        ]),
      ]),
    ]),
  ]);
}

// Troca as imagens de cada card em sequência (crossfade).
function mountSlideshows(root) {
  const timers = qsa("[data-slideshow]", root).map((media) => {
    const images = qsa(".project-card__slide", media);
    let current = 0;
    if (images.length < 2 || reducedMotion()) return null;
    return setInterval(() => {
      images[current].classList.remove("is-active");
      current = (current + 1) % images.length;
      images[current].classList.add("is-active");
    }, SLIDE_MS);
  });
  return () => timers.forEach((id) => clearInterval(id));
}

export function mountProjects(root) {
  if (!root) return () => {};

  const stage = qs("[data-cf-stage]", root);
  const cta = qs("[data-project-cta]", root);
  PROJECTS.map(createProjectCard).forEach((card) => stage.insertBefore(card, cta));

  const stopCoverflow = mountCoverflow(root, { autoplay: 6000, spread: 0.82, angle: 34 });
  const stopSlideshows = mountSlideshows(root);

  return () => {
    stopCoverflow();
    stopSlideshows();
  };
}
