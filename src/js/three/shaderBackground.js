import * as THREE from "three";
import { observeVisibility } from "../core/scrollObserver.js";

// Fundo interativo: cores da marca fluindo (fbm com domain warping) e as linhas
// diagonais dos banners da Almeida Stack, que se curvam e acendem perto do mouse.
const fragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uMouseStrength;
  uniform vec3 uBase;
  uniform vec3 uRuby;
  uniform vec3 uViolet;
  uniform vec3 uBlue;
  uniform vec3 uAmber;
  uniform float uGain;

  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      value += amp * noise(p);
      p = p * 2.02 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return value;
  }

  void main() {
    float aspect = uResolution.x / uResolution.y;
    vec2 uv = vUv;
    vec2 p = vec2(uv.x * aspect, uv.y);
    vec2 mouse = vec2(uMouse.x * aspect, uMouse.y);

    // O mouse não deforma nada: só desloca levemente o campo de cor (profundidade)
    // e clareia as linhas numa área ampla em volta do cursor.
    float dist = length(p - mouse);
    float influence = smoothstep(0.55, 0.0, dist) * uMouseStrength;
    p += (mouse - vec2(0.5 * aspect, 0.5)) * 0.06 * uMouseStrength;

    float t = uTime * 0.05;
    // Domain warping enxuto: 3 fbm por pixel (antes eram 5).
    vec2 q = vec2(fbm(p * 1.6 + t), fbm(p * 1.6 - t + 4.3));
    float f = fbm(p * 1.4 + q * 2.0 + vec2(1.7, 9.2) + t * 1.2);
    vec2 r = vec2(f, q.x * 0.6 + f * 0.4);

    // Paleta: índigo profundo com manchas de rubi, violeta, azul e âmbar
    vec3 color = uBase;
    color = mix(color, uViolet, smoothstep(0.35, 0.85, f) * 0.55);
    color = mix(color, uRuby, smoothstep(0.45, 0.95, r.x) * 0.55 * smoothstep(0.1, 0.9, uv.x));
    color = mix(color, uBlue, smoothstep(0.5, 0.95, q.y) * 0.35 * (1.0 - uv.x));
    color = mix(color, uAmber, smoothstep(0.7, 1.0, r.y * f * 1.6) * 0.25);

    // Linhas diagonais dos banners da marca, curvadas pelo ruído e pelo mouse
    float lineCoord = (vec2(uv.x * aspect, uv.y).x - uv.y * 0.5) * 12.0 + f * 0.35;
    float lineWidth = fwidth(lineCoord) * 1.6;
    float line = 1.0 - smoothstep(0.0, lineWidth, abs(fract(lineCoord) - 0.5) - 0.5 + lineWidth);
    color += vec3(1.0) * line * (0.03 + influence * 0.07);

    // Leve realce de cor sob o cursor, sem formar mancha
    color = mix(color, color * 1.25, influence * 0.5);

    // Vinheta para o texto continuar legível
    float vignette = smoothstep(1.25, 0.25, length((uv - vec2(0.62, 0.45)) * vec2(1.2, 1.0)));
    color = mix(uBase * 0.85, color, 0.55 + vignette * 0.45);

    gl_FragColor = vec4(color * uGain, 1.0);
  }
`;

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Opções: `gain` clareia o resultado (usado nas letras do rodapé) e `hoverOnly`
// faz o efeito rodar só enquanto o mouse está em cima do elemento.
export function mountShaderBackground(hostEl, canvasEl, { gain = 1, hoverOnly = false } = {}) {
  if (!hostEl || !canvasEl) return () => {};

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: false, alpha: false, powerPreference: "low-power" });
  } catch {
    return () => {};
  }

  // Resolução reduzida: o efeito é suave e assim custa pouco para a GPU.
  renderer.setPixelRatio(0.5);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

  const color = (hex) => new THREE.Color(hex).convertLinearToSRGB();
  const uniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uMouse: { value: new THREE.Vector2(0.7, 0.55) },
    uMouseStrength: { value: 0 },
    uBase: { value: color(0x0e0d11) },
    uRuby: { value: color(0xe0243a) },
    uViolet: { value: color(0x920f22) },
    uBlue: { value: color(0x2b2b33) },
    uAmber: { value: color(0xff6b5b) },
    uGain: { value: gain },
  };

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false });
  scene.add(new THREE.Mesh(geometry, material));

  const target = { x: 0.7, y: 0.55, strength: 0 };
  let visible = true;

  function resize() {
    const rect = hostEl.getBoundingClientRect();
    renderer.setSize(Math.max(1, rect.width), Math.max(1, rect.height), false);
    uniforms.uResolution.value.set(rect.width, rect.height);
  }

  let hovered = false;

  function onPointerMove(event) {
    hovered = true;
    hostEl.classList.add("is-hovered");
    const rect = hostEl.getBoundingClientRect();
    target.x = (event.clientX - rect.left) / rect.width;
    target.y = 1 - (event.clientY - rect.top) / rect.height;
    target.strength = 1;
  }

  function onPointerLeave() {
    hovered = false;
    hostEl.classList.remove("is-hovered");
    target.strength = 0;
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(hostEl);
  resize();

  hostEl.addEventListener("pointermove", onPointerMove);
  hostEl.addEventListener("pointerleave", onPointerLeave);
  const stopVisibility = observeVisibility(hostEl, (isVisible) => { visible = isVisible; });

  const timer = new THREE.Timer();
  timer.connect(document);

  // O fundo muda devagar: 30 quadros por segundo bastam e custam metade.
  let acc = 0;
  function frame() {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.1);
    acc += dt;
    if (acc < 1 / 30) return;
    acc = 0;
    const step = 1 / 30;
    const damp = 1 - Math.exp(-4 * step);
    // Com "reduzir movimento", o fluxo de cores fica parado; só o brilho do mouse reage.
    if (!reducedMotion) uniforms.uTime.value += step;
    uniforms.uMouse.value.x += (target.x - uniforms.uMouse.value.x) * damp;
    uniforms.uMouse.value.y += (target.y - uniforms.uMouse.value.y) * damp;
    uniforms.uMouseStrength.value += (target.strength - uniforms.uMouseStrength.value) * damp * 0.8;
    renderer.render(scene, camera);
  }

  renderer.render(scene, camera);

  // Sem mouse por cima (hoverOnly ou "reduzir movimento"), continua desenhando ~1s
  // após sair para o fade-out terminar e depois para.
  const idleWhenNotHovered = hoverOnly || reducedMotion;
  let idleSince = 0;
  renderer.setAnimationLoop((time) => {
    if (!visible) return;
    if (idleWhenNotHovered && !hovered) {
      if (!idleSince) idleSince = time;
      if (time - idleSince > 1000) return;
    } else {
      idleSince = 0;
    }
    frame();
  });

  if (!hoverOnly) hostEl.classList.add("has-shader-bg");

  return () => {
    renderer.setAnimationLoop(null);
    stopVisibility();
    resizeObserver.disconnect();
    hostEl.removeEventListener("pointermove", onPointerMove);
    hostEl.removeEventListener("pointerleave", onPointerLeave);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  };
}
