// Filtering and sorting for the deal list. Pure functions, no DOM here,
// so the list page and the detail page share exactly the same rules.

import { percentOff, saved } from "./verdict.js";

export function applyFilters(deals, opts) {
  const query = (opts.query ?? "").trim().toLowerCase();
  const category = opts.category ?? "All";
  const store = opts.store ?? "All";
  const minDiscount = Number(opts.minDiscount ?? 0);
  const sort = opts.sort ?? "discount";

  const kept = deals.filter((d) => {
    if (category !== "All" && d.category !== category) return false;
    if (store !== "All" && d.store !== store) return false;
    if (percentOff(d) < minDiscount) return false;
    if (query !== "") {
      const hay = `${d.title} ${d.store} ${d.category} ${d.verdict}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const by = {
    discount: (a, b) => percentOff(b) - percentOff(a) || saved(b) - saved(a),
    saving: (a, b) => saved(b) - saved(a) || percentOff(b) - percentOff(a),
    priceLow: (a, b) => a.price - b.price,
    priceHigh: (a, b) => b.price - a.price,
    name: (a, b) => a.title.localeCompare(b.title),
  };
  return [...kept].sort(by[sort] ?? by.discount);
}

export function sameProductAcrossStores(deals, title) {
  const key = title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return deals.filter((d) => d.title.toLowerCase().includes(key.split(" ")[0]));
}
