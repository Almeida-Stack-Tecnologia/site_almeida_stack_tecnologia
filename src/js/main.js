import { qs, qsa } from "./core/dom.js";
import { mountSmoothScroll, mountBackToTop } from "./core/smoothScroll.js";
import { mountI18n } from "./i18n/i18n.js";
import { mountFaq } from "./components/faq.js";
import { mountHeader } from "./components/header.js";
import { mountLogoMarquee } from "./components/logoMarquee.js";
import { mountScrollEffects, mountCounters } from "./components/scrollEffects.js";
import { mountProjects } from "./components/projects.js";
import { mountCompanies } from "./components/companies.js";
import { mountTilt } from "./components/coverflow.js";
import { mountReveal, mountPointerGlow, mountFooterMark } from "./components/reveal.js";

document.documentElement.classList.add("js");

async function initHero3D() {
  const stage = qs("[data-hero-stage]");
  const canvas = qs("[data-hero-canvas]");
  if (!stage || !canvas) return () => {};

  try {
    const { mountHeroScene } = await import("./three/heroScene.js");
    return mountHeroScene(stage, canvas);
  } catch {
    stage.classList.add("is-fallback");
    return () => {};
  }
}

async function initShaderBackgrounds() {
  const hosts = qsa("[data-shader-bg]");
  try {
    const { mountShaderBackground } = await import("./three/shaderBackground.js");
    const cleanups = hosts.map((host) => mountShaderBackground(host, qs("[data-shader-canvas]", host)));
    // Letras gigantes do rodapé: o mesmo efeito do topo, só enquanto o mouse está em cima.
    const mark = qs("[data-footer-mark]");
    if (mark) cleanups.push(mountShaderBackground(mark, qs("[data-footer-canvas]", mark), { gain: 2.4, hoverOnly: true }));
    return cleanups;
  } catch {
    return [];
  }
}

function bootstrap() {
  const cleanups = [
    mountHeader(),
    mountLogoMarquee(),
    mountProjects(qs("[data-projects]")),
    mountCompanies(qs("[data-companies]")),
    mountScrollEffects(),
    mountCounters(),
    mountReveal(),
    mountPointerGlow(),
    mountTilt(".tilt"),
    mountBackToTop(),
    mountFooterMark(),
    mountSmoothScroll(),
    mountFaq(),
    mountI18n(),
  ];

  initHero3D().then((cleanup3D) => cleanups.push(cleanup3D));
  initShaderBackgrounds().then((list) => cleanups.push(...list));

  window.addEventListener("pagehide", () => {
    cleanups.forEach((dispose) => dispose?.());
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
