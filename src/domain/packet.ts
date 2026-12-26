import { z } from "zod";
import type { Appeal } from "./cases.ts";
import { resolvePolicy, calculate } from "./policy.ts";

const id = z.string().regex(/^[A-Z0-9-]{1,32}$/);
const cents = z.int().min(-100_000_000_000).max(100_000_000_000);
const day = z.iso.date();
const posting = z.strictObject({ id, label: z.string().min(1).max(80), cents });
const transaction = z.strictObject({
  id,
  delivered: day,
  posted: day,
  cents: cents.positive(),
  settled: z.boolean(),
});
const packet = z.strictObject({
  agency: z.string().trim().min(1).max(60),
  region: z.enum(["AU", "ES", "DE", "US", "BR", "SG"]),
  periodEnd: day.refine((d) => /-(03-31|06-30|09-30|12-31)$/.test(d), "Quarter end required"),
  certifiedThrough: day,
  claimCents: cents.nonnegative(),
  note: z.string().trim().min(1).max(500),
  ledger: z.array(posting).min(1).max(500),
  register: z.array(transaction).min(1).max(500),
});
export type Packet = z.infer<typeof packet>;

// A read-only join across an agency-scoped final ledger and a partial settlement export.
// Only one unambiguous late invoice may advance, with explicit analyst review.
export function matchPacket(input: unknown) {
  const data = packet.parse(input);
  const { ledger, register, region, periodEnd, certifiedThrough, claimCents } = data;
  const policy = resolvePolicy(region, periodEnd);
  const start = new Date(periodEnd);
  start.setUTCMonth(start.getUTCMonth() - 2, 1);
  const first = start.toISOString().slice(0, 10);
  const booked = new Map(ledger.map((p) => [p.id, p.cents]));
  if (booked.size !== ledger.length || new Set(register.map((p) => p.id)).size !== register.length)
    throw Error("Duplicate ID within one export");
  const before = ledger.reduce((n, p) => n + p.cents, 0);
  const original = calculate(before, policy);
  const checks = register.map((row) => {
    let status: string;
    if (row.posted < row.delivered) status = "Date conflict";
    else if (booked.has(row.id))
      status =
        booked.get(row.id) === row.cents &&
        row.settled &&
        row.delivered >= first &&
        row.delivered <= periodEnd
          ? "Matched"
          : "Ledger conflict";
    else if (row.delivered < first || row.delivered > periodEnd) status = "Outside quarter";
    else if (!row.settled) status = "Unsettled";
    else if (row.posted <= periodEnd) status = "Missing at close";
    else status = "Late invoice";
    return { ...row, status };
  });
  const late = checks.filter((r) => r.status === "Late invoice");
  const conflict = checks.some((r) => !["Matched", "Late invoice"].includes(r.status));
  const certified = certifiedThrough >= periodEnd;
  const candidate = !conflict && late.length === 1 ? late[0] : undefined;
  const proposed = calculate(before + (candidate?.cents ?? 0), policy);
  const reason = conflict
    ? "Resolve register exceptions"
    : !candidate
      ? "Need exactly one late invoice"
      : !certified
        ? "Certificate expired"
        : claimCents !== proposed.cents
          ? "Claim does not match"
          : "Eligible for human review";
  return {
    data,
    checks,
    before,
    original,
    policy,
    proposed,
    reason,
    candidate,
    certified,
    reviewable: !!candidate && certified && claimCents === proposed.cents,
  };
}
export function fromCloseFile(input: unknown, caseId: string): Appeal {
  const { data, candidate, certified } = matchPacket(input);
  if (!candidate) throw Error("Close file needs manual reconciliation");
  const { agency, region, ledger, periodEnd, claimCents } = data;
  return {
    id: caseId,
    agency,
    region,
    ledger,
    periodEnd,
    certified,
    claim: claimCents,
    proof: {
      check: "invoice",
      source: candidate.id,
      label: "Include late invoice",
      detail: `Delivered ${candidate.delivered}, posted ${candidate.posted}. The settlement ID is absent from the close file.`,
      change: { id: candidate.id, label: "Late invoice", cents: candidate.cents },
    },
  };
}
