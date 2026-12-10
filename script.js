"use strict";

const papers = Array.from(document.querySelectorAll("#paper-list .paper"));
const filters = Array.from(document.querySelectorAll(".filter"));
const search = document.querySelector("#paper-search");
const emptyState = document.querySelector("#empty-results");
const resultCount = document.querySelector("#result-count");
const showAllRow = document.querySelector("#all-papers-row");
const dialog = document.querySelector("#method-dialog");
const mobileNav = document.querySelector("#mobile-nav");
const navToggle = document.querySelector(".nav-toggle");
const desktopLinks = Array.from(document.querySelectorAll(".desktop-nav a"));
const sections = [...desktopLinks.map(link => document.querySelector(link.hash)), document.querySelector("#contact")];

let activeGroup = "selected";
let widenedForSearch = false;
let methodTrigger = null;

function normalize(text) {
  return text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

const searchIndex = new Map(papers.map(paper => {
  const text = [
    paper.querySelector(".paper-title").textContent,
    paper.querySelector(".paper-summary").textContent,
    paper.querySelector(".authors").dataset.full,
    paper.querySelector(".paper-meta").textContent,
    paper.dataset.keywords,
    paper.dataset.kind,
    paper.id.slice(5)
  ].join(" ");
  return [paper, normalize(text)];
}));

function showPapers() {
  const terms = normalize(search.value).split(" ").filter(Boolean);
  let visible = 0;
  for (const paper of papers) {
    const inGroup = activeGroup === "all" ||
      (activeGroup === "selected" ? paper.hasAttribute("data-selected") : activeGroup === paper.dataset.kind);
    const matches = inGroup && terms.every(term => searchIndex.get(paper).includes(term));
    paper.hidden = !matches;
    if (matches) visible += 1;
  }
  filters.forEach(filter => filter.setAttribute("aria-pressed", String(filter.dataset.group === activeGroup)));
  emptyState.hidden = visible !== 0;
  showAllRow.hidden = activeGroup !== "selected" || terms.length > 0;
  const groupLabel = activeGroup === "selected" ? " selected" : "";
  const searchLabel = search.value.trim() ? ' matching “' + search.value.trim() + '”' : "";
  resultCount.textContent = visible + groupLabel + (visible === 1 ? " work" : " works") + searchLabel + ".";
}

function setGroup(group, clearQuery = false) {
  activeGroup = group;
  widenedForSearch = false;
  if (clearQuery) search.value = "";
  showPapers();
}

filters.forEach(filter => {
  filter.addEventListener("click", () => setGroup(filter.dataset.group, filter.dataset.group === "selected"));
});
search.addEventListener("input", () => {
  if (activeGroup === "selected" && search.value.trim()) {
    activeGroup = "all";
    widenedForSearch = true;
  } else if (widenedForSearch && !search.value.trim()) {
    activeGroup = "selected";
    widenedForSearch = false;
  }
  showPapers();
});
document.querySelector("[data-reset]").addEventListener("click", () => {
  setGroup("all", true);
  search.focus();
});
document.querySelector("#show-all").addEventListener("click", () => {
  setGroup("all", true);
  document.querySelector("#publications").scrollIntoView();
  filters.find(filter => filter.dataset.group === "all").focus({preventScroll: true});
});

function setMenu(open) {
  mobileNav.hidden = !open;
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  navToggle.querySelector("use").setAttribute("href", open ? "#i-close" : "#i-menu");
}
navToggle.addEventListener("click", () => setMenu(mobileNav.hidden));
mobileNav.addEventListener("click", event => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("click", event => {
  if (!mobileNav.hidden && !event.target.closest(".masthead")) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !mobileNav.hidden) {
    setMenu(false);
    navToggle.focus();
  }
});
window.matchMedia("(min-width: 641px)").addEventListener("change", event => {
  if (event.matches) setMenu(false);
});

function updateNav() {
  const line = document.querySelector(".masthead").offsetHeight + 70;
  let current = sections[0];
  sections.forEach(section => {
    if (section.getBoundingClientRect().top <= line) current = section;
  });
  desktopLinks.forEach(link => {
    if (link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
let navFrame = 0;
window.addEventListener("scroll", () => {
  if (navFrame) return;
  navFrame = requestAnimationFrame(() => {
    navFrame = 0;
    updateNav();
  });
}, {passive: true});

function openPaper(paper, trigger) {
  methodTrigger = trigger;
  document.querySelector("#dialog-meta").textContent =
    paper.querySelector(".venue").textContent + " · " + paper.querySelector("time").textContent;
  document.querySelector("#method-title").textContent = paper.querySelector(".paper-title").textContent.trim();
  document.querySelector("#dialog-authors").textContent = paper.querySelector(".authors").dataset.full;
  document.querySelector("#dialog-summary").textContent = paper.querySelector(".paper-summary").textContent;
  document.querySelector("#dialog-figure").replaceChildren(paper.querySelector(".figures-template").content.cloneNode(true));
  document.querySelector("#dialog-details").replaceChildren(paper.querySelector(".details-template").content.cloneNode(true));
  const actions = Array.from(paper.querySelectorAll(".paper-actions a:not([data-open-paper])"), link => link.cloneNode(true));
  document.querySelector("#dialog-actions").replaceChildren(...actions);
  dialog.showModal();
  document.body.classList.add("dialog-open");
  dialog.scrollTop = 0;
  document.querySelector("#dialog-close").focus({preventScroll: true});
}

document.querySelector("#paper-list").addEventListener("click", event => {
  const trigger = event.target.closest("a[data-open-paper]");
  if (!trigger || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || typeof dialog.showModal !== "function") return;
  event.preventDefault();
  openPaper(trigger.closest(".paper"), trigger);
});
dialog.addEventListener("click", event => {
  if (event.target === dialog) {
    dialog.close();
    return;
  }
  const choice = event.target.closest("[data-view]");
  if (!choice) return;
  dialog.querySelectorAll("[data-view]").forEach(button =>
    button.setAttribute("aria-pressed", String(button === choice)));
  dialog.querySelectorAll("[data-figure]").forEach(figure => {
    figure.hidden = figure.dataset.figure !== choice.dataset.view;
  });
});
document.querySelector("#dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  document.body.classList.remove("dialog-open");
  if (methodTrigger && !methodTrigger.closest("[hidden]")) methodTrigger.focus({preventScroll: true});
  methodTrigger = null;
});

function revealAnchor() {
  const anchor = document.getElementById(location.hash.slice(1));
  if (!anchor) return;
  if (anchor.matches(".paper") && anchor.hidden) {
    setGroup("all", true);
    anchor.scrollIntoView();
  }
  const details = anchor.closest("details");
  if (details && !details.open) {
    details.open = true;
    anchor.scrollIntoView();
  }
}

showPapers();
document.documentElement.classList.add("enhanced");
revealAnchor();
updateNav();
window.addEventListener("hashchange", revealAnchor);
