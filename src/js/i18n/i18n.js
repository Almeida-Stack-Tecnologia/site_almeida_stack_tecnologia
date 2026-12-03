import { LANGUAGES, TRANSLATIONS, PATTERNS } from "./translations.js";

const STORAGE_KEY = "almeida-stack:lang";
const ATTRIBUTES = ["aria-label", "alt", "aria-roledescription", "content"];
const SKIP = "script, style, noscript, [data-i18n-skip]";

let current = "pt";

// Guarda o texto original de cada nó/atributo para poder voltar ao português
// e para perceber quando o JavaScript troca o texto depois (aí ele vira o novo original).
const textState = new WeakMap();
const attrState = new WeakMap();

const normalize = (text) => text.replace(/\s+/g, " ").trim();

function lookup(text) {
  if (current === "pt") return null;
  const key = normalize(text);
  if (!key) return null;
  const dict = TRANSLATIONS[current] ?? {};
  if (dict[key]) return dict[key];
  for (const [pattern, replacement] of PATTERNS[current] ?? []) {
    const match = key.match(pattern);
    if (match) return replacement.replace("$1", dict[match[1]] ?? match[1]);
  }
  return null;
}

function translate(original) {
  const value = lookup(original);
  if (!value) return original;
  const lead = original.match(/^\s*/)[0];
  const trail = original.match(/\s*$/)[0];
  return lead + value + trail;
}

function translateTextNode(node) {
  if (node.parentElement?.closest(SKIP)) return;
  const now = node.nodeValue;
  let state = textState.get(node);
  if (!state || now !== state.applied) {
    state = { original: now, applied: now };
    textState.set(node, state);
  }
  const next = translate(state.original);
  state.applied = next;
  if (next !== now) node.nodeValue = next;
}

function translateAttributes(element) {
  let states = attrState.get(element);
  for (const attr of ATTRIBUTES) {
    if (!element.hasAttribute(attr)) continue;
    if (attr === "content" && element.tagName !== "META") continue;
    if (!states) {
      states = {};
      attrState.set(element, states);
    }
    const now = element.getAttribute(attr);
    let state = states[attr];
    if (!state || now !== state.applied) {
      state = { original: now, applied: now };
      states[attr] = state;
    }
    const next = translate(state.original);
    state.applied = next;
    if (next !== now) element.setAttribute(attr, next);
  }
}

function translateTree(root) {
  if (root.nodeType === Node.TEXT_NODE) return translateTextNode(root);
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  if (root.closest(SKIP)) return;
  translateAttributes(root);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.nodeType === Node.ELEMENT_NODE && node.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) translateTextNode(node);
    else translateAttributes(node);
  }
}

function applyLanguage() {
  const info = LANGUAGES.find((lang) => lang.code === current) ?? LANGUAGES[0];
  document.documentElement.lang = info.htmlLang;
  translateTree(document.head);
  translateTree(document.body);
  document.querySelectorAll("[data-lang]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.lang === current));
  });
}

function detectLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (LANGUAGES.some((lang) => lang.code === saved)) return saved;
  } catch {
    // Sem acesso ao armazenamento: segue para o idioma do navegador.
  }
  const browser = (navigator.language || "pt").toLowerCase();
  if (browser.startsWith("es")) return "es";
  if (browser.startsWith("en")) return "en";
  return "pt";
}

export function setLanguage(code) {
  if (!LANGUAGES.some((lang) => lang.code === code)) return;
  current = code;
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // Preferência só não fica salva.
  }
  applyLanguage();
}

// Seletor PT / EN / ES e tradução contínua de textos criados ou alterados pelo JS.
export function mountI18n() {
  current = detectLanguage();

  const switcher = document.querySelector("[data-lang-switch]");
  switcher?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-lang]");
    if (button) setLanguage(button.dataset.lang);
  });

  applyLanguage();

  const observer = new MutationObserver((mutations) => {
    if (current === "pt") return;
    for (const mutation of mutations) {
      if (mutation.type === "childList") mutation.addedNodes.forEach(translateTree);
      else if (mutation.type === "characterData") translateTextNode(mutation.target);
      else if (mutation.type === "attributes") translateAttributes(mutation.target);
    }
  });
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRIBUTES,
  });

  return () => observer.disconnect();
}
