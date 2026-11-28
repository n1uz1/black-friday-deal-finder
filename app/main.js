// Bargain Beacon — wiring only. Rendering lives in views.js, filtering
// and sorting in filters.js, verdict maths in verdict.js. This file reads
// the controls, keeps the current filter state, renders the list or a
// detail page, and ticks the Cyber Monday countdown once a second.

import { deals, CATEGORIES, STORES, CHECKED_LABEL } from "./data.js";
import { applyFilters } from "./filters.js";
import { renderList, renderDetail, renderHero, renderStoreTotals, countdownParts, SALE_END } from "./views.js";

const app = document.getElementById("app");
const countLine = document.getElementById("count");
const searchBox = document.getElementById("search");
const categoryBox = document.getElementById("category");
const storeBox = document.getElementById("store");
const discountBox = document.getElementById("discount");
const sortBox = document.getElementById("sort");

const state = {
  query: "",
  category: "All",
  store: "All",
  minDiscount: 0,
  sort: "discount",
};

// Total saving across all 30 deals, shown in the page title area.
export function totalSaving(list) {
  return list.reduce((sum, d) => sum + (d.was - d.price), 0);
}

function fillSelect(box, values) {
  for (const value of values) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    box.appendChild(option);
  }
}

// The hero and the store totals sit above the deal list and are rendered
// once from the full, unfiltered data — they describe the whole sale.
function renderIntro() {
  const main = document.querySelector("main");
  const hero = document.createElement("div");
  hero.innerHTML = renderHero(deals, new Date());
  main.insertAdjacentElement("beforebegin", hero.firstElementChild);
  const totals = document.createElement("div");
  totals.innerHTML = renderStoreTotals(deals);
  main.insertAdjacentElement("beforebegin", totals.firstElementChild);
}

function tickCountdown() {
  const parts = countdownParts(new Date());
  const set = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };
  set("cd-days", parts.days);
  set("cd-hours", parts.hours);
  set("cd-mins", parts.mins);
  set("cd-secs", parts.secs);
}

function render() {
  const hash = window.location.hash;
  const match = hash.match(/^#\/deal\/([\w-]+)$/);
  const controls = document.getElementById("controls");
  const stats = document.querySelector(".stats");
  const hero = document.querySelector(".hero");
  const totals = document.querySelector(".store-totals");

  if (match) {
    const deal = deals.find((d) => d.id === match[1]);
    if (deal) {
      if (controls) controls.style.display = "none";
      if (stats) stats.style.display = "none";
      if (hero) hero.style.display = "none";
      if (totals) totals.style.display = "none";
      countLine.textContent = "";
      app.innerHTML = renderDetail(deal, deals);
      document.title = `${deal.title} — Bargain Beacon`;
      window.__shotReady = true;
      window.scrollTo(0, 0);
      return;
    }
  }

  // List view: controls and intro sections visible again.
  if (controls) controls.style.display = "";
  if (stats) stats.style.display = "";
  if (hero) hero.style.display = "";
  if (totals) totals.style.display = "";
  const shown = applyFilters(deals, state);
  app.innerHTML = renderList(shown, deals.length);
  const line = document.getElementById("count");
  if (line) line.textContent = `Showing ${shown.length} of ${deals.length} deals — checked ${CHECKED_LABEL}`;
  document.title = "Bargain Beacon — Black Friday Deal Finder";
  window.__shotReady = true;
}

function readControls() {
  state.query = searchBox.value;
  state.category = categoryBox.value;
  state.store = storeBox.value;
  state.minDiscount = Number(discountBox.value);
  state.sort = sortBox.value;
  render();
}

fillSelect(categoryBox, CATEGORIES);
fillSelect(storeBox, STORES);
renderIntro();
render();

searchBox.addEventListener("input", readControls);
categoryBox.addEventListener("change", readControls);
storeBox.addEventListener("change", readControls);
discountBox.addEventListener("change", readControls);
sortBox.addEventListener("change", readControls);
window.addEventListener("hashchange", render);

// Keep the countdown honest: refresh it every second until the sale ends.
setInterval(() => {
  if (Date.now() < SALE_END) tickCountdown();
}, 1000);
