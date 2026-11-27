// Bargain Beacon: the deal finder. List page with live search and filters,
// one page per deal on hash routes. Everything runs from the site's own
// files; the deals are in data.js, so no network request is ever made.
//
//   #/            the list, with search + filters
//   #/deal/<id>   one deal
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals, CATEGORIES, STORES, CHECKED_LABEL } from "./data.js";
import { applyFilters } from "./filters.js";
import { dealRows, dealPage, missingPage } from "./views.js";

const app = document.getElementById("app");
const searchInput = document.getElementById("search");
const categorySelect = document.getElementById("category");
const storeSelect = document.getElementById("store");
const discountSelect = document.getElementById("discount");
const sortSelect = document.getElementById("sort");
const countLine = document.getElementById("count");
const controls = document.getElementById("controls");

function fillSelect(select, values) {
  for (const v of values) {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    select.appendChild(opt);
  }
}
fillSelect(categorySelect, CATEGORIES);
fillSelect(storeSelect, STORES);

// A link can pre-set the filters, e.g. ?category=TVs&discount=50&sort=saving
// — handy for sharing "the 50%-off TVs" and for screenshots.
const params = new URLSearchParams(location.search);
const preset = (el, key) => {
  const v = params.get(key);
  if (v !== null && [...el.options].some((o) => o.value === v)) el.value = v;
};
searchInput.value = params.get("q") ?? "";
preset(categorySelect, "category");
preset(storeSelect, "store");
preset(discountSelect, "discount");
preset(sortSelect, "sort");

function currentFilters() {
  return {
    query: searchInput.value,
    category: categorySelect.value,
    store: storeSelect.value,
    minDiscount: discountSelect.value,
    sort: sortSelect.value,
  };
}

function renderList() {
  const shown = applyFilters(deals, currentFilters());
  countLine.textContent = `Showing ${shown.length} of ${deals.length} deals · prices checked ${CHECKED_LABEL}`;
  app.innerHTML = dealRows(shown);
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  const isDetail = Boolean(match);
  controls.style.display = isDetail ? "none" : "";
  if (isDetail) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | Bargain Beacon`;
    countLine.textContent = "";
    app.innerHTML = found ? dealPage(found, deals) : missingPage();
  } else {
    document.title = "Bargain Beacon — Black Friday Deal Finder";
    renderList();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

for (const el of [searchInput, categorySelect, storeSelect, discountSelect, sortSelect]) {
  el.addEventListener("input", () => {
    if (!location.hash.startsWith("#/deal/")) renderList();
  });
}

window.addEventListener("hashchange", render);
render();
