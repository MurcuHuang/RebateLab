export type Assumptions = {
  monthly: number;
  minutes: number;
  hourly: number;
  coverage: number;
  review: number;
  setup: number;
  fixed: number;
  input: number;
  output: number;
};
export const defaults: Assumptions = {
  monthly: 2400,
  minutes: 12,
  hourly: 42,
  coverage: 60,
  review: 5,
  setup: 18000,
  fixed: 950,
  input: 1200,
  output: 500,
};
// Standard K3.1 Pro, USD per million tokens, no hits or 1h writes.
export const rates = { input: 2, output: 10 };
export function economics(a: Assumptions) {
  if (Object.values(a).some((v) => !Number.isFinite(v) || v < 0) || a.coverage > 100)
    throw Error("Invalid assumption");
  const perCall = (a.input * rates.input + a.output * rates.output) / 1e6;
  const api = perCall * a.monthly;
  const hours = ((a.minutes - a.review) * a.monthly * a.coverage) / 6000;
  const perCase = ((a.minutes - a.review) * a.hourly * a.coverage) / 6000 - perCall;
  const monthly = hours * a.hourly - api - a.fixed;
  const firstYear = Math.round((monthly * 12 - a.setup) * 100) / 100;
  return {
    hours,
    api,
    perCall,
    monthly,
    firstYear,
    payback: monthly > 0 ? a.setup / monthly : null,
    threshold: perCase > 0 ? Math.ceil((a.fixed + a.setup / 12) / perCase) : null,
    gate: firstYear > 0 ? "Scope a shadow pilot" : "Hold expansion",
  };
}
