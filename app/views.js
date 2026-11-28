// HTML is built exclusively from local deal data. Escape dynamic values
// before inserting them into text, attributes, or links.
import { percentOff, saved, verdictOf } from "./verdict.js";

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const usd = (n) => {
  const value = Number(n);
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

const checkedLine = (iso) =>
  new Date(iso).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Hong_Kong",
  }) + " HKT";

const rankedDeals = (all) =>
  [...all].sort(
    (a, b) =>
      percentOff(b) - percentOff(a) ||
      saved(b) - saved(a) ||
      String(a.id).localeCompare(String(b.id))
  );

const bestValueIds = (all) =>
  new Set(rankedDeals(all).slice(0, 3).map((d) => d.id));

const sumSavingCents = (all) =>
  all.reduce((total, d) => total + Math.round(saved(d) * 100), 0);

export function heroSpotlight(all) {
  const best = rankedDeals(all)[0];
  const totals = new Map();

  for (const d of all) {
    totals.set(d.store, (totals.get(d.store) ?? 0) + Math.round(saved(d) * 100));
  }

  const storeTotals = [...totals.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
  );

  return `<section class="spotlight" aria-labelledby="spotlight-title">
  <div class="spotlight-main">
    <div class="hero-copy">
      <p class="eyebrow"><span class="live-dot" aria-hidden="true"></span> Black Friday / Cyber Monday 2026</p>
      <h2 id="spotlight-title">Big savings.<br><em>Zero guesswork.</em></h2>
      <p class="hero-description">The prices are checked. The verdicts are honest. Find the deals worth your attention, all in one place.</p>
      <p class="hero-total"><strong>${usd(sumSavingCents(all) / 100)}</strong><span>in combined savings<b>across ${all.length} checked deals</b></span></p>
      <div class="countdown-panel">
        <p class="countdown-label"><strong data-countdown-status>Cyber Monday ends in</strong>30 Nov 2026 · 23:59 UTC</p>
        <div class="countdown" role="timer" aria-live="off" aria-label="Time until Cyber Monday ends">
          <div class="time-unit"><strong data-countdown="days">00</strong><span>Days</span></div>
          <div class="time-unit"><strong data-countdown="hours">00</strong><span>Hrs</span></div>
          <div class="time-unit"><strong data-countdown="minutes">00</strong><span>Min</span></div>
          <div class="time-unit"><strong data-countdown="seconds">00</strong><span>Sec</span></div>
        </div>
      </div>
    </div>
    ${best ? `<article class="featured-deal" aria-labelledby="featured-title">
      <div class="featured-header"><span class="featured-label">★ The biggest price cut</span><span class="store">${escape(best.store)}</span></div>
      <h3 id="featured-title"><a href="#/deal/${encodeURIComponent(best.id)}">${escape(best.title)}</a></h3>
      <div class="featured-pricing"><strong>${usd(best.price)}</strong><s>${usd(best.was)}</s><span class="off">${percentOff(best)}% off</span></div>
      <p class="featured-saving">That's <strong>${usd(saved(best))} back in your pocket.</strong></p>
      <a class="featured-link" href="#/deal/${encodeURIComponent(best.id)}">See the deal &amp; our verdict <span aria-hidden="true">→</span></a>
    </article>` : ""}
  </div>
  ${storeTotals.length ? `<div class="store-savings">
    <p class="store-savings-heading">Combined savings by store · all ${all.length} deals</p>
    <dl class="store-savings-list">${storeTotals.map(([store, cents]) =>
      `<div class="store-saving"><dt>${escape(store)}</dt><dd>${usd(cents / 100)}</dd></div>`
    ).join("")}</dl>
  </div>` : ""}
</section>`;
}

export function dealCard(d, options = {}) {
  const v = verdictOf(d);
  const pct = percentOff(d);
  const bestValue = options.bestValue === true;

  return `<article class="card verdict-${escape(d.verdict)}${bestValue ? " best-value" : ""}">
  ${bestValue ? '<span class="value-ribbon">★ BEST VALUE</span>' : ""}
  <div class="card-top"><span class="store">${escape(d.store)}</span><span class="cat">${escape(d.category)}</span></div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <p class="price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${pct}% off</span></p>
  <p class="save">You save <strong>${usd(saved(d))}</strong></p>
  <p class="verdict"><span class="verdict-title"><span class="mark" aria-hidden="true">${escape(v.mark)}</span><strong>${escape(v.label)}</strong></span>${escape(d.evidence)}</p>
  ${d.note ? `<p class="note">${escape(d.note)}</p>` : ""}
  <p class="meta">Checked ${escape(checkedLine(d.checked))} · ${escape(d.source)}</p>
  <p class="buy"><a href="${escape(d.url)}" rel="noopener" target="_blank">View at ${escape(d.store)} <span aria-hidden="true">↗</span></a></p>
</article>`;
}

export function dealRows(deals, all = deals) {
  if (deals.length === 0) {
    return '<p class="empty">No deal matches those filters. Clear the search or pick a smaller discount.</p>';
  }

  const topIds = bestValueIds(all);
  return `<div class="grid">${deals.map((d) =>
    dealCard(d, { bestValue: topIds.has(d.id) })
  ).join("")}</div>`;
}

export function dealPage(d, all) {
  const v = verdictOf(d);
  const pct = percentOff(d);
  const others = all
    .filter((x) => x.store !== d.store && x.category === d.category)
    .slice(0, 3);
  const topIds = bestValueIds(all);

  return `<p><a class="back" href="#/">&larr; All deals</a></p>
<article class="detail verdict-${escape(d.verdict)}">
  <div class="card-top"><span class="store">${escape(d.store)}</span><span class="cat">${escape(d.category)}</span></div>
  <h1>${escape(d.title)}</h1>
  <p class="price big"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${pct}% off</span></p>
  <p class="save">You save <strong>${usd(saved(d))}</strong> off the usual price.</p>
  <p class="verdict"><span class="verdict-title"><span class="mark" aria-hidden="true">${escape(v.mark)}</span><strong>${escape(v.label)}</strong></span>${escape(v.hint)}</p>
  <p class="evidence"><strong>Why:</strong> ${escape(d.evidence)}</p>
  ${d.note ? `<p class="note">${escape(d.note)}</p>` : ""}
  <dl>
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Price checked</dt><dd>${escape(checkedLine(d.checked))}</dd>
    <dt>Read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p class="buy"><a href="${escape(d.url)}" rel="noopener" target="_blank">View it at ${escape(d.store)} <span aria-hidden="true">↗</span></a></p>
  ${others.length ? `<h2>More ${escape(d.category)} deals</h2><div class="grid">${others.map((other) =>
    dealCard(other, { bestValue: topIds.has(other.id) })
  ).join("")}</div>` : ""}
</article>`;
}

export function missingPage() {
  return `<h1>Deal not found</h1><p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
