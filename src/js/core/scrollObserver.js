export function observeSections(sectionIds, onActiveChange) {
  const sections = sectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if (!sections.length) return () => {};

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visible[0]) onActiveChange(visible[0].target.id);
    },
    { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
  );

  sections.forEach((section) => observer.observe(section));
  return () => observer.disconnect();
}

export function observeVisibility(element, onChange) {
  if (!element) return () => {};
  const observer = new IntersectionObserver(
    ([entry]) => onChange(Boolean(entry?.isIntersecting)),
    { threshold: 0.02 }
  );
  observer.observe(element);
  return () => observer.disconnect();
}
