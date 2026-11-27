// The "is it really a deal" signal. Each deal carries its own verdict in
// data.js, with the evidence for it; this file only turns a verdict code
// into the words and colour the page shows, and works out the numbers.

export const VERDICTS = {
  "real-deal": { label: "Real deal", mark: "★", hint: "Big cut or a new low — buy first" },
  strong: { label: "Strong price", mark: "●", hint: "A solid cut on a good product" },
  good: { label: "Good price", mark: "●", hint: "Worth it if you need it now" },
  modest: { label: "Modest cut", mark: "○", hint: "Real, but a small discount" },
  "rare-cut": { label: "Rare cut", mark: "◆", hint: "Small %, but this almost never drops" },
};

export function percentOff(deal) {
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function saved(deal) {
  return Math.round((deal.was - deal.price) * 100) / 100;
}

export function verdictOf(deal) {
  return VERDICTS[deal.verdict] ?? VERDICTS.good;
}

// A fallback for a deal with no verdict set: judge by the discount alone.
export function fallbackVerdict(deal) {
  const pct = percentOff(deal);
  if (pct >= 50) return "real-deal";
  if (pct >= 30) return "strong";
  if (pct >= 20) return "good";
  return "modest";
}
