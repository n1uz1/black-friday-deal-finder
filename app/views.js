// Views for Bargain Beacon: turns deal objects into HTML strings.
// The list page and the detail page share these renderers, and main.js
// only wires up events and routing. No DOM is touched here — these
// functions return strings, which keeps them easy to test.

import { percentOff, saved, verdictOf } from "./verdict.js";
import { sameProductAcrossStores } from "./filters.js";

export function money(amount) {
  return "$" + Number(amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Escape the few deal fields that come from data.js before they land in
// HTML, so a stray quote in a product name can never break the page.
export function esc(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// The three deepest percentage cuts get the BEST VALUE ribbon.
export function bestValueIds(deals) {
  return [...deals]
    .sort((a, b) => percentOff(b) - percentOff(a) || saved(b) - saved(a))
    .slice(0, 3)
    .map((d) => d.id);
}

export function dealCard(deal, ribbons) {
  const pct = percentOff(deal);
  const save = saved(deal);
  const v = verdictOf(deal);
  const ribbon = ribbons.has(deal.id)
    ? '<span class="ribbon">Best value</span>'
    : "";
  const note = deal.note
    ? `<p class="deal-note">${esc(deal.note)}</p>`
    : "";
  return `<li class="deal-card${ribbon ? " has-ribbon" : ""}">${ribbon}
  <h3><a href="#/deal/${esc(deal.id)}">${esc(deal.title)}</a></h3>
  <p class="deal-meta"><span class="deal-store">${esc(deal.store)}</span> · ${esc(deal.category)}</p>
  <p class="deal-prices">
    <span class="deal-now">${money(deal.price)}</span>
    <span class="deal-was">${money(deal.was)}</span>
    <span class="deal-off">${pct}% off</span>
    <span class="deal-save">Save ${money(save)}</span>
  </p>
  <p class="deal-evidence">${esc(deal.evidence)}</p>
  ${note}
  <div class="deal-foot">
    <span class="verdict verdict-${esc(deal.verdict)}" title="${esc(v.hint)}">${esc(v.mark)} ${esc(v.label)}</span>
    <a class="deal-link" href="${esc(deal.url)}" target="_blank" rel="noopener">See it at ${esc(deal.store)} →</a>
  </div>
</li>`;
}

export function renderList(shown, total) {
  if (shown.length === 0) {
    return `<div class="empty"><strong>No deals match those filters.</strong>
    Try widening the discount, clearing the search, or picking another store.</div>`;
  }
  const ribbons = new Set(bestValueIds(shown));
  const cards = shown.map((d) => dealCard(d, ribbons)).join("\n");
  return `<ul class="deal-grid">${cards}</ul>`;
}

// Hero spotlight: the single biggest dollar saving in the sale, with a
// live countdown to the end of Cyber Monday. Computed from the deals, so
// it stays right even if the data changes.
export function renderHero(deals, now) {
  const best = [...deals].sort((a, b) => saved(b) - saved(a))[0];
  if (!best) return "";
  const pct = percentOff(best);
  const total = deals.reduce((sum, d) => sum + saved(d), 0);
  const left = countdownParts(now);
  return `<section class="hero" aria-label="Best deal of the sale">
  <div class="hero-card">
    <div>
      <p class="hero-eyebrow">Biggest saving in the sale</p>
      <h2><a href="#/deal/${esc(best.id)}">${esc(best.title)}</a></h2>
      <p class="hero-prices">
        <span class="hero-now">${money(best.price)}</span>
        <span class="hero-was">${money(best.was)}</span>
        <span class="hero-off">${pct}% off · save ${money(saved(best))}</span>
      </p>
      <p class="hero-evidence">${esc(best.evidence)}</p>
      <p class="hero-store">${esc(best.store)} · ${esc(best.source)}</p>
      <p class="hero-total">All ${deals.length} checked deals together save <strong>${money(total)}</strong></p>
    </div>
    <div class="countdown" role="timer" aria-label="Time left in the sale">
      <p class="countdown-label">Cyber Monday ends in</p>
      <div class="countdown-digits">
        <span class="countdown-unit"><b id="cd-days">${left.days}</b><span>days</span></span>
        <span class="countdown-unit"><b id="cd-hours">${left.hours}</b><span>hrs</span></span>
        <span class="countdown-unit"><b id="cd-mins">${left.mins}</b><span>min</span></span>
        <span class="countdown-unit"><b id="cd-secs">${left.secs}</b><span>sec</span></span>
      </div>
    </div>
  </div>
</section>`;
}

// Cyber Monday 2026 ends 30 Nov 23:59:59 UTC. Returns zero-padded parts,
// or all zeros once the sale is over.
export const SALE_END = Date.UTC(2026, 10, 30, 23, 59, 59);

export function countdownParts(now) {
  const diff = Math.max(0, SALE_END - now.getTime());
  const pad = (n) => String(n).padStart(2, "0");
  return {
    days: Math.floor(diff / 86400000),
    hours: pad(Math.floor(diff / 3600000) % 24),
    mins: pad(Math.floor(diff / 60000) % 60),
    secs: pad(Math.floor(diff / 1000) % 60),
  };
}

// Per-store saving totals, biggest saver first.
export function renderStoreTotals(deals) {
  const byStore = new Map();
  for (const d of deals) {
    const row = byStore.get(d.store) ?? { total: 0, count: 0 };
    row.total += saved(d);
    row.count += 1;
    byStore.set(d.store, row);
  }
  const rows = [...byStore.entries()]
    .sort((a, b) => b[1].total - a[1].total)
    .map(
      ([store, row]) =>
        `<li><span class="store-name">${esc(store)}</span>
        <span class="store-save">${money(row.total)} saved</span>
        <span class="store-count">${row.count} deal${row.count === 1 ? "" : "s"}</span></li>`
    )
    .join("\n");
  return `<section class="store-totals" aria-label="Savings by store">
  <h2>Where the savings are</h2>
  <ul class="store-grid">${rows}</ul>
</section>`;
}

// One deal on its own page, with the evidence and the source, plus any
// other listing of a similar product in the sale.
export function renderDetail(deal, deals) {
  const pct = percentOff(deal);
  const v = verdictOf(deal);
  const note = deal.note
    ? `<p class="deal-note">${esc(deal.note)}</p>`
    : "";
  const others = sameProductAcrossStores(deals, deal.title).filter(
    (d) => d.id !== deal.id
  );
  const related =
    others.length === 0
      ? ""
      : `<div class="related"><h3>Similar in this sale</h3>
  <ul class="deal-grid">${others
    .map((d) => dealCard(d, new Set()))
    .join("\n")}</ul></div>`;
  return `<div class="detail">
  <a class="back-link" href="#/">← All deals</a>
  <article class="detail-card">
    <h2>${esc(deal.title)}</h2>
    <p class="deal-meta"><span class="deal-store">${esc(deal.store)}</span> · ${esc(deal.category)}</p>
    <p class="deal-prices">
      <span class="deal-now">${money(deal.price)}</span>
      <span class="deal-was">${money(deal.was)}</span>
      <span class="deal-off">${pct}% off</span>
      <span class="deal-save">Save ${money(saved(deal))}</span>
    </p>
    <ul class="detail-rows">
      <li><span class="row-label">Verdict</span><span class="row-value verdict verdict-${esc(deal.verdict)}">${esc(v.mark)} ${esc(v.label)}</span></li>
      <li><span class="row-label">Why this verdict</span><span class="row-value">${esc(deal.evidence)}</span></li>
      <li><span class="row-label">Source</span><span class="row-value">${esc(deal.source)}</span></li>
      <li><span class="row-label">Checked</span><span class="row-value">28 Nov 2026, 07:30 HKT</span></li>
    </ul>
    <p class="deal-evidence">${esc(deal.evidence)}</p>
    ${note}
    <div class="detail-actions">
      <a class="btn" href="${esc(deal.url)}" target="_blank" rel="noopener">See it at ${esc(deal.store)} →</a>
      <a class="btn btn-ghost" href="#/">← Back to all deals</a>
    </div>
  </article>
  ${related}
</div>`;
}
