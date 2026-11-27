// HTML for the deal finder, built from the deal data. Every value is
// escaped before it goes into the page. No network loads: links out to a
// store are plain <a href> links, never fetched by the site.

import { percentOff, saved, verdictOf } from "./verdict.js";

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) =>
  `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const checkedLine = (iso) =>
  new Date(iso).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Hong_Kong",
  }) + " HKT";

export function dealCard(d) {
  const v = verdictOf(d);
  const pct = percentOff(d);
  return `<article class="card verdict-${escape(d.verdict)}">
  <div class="card-top"><span class="store">${escape(d.store)}</span><span class="cat">${escape(d.category)}</span></div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <p class="price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${pct}% off</span></p>
  <p class="save">You save ${usd(saved(d))}</p>
  <p class="verdict"><span class="mark">${escape(v.mark)}</span> <strong>${escape(v.label)}</strong> — ${escape(d.evidence)}</p>
  ${d.note ? `<p class="note">${escape(d.note)}</p>` : ""}
  <p class="meta">Checked ${checkedLine(d.checked)} · ${escape(d.source)}</p>
  <p class="buy"><a href="${escape(d.url)}" rel="noopener" target="_blank">View at ${escape(d.store)} ↗</a></p>
</article>`;
}

export function dealRows(deals) {
  if (deals.length === 0) {
    return '<p class="empty">No deal matches those filters. Clear the search or pick a smaller discount.</p>';
  }
  return `<div class="grid">${deals.map(dealCard).join("")}</div>`;
}

export function dealPage(d, all) {
  const v = verdictOf(d);
  const pct = percentOff(d);
  const others = all.filter((x) => x.store !== d.store && x.category === d.category).slice(0, 3);
  return `<p><a class="back" href="#/">&larr; All deals</a></p>
<article class="detail verdict-${escape(d.verdict)}">
  <div class="card-top"><span class="store">${escape(d.store)}</span><span class="cat">${escape(d.category)}</span></div>
  <h1>${escape(d.title)}</h1>
  <p class="price big"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${pct}% off</span></p>
  <p class="save">You save ${usd(saved(d))} off the usual price.</p>
  <p class="verdict"><span class="mark">${escape(v.mark)}</span> <strong>${escape(v.label)}</strong> — ${escape(v.hint)}</p>
  <p class="evidence">Why: ${escape(d.evidence)}</p>
  ${d.note ? `<p class="note">${escape(d.note)}</p>` : ""}
  <dl>
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Price checked</dt><dd>${checkedLine(d.checked)}</dd>
    <dt>Read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p class="buy"><a href="${escape(d.url)}" rel="noopener" target="_blank">View it at ${escape(d.store)} ↗</a></p>
  ${others.length ? `<h2>More ${escape(d.category)} deals</h2><div class="grid">${others.map(dealCard).join("")}</div>` : ""}
</article>`;
}

export function missingPage() {
  return `<h1>Deal not found</h1><p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
