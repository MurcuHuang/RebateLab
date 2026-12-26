import { useState } from "react";
import { ArrowRight, Download, RotateCcw } from "lucide-react";
import { defaults, economics, rates, type Assumptions } from "./domain/economics.ts";
import { num, usd, download, repo } from "./shared.ts";

const profiles = [
  {
    name: "Agency",
    monthly: 240,
    setup: 4500,
    fixed: 400,
    owner: "Finance lead",
    question: "Do you have enough exceptions to justify an integration?",
  },
  {
    name: "Network",
    monthly: 2400,
    setup: 18000,
    fixed: 950,
    owner: "Head of shared services",
    question: "Can regional teams share a single review queue and policy format?",
  },
  {
    name: "Platform",
    monthly: 150000,
    setup: 220000,
    fixed: 30000,
    owner: "VP of product",
    question: "How many eligible exceptions can pass through one embedded integration?",
  },
];
const inputs: [keyof Assumptions, string, number, number][] = [
  ["monthly", "Appeals / month", 0, 500000],
  ["minutes", "Manual minutes", 0, 90],
  ["review", "Assisted minutes", 0, 90],
  ["hourly", "Labor USD / hour", 0, 500],
  ["coverage", "Assisted share (%)", 0, 100],
  ["fixed", "Monthly ops (USD)", 0, 500000],
  ["setup", "Setup (USD)", 0, 2000000],
  ["input", "Input tokens / case", 0, 20000],
  ["output", "Output tokens / case", 0, 2048],
];
export function salesPath(a: Assumptions) {
  const r = economics(a);
  return r.firstYear <= 0 ? "Hold" : r.api * 12 < 12000 ? "Self-serve" : "Qualify for enterprise";
}
export function Pilot({ a, change }: { a: Assumptions; change: (v: Assumptions) => void }) {
  const [index, setIndex] = useState(1);
  const profile = profiles[index]!;
  const r = economics(a);
  function choose(i: number) {
    const { monthly, setup, fixed } = profiles[i]!;
    setIndex(i);
    change({ ...defaults, monthly, setup, fixed });
  }
  const path = salesPath(a);
  const breakEven =
    r.threshold === null
      ? "No break-even at these unit economics"
      : num(r.threshold) + " cases / month";
  const annual = usd(r.api * 12);
  const pitch = `# ${profile.name} · indicative pilot brief

Simulation in USD. No customer data or commercial commitment. Target buyer: ${profile.owner}.
Discovery: ${profile.question}

${inputs.map(([k, label]) => "- " + label + ": " + a[k]).join("\n")}

Year-one capacity value after costs: ${usd(r.firstYear)}
Year-one break-even: ${breakEven}
Annual API usage estimate: ${annual} at $2/M input, $10/M output (K3.1 Pro, no cache savings).
Proposed path: ${path}. This is a scenario, not a quote or realized cash savings.

${path === "Hold" ? "First validate volume and time saved. Do not start a paid pilot." : "Ask for a 30-day, read-only shadow trial after data approval. Use 500 de-identified closed cases with adjudicated labels. Measure paired handling time, route accuracy, spend and critical errors before contracting."}

Stop on any unauthorized state change. Finance retains sign-off.
Details: ${repo}/blob/main/docs/field-guide.md`;
  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Pilot economics</h1>
          <span className="chip">Scenario</span>
        </div>
        <button className="button secondary" onClick={() => download("pilot-brief.md", pitch)}>
          <Download size={15} />
          Export brief
        </button>
      </div>
      <div className="pilot-layout">
        <section className="card assumptions">
          <div className="sectionhead">
            <h2>Buyer assumptions</h2>
            <button className="plain" onClick={() => choose(1)}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>
          <div className="segment">
            {profiles.map((p, i) => (
              <button key={p.name} aria-pressed={index === i} onClick={() => choose(i)}>
                {p.name}
              </button>
            ))}
          </div>
          <p>
            <b>{profile.owner}</b>
            <br />
            {profile.question}
          </p>
          <div className="fields">
            {inputs.map(([k, label, min, max]) => (
              <label key={k}>
                {label}
                <input
                  type="number"
                  min={min}
                  max={max}
                  value={a[k]}
                  onChange={(e) =>
                    change({
                      ...a,
                      [k]: Math.min(max, Math.max(min, Math.trunc(Number(e.target.value)))),
                    })
                  }
                />
              </label>
            ))}
          </div>
          <p className="note">
            Presets are hypothetical. Every case gets one call. Unassisted cases retain the full
            manual time. The assisted share is a business assumption, separate from model accuracy.
          </p>
        </section>
        <div className="pilot-results">
          <section className="card hero">
            <div className="sectionhead">
              <h2>Year-one net capacity value</h2>
              <span className="chip">{r.gate}</span>
            </div>
            <strong>{usd(r.firstYear)}</strong>
            <p>
              {num(r.hours)} hours of monthly analyst capacity × {usd(a.hourly)}/hour, less
              operations, API and setup. Capacity only becomes cash savings if costs actually fall.
            </p>
            <div className="duo">
              <div>
                Break-even volume<b>{breakEven}</b>
              </div>
              <div>
                Setup payback<b>{r.payback === null ? "None" : num(r.payback) + " months"}</b>
              </div>
            </div>
          </section>
          <section className="card padded">
            <div className="sectionhead">
              <h2>API opportunity</h2>
              <span className="chip">{path}</span>
            </div>
            <div className="line">
              <span>Estimated annual usage</span>
              <strong>{annual}</strong>
            </div>
            <div className="line">
              <span>Kimi K3.1 Pro per appeal</span>
              <b>${r.perCall.toFixed(5)}</b>
            </div>
            <p>
              {path === "Hold"
                ? "The buyer cannot recover first-year costs. Verify the backlog and time assumptions before selling."
                : path === "Self-serve"
                  ? "Offer an integration kit. Explore a platform partnership before committing a field engineer."
                  : "Verify signed customer demand, data access and procurement ownership before offering a staffed pilot."}
            </p>
            <p className="note">
              Illustrative sales threshold of $12k annual API usage.{" "}
              <a
                href="https://www.kimi.ai/resources/kimi-k3-1-pro-pricing"
                target="_blank"
                rel="noreferrer"
              >
                List rates
              </a>{" "}
              of ${rates.input}/M input and ${rates.output}/M output. No cache discount. Excludes
              retries and tax.
            </p>
            <a href="#briefing" className="link">
              Present this scenario <ArrowRight size={15} />
            </a>
          </section>
        </div>
      </div>
    </>
  );
}
