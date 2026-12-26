import { useEffect, useRef, useState } from "react";
import { Download, FileUp, X } from "lucide-react";
import { ZodError } from "zod";
import closeFile from "../data/close.json";
import { matchPacket } from "./domain/packet.ts";
import { money, rate, download } from "./shared.ts";
import "./lab.css";
const scenarios = [
  "Original",
  "Below tier",
  "Next quarter",
  "Already booked",
  "Expired certificate",
];
function variant(i: number) {
  const form = structuredClone(closeFile);
  const invoice = form.register[1]!;
  if (i === 1) invoice.cents = 399999;
  if (i === 2) invoice.delivered = "2026-10-01";
  if (i === 3)
    form.ledger.push({ id: invoice.id, label: "Existing posting", cents: invoice.cents });
  if (i === 4) form.certifiedThrough = "2026-09-29";
  return JSON.stringify(form, null, 2);
}
export function Lab({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [source, edit] = useState(variant(0));
  const [preset, pick] = useState(0);
  const [fileError, warn] = useState("");
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  let result: ReturnType<typeof matchPacket> | undefined;
  let error = "";
  try {
    result = matchPacket(JSON.parse(source));
  } catch (e) {
    error =
      e instanceof ZodError
        ? e.issues
            .slice(0, 3)
            .map((x) => x.path.join(".") + " · " + x.message)
            .join(" / ")
        : e instanceof SyntaxError
          ? "JSON is incomplete or invalid."
          : e instanceof Error
            ? e.message
            : "Unknown input";
  }
  async function load(file?: File) {
    if (!file) return;
    if (file.size > 128000) {
      warn("Choose a JSON file under 128 KB. Previous input retained.");
      return;
    }
    try {
      edit(await file.text());
      pick(-1);
      warn("");
    } catch {
      warn("Could not read the file. Previous input retained.");
    }
  }
  return (
    <dialog ref={ref} aria-label="Evidence lab" onClose={close}>
      <div className="sectionhead">
        <h2>Evidence lab</h2>
        <button
          className="plain"
          aria-label="Close evidence lab"
          onClick={() => ref.current?.close()}
        >
          <X size={20} />
        </button>
      </div>
      <p>
        Change the settlement export or load synthetic JSON. Checks run in this browser without
        updating the queue. The note cannot change a payout.
      </p>
      <div className="presets">
        {scenarios.map((x, i) => (
          <button
            key={x}
            aria-pressed={preset === i}
            onClick={() => {
              edit(variant(i));
              pick(i);
              warn("");
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {fileError && <p role="alert">{fileError}</p>}
      <div className="labgrid">
        <div>
          <textarea
            spellCheck={false}
            aria-label="Evidence JSON"
            maxLength={128000}
            value={source}
            onChange={(e) => {
              edit(e.target.value);
              pick(-1);
              warn("");
            }}
          />
          <div className="sectionhead">
            <label className="plain file">
              <FileUp size={14} />
              Open JSON
              <input
                type="file"
                accept=".json"
                onChange={(e) => {
                  void load(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <button className="plain" onClick={() => download("close.json", source)}>
              <Download size={14} />
              Save input
            </button>
          </div>
        </div>
        <div aria-live="polite">
          {result ? (
            <>
              <h3>
                {result.data.agency} · {result.policy.id}
              </h3>
              <div className="line">
                <span>Closing net</span>
                <b>{money(result.before)}</b>
              </div>
              {result.checks.map((row) => (
                <div key={row.id} className="line">
                  <span className="mono">{row.id}</span>
                  <b>{row.status}</b>
                </div>
              ))}
              <div className="line">
                <span>Eligible adjustment</span>
                <b>{money(result.candidate?.cents ?? 0)}</b>
              </div>
              <div className="line">
                <span>Applicable tier</span>
                <b>{rate(result.proposed.bps)}</b>
              </div>
              <div className="line">
                <span>Calculated amount</span>
                <b>{result.certified ? money(result.proposed.cents) : "Held"}</b>
              </div>
              <div className="line">
                <span>Claim</span>
                <b>{money(result.data.claimCents)}</b>
              </div>
              <p className={result.reviewable ? "row-new" : "notice"}>{result.reason}</p>
              <button
                className="button secondary"
                onClick={() => download("reconciliation.json", result)}
              >
                Export checks
              </button>
            </>
          ) : (
            <p className="notice" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
      <p className="note">
        Amounts are integer USD cents. Each register line needs a unique ID, a delivery date, a
        posting date and settlement status. Only a single eligible late invoice can advance. Use the
        CLI for fresh model inference.
      </p>
    </dialog>
  );
}
