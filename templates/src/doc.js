/* ===== Document page: TOC from sections, scroll spy ===== */
const nav = document.querySelector(".md-nav");
const sections = [...document.querySelectorAll("section.md-section[id]")];
sections.forEach((s) => {
  const a = document.createElement("a"); a.href = "#" + s.id; a.className = "md-label-large md-state";
  a.textContent = s.querySelector("h2")?.textContent ?? s.id; nav?.appendChild(a);
});
const links = nav ? [...nav.querySelectorAll("a")] : [];
const spy = new IntersectionObserver((entries) => entries.forEach((en) => {
  if (en.isIntersecting) links.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === "#" + en.target.id));
}), { rootMargin: "-80px 0px -60% 0px" });
sections.forEach((s) => spy.observe(s));
await renderDiagrams();
