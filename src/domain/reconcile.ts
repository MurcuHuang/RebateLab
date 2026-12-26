import type { Appeal, Posting } from "./cases.ts";
import { resolvePolicy, calculate, clauses } from "./policy.ts";
import type { Topic } from "./triage.ts";

export const tools: Record<Topic, { name: string; clause: keyof typeof clauses }> = {
  invoice: { name: "Settlement register", clause: "ledger" },
  credit: { name: "Reversal journal", clause: "ledger" },
  credential: { name: "Partner registry", clause: "status" },
  rate: { name: "Tier schedule", clause: "band" },
  duplicate: { name: "Duplicate check", clause: "ledger" },
  unclear: { name: "Clarification", clause: "review" },
};
export function sum(entries: Posting[]) {
  const seen = new Set<string>();
  let total = 0;
  for (const { id, cents } of entries) {
    if (!id.trim() || seen.has(id)) throw Error("Posting ID missing or repeated");
    seen.add(id);
    if (!Number.isSafeInteger(cents) || !Number.isSafeInteger(total + cents))
      throw Error("Invalid posting");
    total += cents;
  }
  return total;
}
// Trusted case data only. Neither note text nor the proposed route is an amount input.
export function reconcile(c: Appeal, include: boolean) {
  const policy = resolvePolicy(c.region, c.periodEnd);
  const before = sum(c.ledger);
  const applied = include && c.proof.check !== "unclear";
  const entries = applied && c.proof.change ? [...c.ledger, c.proof.change] : c.ledger;
  const net = sum(entries);
  const certified = c.certified || (applied && c.proof.renewed === true);
  const original = calculate(before, policy);
  const current = calculate(net, policy);
  const eligible = certified ? current.cents : null;
  const matches = eligible === c.claim;
  const ready = applied && matches;
  const reason = ready
    ? "Ready for finance"
    : !certified
      ? "Certificate required"
      : c.proof.check === "unclear"
        ? "Details required"
        : !applied
          ? "Evidence pending"
          : "Amount mismatch";
  return {
    policy,
    entries,
    before,
    original,
    current,
    net,
    certified,
    eligible,
    applied,
    matches,
    ready,
    reason,
  };
}
export function route(c: Appeal, topic: Topic) {
  const signal = c.proof.check;
  const conflict = signal !== topic;
  return {
    suggested: tools[topic],
    required: tools[signal],
    conflict,
    manual: conflict || topic === "unclear",
  };
}
export function receipt(c: Appeal, include: boolean) {
  const result = reconcile(c, include);
  return {
    schema: "rebatelab/1",
    synthetic: true,
    id: c.id,
    agency: c.agency,
    region: c.region,
    periodEnd: c.periodEnd,
    currency: "USD",
    units: "integer cents",
    claimed: c.claim,
    proof: c.proof,
    clauses,
    ...result,
    paymentInitiated: false,
  };
}
