// Case filter
const tabs = document.querySelectorAll(".filter button");
const cases = document.querySelectorAll(".case");
tabs.forEach((tab) => tab.addEventListener("click", () => {
  tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
  cases.forEach((c) => { c.hidden = tab.dataset.filter !== "all" && c.dataset.cat !== tab.dataset.filter; });
}));

// Active section in top nav and step index
const mark = (links, id) => links.forEach((a) => a.setAttribute("aria-current", String(a.getAttribute("href") === "#" + id)));
const spy = (links) => {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) mark(links, e.target.id); });
  }, { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((a) => { const t = document.querySelector(a.getAttribute("href")); if (t) io.observe(t); });
};
spy([...document.querySelectorAll(".nav a")]);
spy([...document.querySelectorAll(".step-index a")]);

// Gentle reveal as content enters; skipped under reduced motion
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const items = document.querySelectorAll(".what-block, .cell, .belief-list li, .why-item, .step, .learn-list li, .care-list div");
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  items.forEach((el) => { el.classList.add("reveal"); io.observe(el); });
}
