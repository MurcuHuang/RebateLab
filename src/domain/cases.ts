import type { Region } from "./policy.ts";
import type { Topic } from "./triage.ts";
import { fromCloseFile } from "./packet.ts";
import closeFile from "../../data/close.json" with { type: "json" };

export type Posting = { id: string; label: string; cents: number };
type Proof = {
  check: Topic;
  source: string;
  label: string;
  detail: string;
  change?: Posting;
  renewed?: boolean;
};
export type Appeal = {
  id: string;
  agency: string;
  region: Region;
  periodEnd: string;
  certified: boolean;
  ledger: Posting[];
  claim: number;
  proof: Proof;
};
const posting = (id: string, label: string, dollars: number): Posting => ({
  id,
  label,
  cents: dollars * 100,
});
const q3 = "2026-09-30";
export const cases: Appeal[] = [
  fromCloseFile(closeFile, "RL-1042"),
  {
    id: "RL-1039",
    agency: "Luna Digital",
    region: "ES",
    periodEnd: q3,
    certified: true,
    claim: 697500,
    ledger: [
      posting("ES-37", "Search", 180000),
      posting("ES-41", "Video", 130000),
      posting("CR-31", "Credit note", -15000),
    ],
    proof: {
      check: "credit",
      source: "REV-31",
      label: "Apply credit reversal",
      detail: "The settlement journal voids CR-31. Restore the deduction once.",
      change: posting("REV-31", "Reversal", 15000),
    },
  },
  {
    id: "RL-1036",
    agency: "Feld Studio",
    region: "DE",
    periodEnd: q3,
    certified: false,
    claim: 810000,
    ledger: [posting("DE-34", "Video", 200000), posting("DE-47", "Search", 160000)],
    proof: {
      check: "credential",
      source: "CERT-62",
      label: "Verify renewal",
      detail:
        "Registry entry CERT-62 covers Aug 1 through Dec 31. The closing file had an expired certificate.",
      renewed: true,
    },
  },
  {
    id: "RL-1032",
    agency: "Beacon & Co.",
    region: "US",
    periodEnd: q3,
    certified: true,
    claim: 1250000,
    ledger: [posting("US-131", "Display", 218000), posting("US-145", "Video", 282000)],
    proof: {
      check: "rate",
      source: "CLOSE-90",
      label: "Confirm cutoff",
      detail: "Both entries settled by Sep 30. The threshold is inclusive, even on the last day.",
    },
  },
  {
    id: "RL-1027",
    agency: "Orla Social",
    region: "BR",
    periodEnd: q3,
    certified: true,
    claim: 735000,
    ledger: [
      posting("BR-235", "Video", 280000),
      posting("BR-245", "Search", 210000),
      posting("BR-252", "Search export", 20000),
    ],
    proof: {
      check: "duplicate",
      source: "ADJ-252",
      label: "Reverse duplicate",
      detail:
        "The reconciliation file identifies BR-252 as a second export of spend already included in BR-245.",
      change: posting("ADJ-252", "Duplicate reversal", -20000),
    },
  },
  {
    id: "RL-1021",
    agency: "Jade Works",
    region: "SG",
    periodEnd: "2026-06-30",
    certified: true,
    claim: 1000000,
    ledger: [posting("SG-01", "Display", 275000), posting("SG-22", "Search", 117000)],
    proof: {
      check: "unclear",
      source: "REQ-20",
      label: "Request detail",
      detail:
        "The submission identifies no disputed entry. Ask for the posting ID and the reason for the requested change.",
    },
  },
];
