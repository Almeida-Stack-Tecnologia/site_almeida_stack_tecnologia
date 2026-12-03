// Projetos da Almeida Stack exibidos no carrossel da seção "Projetos".
// Para adicionar um projeto, inclua um objeto nesta lista e coloque as imagens em assets/product/<id>/.
const MINTSKINS = "./assets/product/mintskins";

export const PROJECTS = [
  {
    id: "mintskins",
    name: "MintSkins",
    category: "Produto próprio · Desktop Linux + Web",
    logo: "./assets/logos/partners/mintskins-logo-dark.svg",
    accent: "#ffc400",
    description:
      "App desktop e galeria comunitária para trocar o visual do Linux Mint Cinnamon em um clique: tema, ícones, cursor, fontes, dock e papel de parede, com backup automático.",
    highlights: ["App nativo .deb", "Site em Ruby on Rails", "Login Google e GitHub"],
    url: "https://mintskins.com",
    linkLabel: "mintskins.com",
    images: [
      { src: `${MINTSKINS}/app-inicio.jpg`, alt: "Tela inicial do app MintSkins" },
      { src: `${MINTSKINS}/app-galeria.jpg`, alt: "Galeria de skins do app MintSkins" },
      { src: `${MINTSKINS}/skin-elk.jpg`, alt: "Linux Mint com a skin Elk Sky Blue Dynamic" },
      { src: `${MINTSKINS}/skin-tahoe-light.jpg`, alt: "Linux Mint com a skin Mac OS Tahoe Light" },
      { src: `${MINTSKINS}/app-atualizacao.jpg`, alt: "Aviso de nova versão no app MintSkins" },
    ],
  },
];
