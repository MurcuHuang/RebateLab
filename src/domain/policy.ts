// The same versioned schedule drives arithmetic, citations and the chart.
// All monetary inputs and results are USD cents. Rates use integer basis points.
export type Region = "AU" | "ES" | "DE" | "US" | "BR" | "SG";
export type Band = { floor: number; bps: number };
export type Policy = { id: string; markets: Region[]; from: string; until: string; bands: Band[] };
const markets: Region[] = ["AU", "ES", "DE", "US", "BR", "SG"];
export const policies: Policy[] = [
  {
    id: "G-26.1",
    markets,
    from: "2026-01-01",
    until: "2026-07-01",
    bands: [
      { floor: 0, bps: 0 },
      { floor: 20_000_000, bps: 150 },
      { floor: 40_000_000, bps: 250 },
    ],
  },
  {
    id: "AP-26.2",
    markets: ["AU", "SG"],
    from: "2026-07-01",
    until: "2027-01-01",
    bands: [
      { floor: 0, bps: 0 },
      { floor: 20_000_000, bps: 200 },
      { floor: 40_000_000, bps: 300 },
      { floor: 60_000_000, bps: 350 },
    ],
  },
  {
    id: "EU-26.2",
    markets: ["ES", "DE"],
    from: "2026-07-01",
    until: "2027-01-01",
    bands: [
      { floor: 0, bps: 0 },
      { floor: 15_000_000, bps: 125 },
      { floor: 30_000_000, bps: 225 },
      { floor: 50_000_000, bps: 300 },
    ],
  },
  {
    id: "AM-26.2",
    markets: ["US", "BR"],
    from: "2026-07-01",
    until: "2027-01-01",
    bands: [
      { floor: 0, bps: 0 },
      { floor: 25_000_000, bps: 150 },
      { floor: 50_000_000, bps: 250 },
      { floor: 75_000_000, bps: 325 },
    ],
  },
];
export function resolvePolicy(region: Region, day: string, source = policies) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || new Date(day).toISOString().slice(0, 10) !== day)
    throw Error("Invalid date");
  const matches = source.filter(
    (p) => p.markets.includes(region) && p.from <= day && day < p.until,
  );
  if (matches.length !== 1) throw Error("Policy missing or ambiguous");
  return matches[0]!;
}
export function calculate(spend: number, policy: Policy) {
  if (!Number.isSafeInteger(spend) || spend < 0 || spend > 100_000_000_000)
    throw Error("Invalid net spend");
  const { bands } = policy;
  if (
    bands[0]?.floor !== 0 ||
    bands.some(
      ({ floor, bps }, i) =>
        !Number.isSafeInteger(floor) ||
        !Number.isInteger(bps) ||
        bps < 0 ||
        bps > 10000 ||
        (i > 0 && floor <= bands[i - 1]!.floor),
    )
  )
    throw Error("Invalid schedule");
  const band = bands.findLast((b) => spend >= b.floor)!;
  return { ...band, cents: Math.floor((spend * band.bps + 5000) / 10000) };
}
export const clauses = {
  ledger:
    "Count settled media delivered in the quarter once per posting ID. Subtract active credits. A voided credit needs a reversal record.",
  status:
    "Partner certification must cover the last day of the quarter. Missing proof blocks a recommendation.",
  band: "Use the schedule effective at quarter end. The highest threshold met sets one rate on all net spend. Round once to the nearest cent, half up.",
  review:
    "An analyst must reconcile disputed records. Finance retains final authority. No payment is initiated here.",
};
