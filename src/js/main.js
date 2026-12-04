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
    // O contexto WebGL só é criado no primeiro hover, para não pesar na carga da página.
    const mark = qs("[data-footer-mark]");
    if (mark) {
      mark.addEventListener("pointerenter", () => {
        cleanups.push(mountShaderBackground(mark, qs("[data-footer-canvas]", mark), { gain: 2.4, hoverOnly: true }));
      }, { once: true });
    }
    return cleanups;
  } catch {
    return [];
  }
}

// WebGL por software (sem GPU ou com aceleração desligada) trava a página por segundos.
// Testa uma vez só, antes de baixar o three.js; nesses casos fica a versão estática.
function hasHardwareWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return !/swiftshader|llvmpipe|softpipe|software|basic render driver/i.test(name);
  } catch {
    return false;
  }
}

function whenIdle(callback) {
  if ("requestIdleCallback" in window) requestIdleCallback(callback, { timeout: 1500 });
  else setTimeout(callback, 300);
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

  // O 3D só começa quando o navegador fica ocioso: o conteúdo aparece e responde primeiro.
  whenIdle(() => {
    if (!hasHardwareWebGL()) {
      qs("[data-hero-stage]")?.classList.add("is-fallback");
      return;
    }
    initHero3D().then((cleanup3D) => cleanups.push(cleanup3D));
    initShaderBackgrounds().then((list) => cleanups.push(...list));
  });

  window.addEventListener("pagehide", () => {
    cleanups.forEach((dispose) => dispose?.());
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
