import { useState, useLayoutEffect } from "react";
import { ArrowLeft, ArrowRight, Printer } from "lucide-react";
import { economics, type Assumptions } from "./domain/economics.ts";
import { cases } from "./domain/cases.ts";
import { reconcile } from "./domain/reconcile.ts";
import { money, usd, num, stats } from "./shared.ts";
import { salesPath } from "./Pilot.tsx";
import { Curve } from "./Curve.tsx";

export function Briefing({ a }: { a: Assumptions }) {
  const [i, show] = useState(0);
  const r = economics(a);
  const c = cases[0]!,
    after = reconcile(c, true);
  const slides = [
    {
      label: "Agency finance",
      title: "Which rebate can finance defend?",
      body: "Cobalt Media claims $12,240. The closing ledger supports $7,920. One September invoice could change the rate for the entire quarter.",
      aside: (
        <>
          <b>{money(after.current.cents - after.original.cents)}</b>
          <p>Disputed difference · Synthetic AU account</p>
          <a href="#desk">Open the case →</a>
        </>
      ),
    },
    {
      label: "Policy mechanics",
      title: "The whole quarter moves to a higher tier",
      body: "The settlement register confirms that $12,000 belongs in September. Net spend rises from $396,000 to $408,000 and the rate rises from 2% to 3%.",
      aside: (
        <>
          <Curve current={after.net} other={after.before} policy={after.policy} />
          <p>AP-26.2 · Rate applies to all eligible spend.</p>
        </>
      ),
    },
    {
      label: "Deployment boundary",
      title: "The model can suggest a check. Only finance can pay.",
      body: "A local model misread the late invoice as duplicate spend. A separate close file flagged the missing posting. The analyst can compare both records before logging a review.",
      aside: (
        <ol>
          <li>Send only the appeal text for classification.</li>
          <li>Verify the quoted text and compare it with the discrepancy record.</li>
          <li>Calculate in cents under a dated policy.</li>
          <li>Log analyst confirmation in SQLite. Keep payment systems disconnected.</li>
        </ol>
      ),
    },
    {
      label: "Technical evaluation",
      title: "Six routing errors warrant human review",
      body: "A 2B local model classified 48 synthetic appeals across five languages. It followed misleading wording in some messages. A verbatim quote can still support the wrong route.",
      aside: (
        <>
          <b>
            {stats.correct}/{stats.total}
          </b>
          <p>
            Correct topics · Qwen3.5 2B · {stats.p95} ms local p95. Kimi requires a separate run.
          </p>
          <a href="#evaluation">Inspect the errors →</a>
        </>
      ),
    },
    {
      label: "Commercial decision",
      title:
        salesPath(a) === "Hold"
          ? "The buyer should wait"
          : salesPath(a) === "Self-serve"
            ? "Start with a self-serve integration"
            : "Qualify a staffed pilot",
      body: `At ${num(a.monthly)} appeals per month, the modeled first-year capacity value after costs is ${usd(r.firstYear)}. This assumes ${a.coverage}% assisted handling and ${a.minutes - a.review} minutes saved on each assisted case.`,
      aside: (
        <>
          <b>{usd(r.api * 12)}</b>
          <p>
            Estimated annual Kimi API usage · One call per appeal at modeled list rates. No measured
            customer savings.
          </p>
          <a href="#pilot">Change the assumptions →</a>
        </>
      ),
    },
    {
      label: "Decision request",
      title:
        r.firstYear > 0
          ? "Can we test 500 closed appeals in shadow mode?"
          : "Validate the backlog before buying API capacity",
      body: "Finance owns the labels. Engineering isolates a read-only export. Security approves the data path. The sponsor reviews a paired comparison on day 30.",
      aside: (
        <>
          <h2>Proposed pilot gates</h2>
          <ol>
            <li>At least 95% correct routes</li>
            <li>At least 25% less analyst time</li>
            <li>Zero unauthorized writes or incorrect confirmed amounts</li>
            <li>Positive first-year value at observed costs</li>
          </ol>
        </>
      ),
    },
  ];
  useLayoutEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") show((x) => Math.min(x + 1, slides.length - 1));
      if (e.key === "ArrowLeft") show((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [slides.length]);
  return (
    <div className="brief">
      <div className="pagehead">
        <h1>Buyer briefing</h1>
        <button className="button secondary" onClick={() => window.print()}>
          <Printer size={15} />
          Print / PDF
        </button>
      </div>
      {slides.map(({ label, title, body, aside }, j) => (
        <article key={label} className={"slide " + (i === j ? "current" : "")}>
          <div>
            <small>RebateLab &nbsp; / &nbsp; {label}</small>
            <h2>{title}</h2>
            <p>{body}</p>
          </div>
          <div>{aside}</div>
          <span>
            Illustrative pilot · USD · {j + 1} / {slides.length}
          </span>
        </article>
      ))}
      <div className="controls">
        <button
          aria-label="Previous slide"
          className="button secondary"
          disabled={!i}
          onClick={() => show(i - 1)}
        >
          <ArrowLeft size={17} />
        </button>
        <span>
          {i + 1} / {slides.length}
        </span>
        <button
          aria-label="Next slide"
          className="button primary"
          disabled={i === slides.length - 1}
          onClick={() => show(i + 1)}
        >
          <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
}
