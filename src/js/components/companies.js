import { el, qs, qsa } from "../core/dom.js";
import { COMPANIES } from "../data/companies.js";
import { mountCoverflow } from "./coverflow.js";

const SVG_NS = "http://www.w3.org/2000/svg";

// Insígnias de cada papel: ícone próprio dentro de um emblema.
const ROLES = {
  cliente: {
    label: "Cliente atendido",
    seal: "CLIENTE ATENDIDO",
    icon: '<path d="M8 7V5.5A1.5 1.5 0 0 1 9.5 4h5A1.5 1.5 0 0 1 16 5.5V7M3.5 9.5A2.5 2.5 0 0 1 6 7h12a2.5 2.5 0 0 1 2.5 2.5v8A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-8ZM3.5 12.5h17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  parceira: {
    label: "Empresa parceira",
    seal: "EMPRESA PARCEIRA",
    icon: '<path d="m11 17 2 2a1.4 1.4 0 0 0 2-2m-4 0 2.5 2.5M11 17l-3-3m6 3 1 1a1.4 1.4 0 0 0 2-2l-4.5-4.5-1.8 1.8a2 2 0 0 1-2.8-2.8L10.5 7l-1-1-6 6 3 3M14 7.5l2-2 5 5-3 3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  },
};

function svg(markup, className) {
  const node = document.createElementNS(SVG_NS, "svg");
  node.setAttribute("viewBox", "0 0 24 24");
  node.setAttribute("fill", "none");
  node.setAttribute("aria-hidden", "true");
  if (className) node.setAttribute("class", className);
  node.innerHTML = markup;
  return node;
}

// Selo circular com o texto dos papéis girando em volta de uma estrela.
function createSeal(company) {
  const text = company.roles.map((role) => ROLES[role]?.seal ?? role.toUpperCase()).join(" • ") + " • ";
  const id = `seal-path-${company.id}`;
  const seal = document.createElementNS(SVG_NS, "svg");
  seal.setAttribute("viewBox", "0 0 100 100");
  seal.setAttribute("class", "company-seal");
  seal.setAttribute("aria-hidden", "true");
  seal.innerHTML = `
    <defs><path id="${id}" d="M50 50 m-36 0 a36 36 0 1 1 72 0 a36 36 0 1 1 -72 0"/></defs>
    <circle cx="50" cy="50" r="48" class="company-seal__bg"/>
    <circle cx="50" cy="50" r="26" class="company-seal__core"/>
    <g class="company-seal__text"><text><textPath href="#${id}" textLength="224" lengthAdjust="spacingAndGlyphs">${text}</textPath></text></g>
    <path class="company-seal__star" d="m50 38 3.5 7.2 7.9 1.1-5.7 5.6 1.3 7.9L50 56.1l-7 3.7 1.3-7.9-5.7-5.6 7.9-1.1L50 38Z"/>`;
  return seal;
}

function createRole(role) {
  const info = ROLES[role] ?? { label: role, icon: "" };
  return el("li", { class: `insignia insignia--${role}` }, [
    el("span", { class: "insignia__emblem" }, [svg(info.icon)]),
    el("span", { class: "insignia__label", text: info.label }),
  ]);
}

function createCompanyCard(company) {
  return el("article", {
    class: "cf__slide company-card",
    style: `--tone:${company.tone}`,
    dataset: { cfSlide: "", cfLabel: company.name, roles: company.roles.join(" ") },
  }, [
    el("div", { class: "company-card__inner tilt" }, [
      el("div", { class: "company-card__logo" }, [
        el("img", { src: company.logo, alt: company.name, loading: "lazy", width: 320, height: 129, draggable: "false" }),
        createSeal(company),
      ]),
      el("ul", { class: "company-card__roles" }, company.roles.map(createRole)),
      el("h3", { class: "company-card__name", text: company.name }),
      el("p", { class: "company-card__area", text: company.area }),
      el("p", { class: "company-card__desc", text: company.description }),
      el("a", { class: "link-arrow link-arrow--dark", href: company.url, target: "_blank", rel: "noopener noreferrer" }, [
        company.linkLabel,
        el("span", { "aria-hidden": "true", text: "↗" }),
      ]),
    ]),
  ]);
}

function setCounter(key, total, singular, plural) {
  const counter = qs(`[data-count-${key}]`);
  if (!counter) return;
  counter.dataset.count = String(total);
  counter.textContent = String(total);
  const label = qs(`[data-label-${key}]`);
  if (label) label.textContent = total === 1 ? singular : plural;
}

// Renderiza as empresas, liga os filtros (Todos / Clientes / Parceiras) e atualiza os contadores.
export function mountCompanies(root) {
  if (!root) return () => {};

  const stage = qs("[data-cf-stage]", root);
  const invite = qs("[data-company-invite]", root);
  COMPANIES.map(createCompanyCard).forEach((card) => stage.insertBefore(card, invite));

  const count = (role) => COMPANIES.filter((company) => company.roles.includes(role)).length;
  const totals = { todos: COMPANIES.length, cliente: count("cliente"), parceira: count("parceira") };
  setCounter("clients", totals.cliente, "cliente atendido", "clientes atendidos");
  setCounter("partners", totals.parceira, "empresa parceira", "empresas parceiras");

  const coverflow = mountCoverflow(root, { autoplay: 0, spread: 1.04, angle: 18 });

  const filters = qsa("[data-company-filter]");
  filters.forEach((button) => {
    const key = button.dataset.companyFilter;
    const counter = qs(".company-filter__count", button);
    if (counter) counter.textContent = String(totals[key] ?? 0);

    button.addEventListener("click", () => {
      filters.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      qsa(".company-card[data-roles]", root).forEach((card) => {
        card.hidden = key !== "todos" && !card.dataset.roles.split(" ").includes(key);
      });
      coverflow.refresh?.();
    });
  });

  return coverflow;
}
