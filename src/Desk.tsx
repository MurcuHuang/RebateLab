import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleCheck,
  Download,
  FileText,
  FlaskConical,
  History,
  Inbox,
  Info,
  Play,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { cases, type Appeal } from "./domain/cases.ts";
import { receipt, reconcile, route } from "./domain/reconcile.ts";
import { names, type Finding } from "./domain/triage.ts";
import { Curve } from "./Curve.tsx";
import { Lab } from "./Lab.tsx";
import { stats, otherStats, money, rate, download } from "./shared.ts";

type LocalState = {
  provider: "replay" | "kimi" | "ollama";
  cases: { id: string; revision: string; hash: string | null }[];
};
type Live = { provider: "ollama" | "kimi"; prediction: Finding };
const server = import.meta.env.DEV || import.meta.env.MODE === "connected";
const accents = ["blue", "coral", "moss", "gold", "iris", "slate"];
const quarter = (c: Appeal) =>
  "Q" + Math.ceil(Number(c.periodEnd.slice(5, 7)) / 3) + " " + c.periodEnd.slice(0, 4);
const initial = (c: Appeal) =>
  c.agency
    .replace("& ", "")
    .split(" ")
    .map((w) => w[0])
    .join("");
async function api(path: string, data?: object) {
  const r = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  if (!r.ok) throw Error(String(r.status));
  return r.json();
}
export function Desk() {
  const [lab, openLab] = useState(false);
  const [active, setActive] = useState(0);
  const [larger, setLarger] = useState(false);
  const [changes, change] = useState<Record<string, boolean>>({});
  const [logged, log] = useState<Record<string, boolean>>({});
  const [local, setLocal] = useState<LocalState>();
  const [filter, setFilter] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<Record<string, Live>>({});
  const [detail, setDetail] = useState<"ledger" | "policy" | "trace">("ledger");
  useEffect(() => {
    if (server)
      api("cases")
        .then(setLocal)
        .catch(() => setNotice("API offline. This session uses browser-only replay."));
  }, []);
  const c = cases[active]!;
  const { id, proof } = c;
  const review = local?.cases.find((x) => x.id === id);
  const done = (key: string) => !!logged[key] || !!local?.cases.find((x) => x.id === key)?.hash;
  const recorded = done(id);
  const result = reconcile(c, done(id) || !!changes[id]);
  const future = reconcile(c, true);
  const { policy, current, net, eligible, applied, original, before, ready } = result;
  const sample = (larger ? otherStats : stats).scored.find((x) => x.id === id)!;
  const model = larger ? "Qwen3.5 4B" : "Qwen3.5 2B";
  const finding = live[id]?.prediction ?? sample.prediction!;
  const via = live[id]?.provider;
  const routing = route(c, finding.topic);
  const gap = eligible === null ? null : c.claim - eligible;
  const delta = future.current.cents - original.cents;
  function select(i: number) {
    setActive(i);
    setDetail("ledger");
    setNotice("");
  }
  function reset() {
    change({});
    log({});
    setLive({});
    setFilter(false);
    setLarger(false);
    select(0);
  }
  async function record() {
    if (!ready || recorded || (server && !review)) return;
    setBusy(true);
    setNotice("");
    try {
      if (local && review) {
        await api("reviews", {
          id,
          evidenceConfirmed: true,
          revision: review.revision,
          requestId: crypto.randomUUID(),
        });
        setLocal(await api("cases"));
      } else log({ ...logged, [id]: true });
    } catch {
      setNotice("Review not confirmed. Refresh to check the latest revision.");
    } finally {
      setBusy(false);
    }
  }
  async function rerun() {
    setBusy(true);
    setNotice("");
    try {
      const response: Live = await api("triage", { id });
      setLive({ ...live, [id]: response });
    } catch {
      setNotice("Live call failed or limit reached. Prior result retained. Review manually.");
    } finally {
      setBusy(false);
    }
  }
  const pending = cases.filter((x) => !done(x.id)).length;
  return (
    <>
      {lab && <Lab close={() => openLab(false)} />}
      <div className="pagehead">
        <div>
          <h1>Agency appeals</h1>
          <button className="chip" onClick={() => openLab(true)}>
            <FlaskConical size={13} /> Evidence lab <ArrowUpRight size={13} />
          </button>
        </div>
        <div>
          <button className="plain" onClick={reset} disabled={busy}>
            <RotateCcw size={15} />
            {local ? "Reset view" : "Reset demo"}
          </button>
          <button
            className="button secondary"
            onClick={() =>
              download(id + ".json", {
                ...receipt(c, applied),
                note: sample.note,
                finding,
                model: via ?? model + " replay",
                routing,
                review: review?.hash ?? (recorded ? "browser only" : "unrecorded"),
              })
            }
          >
            <Download size={15} />
            Export case
          </button>
        </div>
      </div>
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <div className="desk">
        <aside className="card queue">
          <div className="queue-head">
            <h2>
              <Inbox size={17} /> Queue
            </h2>
            <button
              className="plain"
              aria-pressed={filter}
              onClick={() => {
                if (!filter && recorded && pending) select(cases.findIndex((x) => !done(x.id)));
                setFilter(!filter);
              }}
            >
              {filter ? "Show all" : pending + " open"}
            </button>
          </div>
          <div className="case-list">
            {cases.map((item, i) =>
              filter && done(item.id) ? null : (
                <button
                  key={item.id}
                  className="case"
                  disabled={busy}
                  onClick={() => select(i)}
                  aria-pressed={i === active}
                >
                  <span className={"avatar " + accents[i]}>{initial(item)}</span>
                  <span>
                    <b>{item.agency}</b>
                    <small>
                      {item.region} · {quarter(item)}{" "}
                    </small>
                  </span>
                  {done(item.id) ? (
                    <CircleCheck size={16} color="#00896c" />
                  ) : (
                    <ChevronRight size={15} />
                  )}
                </button>
              ),
            )}
            {filter && !pending && <p>All reviewed.</p>}
          </div>
          <a href="#evaluation" className="queue-link">
            <span>
              Model evaluation<small>48 appeals · 5 languages</small>
            </span>
            <ArrowUpRight size={16} />
          </a>
        </aside>
        <section className="center">
          <div className="card focus">
            <div className="casehead">
              <div>
                <span className="mono">
                  {id} &nbsp; / &nbsp; {c.region} &nbsp; / &nbsp; {quarter(c)}
                </span>
                <h2>{c.agency}</h2>
              </div>
              <span className={"status " + (ready ? "ok" : "")}>
                <i />
                {recorded ? "Review logged" : result.reason}
              </span>
            </div>
            <blockquote lang={sample.lang.toLowerCase()}>{sample.note}</blockquote>
            <div className="graph">
              <div className="totals">
                <div>
                  <span>Calculated rebate</span>
                  <strong aria-live="polite">
                    {eligible === null ? "On hold" : money(eligible)}
                  </strong>
                </div>
                <div>
                  <span>Agency claim</span>
                  <b>{money(c.claim)}</b>
                </div>
              </div>
              <Curve policy={policy} current={net} other={applied ? before : future.net} />
              <div className="graph-foot">
                <span>
                  Net spend <b>{money(net)}</b>
                </span>
                <span>
                  Rate <b>{rate(current.bps)}</b>
                </span>
                <span>
                  Gap <b>{gap === null ? "Held" : money(gap)}</b>
                </span>
              </div>
            </div>
            {proof.check !== "unclear" ? (
              <button
                role="switch"
                aria-checked={applied}
                disabled={busy || recorded}
                className="switch"
                onClick={() => change({ ...changes, [id]: !applied })}
              >
                <span className="toggle">
                  <i />
                </span>
                <span>
                  <b>{proof.label}</b>
                  <small>
                    {proof.source}
                    {proof.change
                      ? "  ·  " +
                        (proof.change.cents > 0 ? "+" : "") +
                        money(proof.change.cents) +
                        " spend"
                      : "  ·  Verified record"}
                  </small>
                </span>
                <strong>
                  {delta !== 0
                    ? (delta > 0 ? "+" : "") + money(delta)
                    : proof.renewed
                      ? "Eligibility"
                      : "At tier"}
                  <small>{delta !== 0 ? "rebate impact" : "check"}</small>
                </strong>
              </button>
            ) : (
              <p className="notice">
                <Info size={16} /> Await a posting ID before recalculating.
              </p>
            )}
          </div>
          <div className="card tabs">
            <div className="tabbar">
              {(["ledger", "policy", "trace"] as const).map((x) => (
                <button key={x} aria-pressed={detail === x} onClick={() => setDetail(x)}>
                  {{ ledger: "Ledger", policy: "Policy", trace: "Decision trace" }[x]}
                </button>
              ))}
            </div>
            {detail === "ledger" ? (
              <table>
                <thead>
                  <tr>
                    <th>Posting</th>
                    <th>Description</th>
                    <th>USD</th>
                  </tr>
                </thead>
                <tbody>
                  {result.entries.map((e) => (
                    <tr key={e.id} className={e.id === proof.source ? "row-new" : ""}>
                      <td className="mono">{e.id}</td>
                      <td>{e.label}</td>
                      <td>{money(e.cents)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={2}>Net spend</td>
                    <td>{money(net)}</td>
                  </tr>
                </tfoot>
              </table>
            ) : detail === "policy" ? (
              <div className="detail">
                <h3>
                  {policy.id} · {policy.markets.join(" / ")}
                </h3>
                <p>
                  Effective {policy.from} until {policy.until} (exclusive).
                </p>
                {policy.bands.map((b) => (
                  <div
                    key={b.floor}
                    className={"line " + (b.floor === current.floor ? "row-new" : "")}
                  >
                    <span>From {money(b.floor)}</span>
                    <b>{rate(b.bps)}</b>
                  </div>
                ))}
                {Object.entries(receipt(c, applied).clauses).map(([k, v]) => (
                  <p key={k}>
                    <b>§ {k} &nbsp;</b>
                    {v}
                  </p>
                ))}
              </div>
            ) : (
              <div className="detail">
                <h3>Read-only checks</h3>
                <p>
                  1. {via ?? "Recorded local model"} suggested {routing.suggested.name}.{" "}
                  {routing.conflict
                    ? "Conflicts with the close file."
                    : "Consistent with the close file."}
                </p>
                <p>
                  2. {routing.required.name} · {proof.source}.{" "}
                  {applied ? "Confirmed in this scenario." : "Pending analyst confirmation."}
                </p>
                <p>
                  3. {policy.id} § band · {money(net)} × {rate(current.bps)} ={" "}
                  {money(current.cents)} before certification.
                </p>
                <p>
                  4. {result.reason}. {recorded ? "Analyst review logged." : "No review logged."} No
                  payment instruction.
                </p>
                {review?.hash && <p className="mono hash">{review.hash}</p>}
              </div>
            )}
          </div>
        </section>
        <aside className="card path">
          <h2>
            <History size={17} /> Review path
          </h2>
          <div className="steps">
            <div className="step">
              <span>1</span>
              <h3>Read the appeal</h3>
              <small>
                {via
                  ? via === "kimi"
                    ? "Kimi K3.1 Pro · Live"
                    : "Qwen3.5 2B · Live"
                  : model + " · Recorded"}
              </small>
              <p>
                <b>{names[finding.topic]}</b>
              </p>
              <q lang={sample.lang.toLowerCase()}>{finding.quote}</q>
              {routing.conflict && (
                <div className="flag">
                  <TriangleAlert size={15} />
                  Model conflicts with records
                </div>
              )}
              <button
                className="plain run"
                disabled={busy}
                onClick={() => {
                  setLive({});
                  setLarger(!larger);
                }}
              >
                {larger ? "Compare 2B" : "Compare 4B"} replay <ArrowRight size={13} />
              </button>
              {local && local.provider !== "replay" && (
                <button disabled={busy} className="plain run" onClick={rerun}>
                  <Play size={13} />
                  Run {local.provider === "kimi" ? "Kimi · paid" : "Ollama"}
                </button>
              )}
            </div>
            <div className="step">
              <span>2</span>
              <h3>{routing.required.name}</h3>
              <small>{proof.source} · Synthetic evidence</small>
              <p>{proof.detail}</p>
              <button
                className="plain link"
                onClick={() => {
                  setDetail("policy");
                  document.querySelector(".tabs")?.scrollIntoView({ block: "nearest" });
                }}
              >
                <FileText size={14} />
                {policy.id} § {routing.required.clause}
                <ArrowUpRight size={14} />
              </button>
            </div>
            <div className="step">
              <span>3</span>
              <h3>Analyst review</h3>
              <p>
                {recorded
                  ? "Logged for finance review. No funds moved."
                  : ready
                    ? "The claim matches. Record your review for finance."
                    : proof.check === "unclear"
                      ? "Request a specific disputed posting."
                      : applied
                        ? "Resolve the remaining difference."
                        : "Confirm the evidence with the switch under the chart."}
              </p>
              <button
                className="button primary wide"
                disabled={!ready || recorded || busy || (server && !review)}
                onClick={record}
              >
                {recorded ? <Check size={16} /> : <ShieldCheck size={16} />}
                {recorded ? "Review logged" : "Record review"}
              </button>
              <small>{local ? "Local SQLite journal" : "In this tab only"} · No payout</small>
            </div>
          </div>
          <a href="#pilot" className="path-link">
            Explore the pilot case <ArrowRight size={15} />
          </a>
        </aside>
      </div>
    </>
  );
}
