import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createC1ASculpture } from "./c1aGeometry.js";
import { createMaterialLibrary, disposeMaterialLibrary } from "./materialLibrary.js";
import { observeVisibility } from "../core/scrollObserver.js";

export function mountHeroScene(stageEl, canvasEl) {
  if (!stageEl || !canvasEl) return () => {};

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: window.devicePixelRatio < 2,
      alpha: true,
      powerPreference: "default",
    });
  } catch {
    stageEl.classList.add("is-fallback");
    return () => {};
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(0, 0.12, 7.6);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.95;

  const keyLight = new THREE.DirectionalLight(0xfff6ee, 2.6);
  keyLight.position.set(4.5, 5.5, 6.0);
  scene.add(keyLight);

  const rubyRim = new THREE.DirectionalLight(0xe02438, 2.2);
  rubyRim.position.set(-4.5, -2.5, 3.5);
  scene.add(rubyRim);

  const coolFill = new THREE.DirectionalLight(0xcbd5e1, 1.0);
  coolFill.position.set(-4.0, 4.0, -4.0);
  scene.add(coolFill);

  const materials = createMaterialLibrary();
  const root = new THREE.Group();
  const { group: sculpture, layerMap } = createC1ASculpture(materials);

  root.add(sculpture);
  scene.add(root);

  const BASE_X = -0.14;
  const BASE_Y = 0.24;
  const state = {
    rotY: BASE_Y,
    velY: 0,
    resetting: false,
    targetY: BASE_Y,
    lastX: null,
    lastY: null,
    downX: 0,
    downY: 0,
    isVisible: true,
    elapsed: 0,
    scroll: 0,
  };

  function resize() {
    const rect = stageEl.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  // Passar o mouse gira a escultura na direção do movimento (com inércia) e a
  // rotação fica onde parou. Só um clique sem arrastar volta à posição inicial.
  function onPointerMove(event) {
    if (state.lastX !== null) {
      // Só o movimento horizontal conta: a escultura gira em torno do eixo vertical.
      const dx = event.clientX - state.lastX;
      state.velY += dx * 0.0016;
      // Limite de velocidade para um empurrão forte não virar um giro descontrolado.
      state.velY = Math.max(-0.26, Math.min(0.26, state.velY));
      state.resetting = false;
    }
    state.lastX = event.clientX;
    state.lastY = event.clientY;
  }

  function onPointerLeave() {
    state.lastX = null;
    state.lastY = null;
  }

  function onPointerDown(event) {
    state.downX = event.clientX;
    state.downY = event.clientY;
  }

  function onPointerUp(event) {
    const moved = Math.hypot(event.clientX - state.downX, event.clientY - state.downY);
    if (moved > 6) return;
    // Volta pelo caminho mais curto até a pose inicial.
    const turns = Math.round((state.rotY - BASE_Y) / (Math.PI * 2));
    state.targetY = BASE_Y + turns * Math.PI * 2;
    state.velY = 0;
    state.resetting = true;
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stageEl);
  resize();

  stageEl.addEventListener("pointermove", onPointerMove);
  stageEl.addEventListener("pointerleave", onPointerLeave);
  canvasEl.addEventListener("pointerdown", onPointerDown);
  canvasEl.addEventListener("pointerup", onPointerUp);

  const stopVisibility = observeVisibility(stageEl, (visible) => {
    state.isVisible = visible;
  });

  const timer = new THREE.Timer();
  timer.connect(document);

  // Compila os shaders antes do primeiro quadro, sem travar a thread principal onde houver suporte.
  let disposed = false;
  renderer.compileAsync(scene, camera).catch(() => {}).then(() => {
    if (!disposed) renderer.setAnimationLoop(animate);
  });

  function animate() {
    if (!state.isVisible) return;
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);

    // O giro pelo mouse vale sempre: é movimento que a própria pessoa provoca.
    if (state.resetting) {
      const ease = 1 - Math.exp(-4 * dt);
      state.rotY += (state.targetY - state.rotY) * ease;
      if (Math.abs(state.rotY - state.targetY) < 0.001) {
        state.rotY = BASE_Y;
        state.resetting = false;
      }
    } else {
      // Inércia: a velocidade vai diminuindo, mas a rotação acumulada permanece.
      const friction = Math.exp(-1.4 * dt);
      state.velY *= friction;
      state.rotY += state.velY * dt * 60;
    }

    // Com "reduzir movimento" ligado, ficam de fora a flutuação automática e o giro ao rolar.
    if (reducedMotion) {
      root.rotation.set(BASE_X, state.rotY, 0);
    } else {
      state.elapsed += dt;
      const damp = 1 - Math.exp(-5.5 * dt);

      // Ao rolar, a escultura gira e as camadas da "stack" se afastam.
      const scrollTarget = Math.min(window.scrollY / window.innerHeight, 1.2);
      state.scroll += (scrollTarget - state.scroll) * damp;
      const spread = state.scroll;

      root.rotation.x = BASE_X + Math.sin(state.elapsed * 0.55) * 0.015;
      root.rotation.y = state.rotY + Math.cos(state.elapsed * 0.42) * 0.08 + spread * 1.25;
      sculpture.position.y = Math.sin(state.elapsed * 0.9) * 0.08;

      const breath = Math.sin(state.elapsed * 1.15) * 0.045;
      layerMap.rubyCrown.position.z = breath * 1.3 + spread * 1.1;
      layerMap.midSlab.position.z = breath * 0.7 + spread * 0.65;
      layerMap.botSlab.position.z = spread * 0.3;
      layerMap.crossbar.position.z = -spread * 0.45;
    }

    renderer.render(scene, camera);
  }

  return () => {
    disposed = true;
    renderer.setAnimationLoop(null);
    stopVisibility();
    resizeObserver.disconnect();
    stageEl.removeEventListener("pointermove", onPointerMove);
    stageEl.removeEventListener("pointerleave", onPointerLeave);
    canvasEl.removeEventListener("pointerdown", onPointerDown);
    canvasEl.removeEventListener("pointerup", onPointerUp);
    root.traverse((obj) => {
      if (obj.isMesh) obj.geometry.dispose();
    });
    disposeMaterialLibrary(materials);
    envTarget.dispose();
    pmrem.dispose();
    renderer.dispose();
  };
}
