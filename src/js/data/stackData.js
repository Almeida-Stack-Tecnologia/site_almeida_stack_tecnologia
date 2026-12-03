const STACK_ICONS = "./assets/logos/stack";

// Logos oficiais: Devicon (devicon.dev) e Simple Icons (simpleicons.org).
export const STACK_ROWS = [
  [
    { name: "Ruby", icon: "ruby-original.svg" },
    { name: "Ruby on Rails", icon: "rails-plain.svg" },
    { name: "Python", icon: "python-original.svg" },
    { name: "Java", icon: "java-original.svg" },
    { name: "Spring Boot", icon: "spring-original.svg" },
    { name: "Dart", icon: "dart-original.svg" },
    { name: "Flutter", icon: "flutter-original.svg" },
    { name: "JavaScript", icon: "javascript-original.svg" },
    { name: "Vue.js", icon: "vuejs-original.svg" },
    { name: "HTML5", icon: "html5-original.svg" },
    { name: "CSS3", icon: "css3-original.svg" },
    { name: "Godot", icon: "godot-original.svg" },
  ],
  [
    { name: "AWS", icon: "aws.svg", wide: true },
    { name: "Oracle Cloud", icon: "oracle-original.svg" },
    { name: "Google", icon: "google-original.svg" },
    { name: "Eclipse Adoptium", icon: "si-eclipseadoptium.svg" },
    { name: "Neon", icon: "si-neon.svg" },
    { name: "PostgreSQL", icon: "postgresql-original.svg" },
    { name: "Vercel", icon: "vercel-original.svg" },
    { name: "Render", icon: "si-render.svg" },
    { name: "Hostinger", icon: "si-hostinger.svg" },
    { name: "Docker", icon: "docker-original.svg" },
    { name: "GitHub", icon: "github-original.svg" },
    { name: "Arduino", icon: "arduino-original.svg" },
    { name: "Espressif ESP32", icon: "si-espressif.svg" },
    { name: "C++", icon: "cplusplus-original.svg" },
  ],
].map((row) => row.map((item) => ({ ...item, src: `${STACK_ICONS}/${item.icon}` })));
