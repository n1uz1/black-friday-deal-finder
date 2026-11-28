// Bargain Beacon — entrypoint.
// Run with no arguments: `node main.ts`.
// It checks the static deal finder in app/ is complete, copies the whole
// entry into $MAKEFUN_OUTPUT_DIR (default ./out), and writes dossier.json
// there with the deal count, the combined saving and the per-store totals
// recomputed from app/data.js, so the numbers in the output are the numbers
// in the data, not numbers typed in by hand. No network, no build step.

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const APP_DIR = join(HERE, "app");
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : join(HERE, "out");

// Every file the site needs to run. If one is gone, fail loudly instead
// of shipping a broken entry.
const REQUIRED = [
  "index.html",
  "main.js",
  "views.js",
  "filters.js",
  "verdict.js",
  "style.css",
  "data.js",
];

function fail(message) {
  console.error(`bargain-beacon: ${message}`);
  process.exit(1);
}

function checkFiles() {
  for (const name of REQUIRED) {
    const path = join(APP_DIR, name);
    if (!existsSync(path) || !statSync(path).isFile()) {
      fail(`missing required file: app/${name}`);
    }
  }
}

function copyEntry() {
  mkdirSync(OUT_DIR, { recursive: true });
  for (const name of readdirSync(APP_DIR)) {
    const source = join(APP_DIR, name);
    if (statSync(source).isFile()) {
      copyFileSync(source, join(OUT_DIR, name));
    }
  }
  const serve = join(HERE, "serve.ts");
  if (existsSync(serve)) copyFileSync(serve, join(OUT_DIR, "serve.ts"));
}

function readDeals() {
  const text = readFileSync(join(APP_DIR, "data.js"), "utf8");
  const titles = [...text.matchAll(/title:\s*"([^"]+)"/g)].map((m) => m[1]);
  const prices = [...text.matchAll(/price:\s*([0-9]+(?:\.[0-9]+)?)/g)].map(
    (m) => Number(m[1]),
  );
  const wasPrices = [...text.matchAll(/was:\s*([0-9]+(?:\.[0-9]+)?)/g)].map(
    (m) => Number(m[1]),
  );
  if (
    titles.length === 0 ||
    titles.length !== prices.length ||
    prices.length !== wasPrices.length
  ) {
    fail("could not parse the deals out of app/data.js");
  }
  return titles.map((title, i) => ({
    title,
    price: prices[i],
    was: wasPrices[i],
    saved: wasPrices[i] - prices[i],
  }));
}

function readStores() {
  const text = readFileSync(join(APP_DIR, "data.js"), "utf8");
  return [...text.matchAll(/store:\s*"([^"]+)"/g)].map((m) => m[1]);
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function buildDossier(deals, stores) {
  const totalSaved = round2(
    deals.reduce((sum, deal) => sum + deal.saved, 0),
  );
  let biggest = deals[0];
  for (const deal of deals) {
    if (deal.saved > biggest.saved) biggest = deal;
  }
  const perStore = {};
  deals.forEach((deal, i) => {
    const store = stores[i] ?? "Unknown";
    perStore[store] = perStore[store] ?? { deals: 0, saved: 0 };
    perStore[store].deals += 1;
    perStore[store].saved = round2(perStore[store].saved + deal.saved);
  });
  return {
    name: "Bargain Beacon",
    generated_at: new Date().toISOString(),
    deals: deals.length,
    total_saved_usd: totalSaved,
    biggest_saving: {
      title: biggest.title,
      saved_usd: round2(biggest.saved),
    },
    per_store: perStore,
    files: [...REQUIRED, "serve.ts", "dossier.json"],
  };
}

function main() {
  checkFiles();
  const deals = readDeals();
  const stores = readStores();
  if (stores.length !== deals.length) {
    fail("deal and store counts do not line up in app/data.js");
  }
  copyEntry();
  const dossier = buildDossier(deals, stores);
  writeFileSync(
    join(OUT_DIR, "dossier.json"),
    JSON.stringify(dossier, null, 2) + "\n",
    "utf8",
  );
  console.log(
    `bargain-beacon: ${dossier.deals} deals, $${dossier.total_saved_usd.toFixed(2)} combined saving`,
  );
  console.log(
    `bargain-beacon: biggest saving ${dossier.biggest_saving.title} ($${dossier.biggest_saving.saved_usd.toFixed(2)})`,
  );
  console.log(`bargain-beacon: wrote ${OUT_DIR}`);
}

main();
