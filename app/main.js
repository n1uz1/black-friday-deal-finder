// Bargain Beacon: local data, live filters, and hash-based deal pages.
// window.__shotReady signals that the current view is ready to capture.
import { deals, CATEGORIES, STORES, CHECKED_LABEL } from "./data.js";
import { applyFilters } from "./filters.js";
import { percentOff, saved } from "./verdict.js";
import { heroSpotlight, dealRows, dealPage, missingPage } from "./views.js";

const app = document.getElementById("app");
const searchInput = document.getElementById("search");
const categorySelect = document.getElementById("category");
const storeSelect = document.getElementById("store");
const discountSelect = document.getElementById("discount");
const sortSelect = document.getElementById("sort");
const countLine = document.getElementById("count");
const controls = document.getElementById("controls");

window.__shotReady = false;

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

// Preserve query-string presets and the existing filter values.
const params = new URLSearchParams(location.search);
const preset = (el, key) => {
  const v = params.get(key);
  if (v !== null && [...el.options].some((o) => o.value === v)) {
    el.value = v;
  }
};

searchInput.value = params.get("q") ?? "";
preset(categorySelect, "category");
preset(storeSelect, "store");
preset(discountSelect, "discount");
preset(sortSelect, "sort");

// Correct the existing summary from the same data used by the cards.
const summaryValues = [
  String(deals.length),
  String(new Set(deals.map((d) => d.store)).size),
  `${deals.length ? Math.max(...deals.map(percentOff)) : 0}%`,
  `$${(deals.length ? Math.max(...deals.map(saved)) : 0).toLocaleString("en-US", {
    maximumFractionDigits: 2,
  })}`,
];

document.querySelectorAll(".stats .stat strong").forEach((node, index) => {
  if (index < summaryValues.length) node.textContent = summaryValues[index];
});

// Keep the overview above the filtering tools and outside the results
// container so typing never rebuilds the hero or resets its timer.
const heroHost = document.createElement("div");
heroHost.id = "hero";
heroHost.innerHTML = heroSpotlight(deals);
controls.before(heroHost);

const deadline = Date.UTC(2026, 10, 30, 23, 59, 0);
const countdownNodes = {
  days: heroHost.querySelector('[data-countdown="days"]'),
  hours: heroHost.querySelector('[data-countdown="hours"]'),
  minutes: heroHost.querySelector('[data-countdown="minutes"]'),
  seconds: heroHost.querySelector('[data-countdown="seconds"]'),
};
const countdownStatus = heroHost.querySelector("[data-countdown-status]");
const countdownTimer = heroHost.querySelector('[role="timer"]');

function updateCountdown() {
  const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  const parts = {
    days: Math.floor(remaining / 86400),
    hours: Math.floor((remaining % 86400) / 3600),
    minutes: Math.floor((remaining % 3600) / 60),
    seconds: remaining % 60,
  };

  for (const [key, value] of Object.entries(parts)) {
    const node = countdownNodes[key];
    const text = String(value).padStart(2, "0");
    if (node && node.textContent !== text) node.textContent = text;
  }

  const status = remaining > 0 ? "Cyber Monday ends in" : "Cyber Monday has ended";
  if (countdownStatus && countdownStatus.textContent !== status) {
    countdownStatus.textContent = status;
  }
  if (countdownTimer) {
    countdownTimer.setAttribute(
      "aria-label",
      remaining > 0
        ? `${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes, ${parts.seconds} seconds until Cyber Monday ends`
        : "Cyber Monday 2026 has ended"
    );
  }
}

updateCountdown();
window.setInterval(updateCountdown, 1000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateCountdown();
});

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
  window.__shotReady = false;
  const shown = applyFilters(deals, currentFilters());
  countLine.textContent = `Showing ${shown.length} of ${deals.length} deals · prices checked ${CHECKED_LABEL}`;
  app.innerHTML = dealRows(shown, deals);
  window.__shotReady = true;
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  const isDetail = Boolean(match);

  controls.style.display = isDetail ? "none" : "";
  heroHost.hidden = isDetail;

  if (isDetail) {
    let id;
    try {
      id = decodeURIComponent(match[1]);
    } catch {
      id = null;
    }
    const found = deals.find((d) => d.id === id);
    document.title = `${found ? found.title : "Not found"} | Bargain Beacon`;
    countLine.textContent = "";
    app.innerHTML = found ? dealPage(found, deals) : missingPage();
  } else {
    document.title = "Bargain Beacon — Black Friday Deal Finder";
    updateCountdown();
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
