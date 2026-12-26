import { useState } from "react";
import { ArrowUpRight, Download } from "lucide-react";
import { stats, otherStats, pairs, download, repo } from "./shared.ts";
import { names } from "./domain/triage.ts";
import "./evaluation.css";

export function Evaluation() {
  const [language, setLanguage] = useState("All");
  const [slice, setSlice] = useState("misses");
  const [selected, choose] = useState(0);
  const runs = [
    { name: "Qwen3.5 2B", results: stats },
    { name: "Qwen3.5 4B", results: otherStats },
  ];
  const { name, results } = runs[selected]!;
  const rows = results.scored.filter((r) => language === "All" || r.lang === language);
  const visible = rows.filter((s) => {
    const pair = pairs.find((p) => p.id === s.id)!;
    return (
      slice === "all" ||
      (slice === "misses" && !s.correct) ||
      (slice === "shared" && pair.sharedMiss) ||
      (slice === "split" && !pair.agree)
    );
  });
  const languages = ["All", "EN", "ES", "DE", "PT", "ZH"];
  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Model evaluation</h1>
          <span className="chip">Recorded inference</span>
        </div>
        <button
          className="button secondary"
          onClick={() => download("eval-" + selected + ".json", { model: name, ...results })}
        >
          <Download size={15} />
          Export run
        </button>
      </div>
      <div className="eval-top">
        <section className="card padded">
          <div className="sectionhead">
            <h2>Correct issue classification</h2>
            <small>Same 48 synthetic appeals</small>
          </div>
          {runs.map((r, i) => (
            <button
              key={r.name}
              className="meter"
              aria-pressed={i === selected}
              onClick={() => choose(i)}
            >
              <b>{r.name}</b>
              <span>
                <i style={{ width: (r.results.correct / results.total) * 100 + "%" }} />
              </span>
              <strong>
                {r.results.correct} / {results.total}
              </strong>
            </button>
          ))}
          <div className="meter baseline">
            <b>EN keywords</b>
            <span>
              <i style={{ width: (stats.baseCorrect / results.total) * 100 + "%" }} />
            </span>
            <strong>
              {stats.baseCorrect} / {results.total}
            </strong>
          </div>
          <p className="note">
            Select a model to inspect its misses. The English keyword baseline has no translations.
            Use the EN filter for a language-matched view.
          </p>
        </section>
        <section className="card hero">
          <h2>{name} · Local run</h2>
          <strong>{((results.correct / results.total) * 100).toFixed(1)}%</strong>
          <p>
            {results.total - results.correct} routing misses · {results.invalid} invalid responses
          </p>
          <div className="duo">
            <div>
              Median<b>{results.p50} ms</b>
            </div>
            <div>
              p95<b>{results.p95} ms</b>
            </div>
            <div>
              Max (incl. startup)<b>{Math.max(...results.scored.map((r) => r.ms))} ms</b>
            </div>
          </div>
        </section>
      </div>
      <section className="card findings">
        <div className="sectionhead">
          <h2>Prediction log</h2>
          <div className="filters">
            <select
              aria-label="Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {languages.map((l) => (
                <option key={l} value={l}>
                  {l === "All" ? "All languages" : l}
                </option>
              ))}
            </select>
            <select
              aria-label="Result filter"
              value={slice}
              onChange={(e) => setSlice(e.target.value)}
            >
              <option value="misses">Misses only</option>
              <option value="split">Disagreements</option>
              <option value="shared">Same wrong answer</option>
              <option value="all">All predictions</option>
            </select>
          </div>
        </div>
        <div className="pair-links">
          Across both runs,{" "}
          <button
            onClick={() => {
              setSlice("split");
              setLanguage("All");
            }}
          >
            {pairs.filter((p) => !p.agree).length} predictions differ
          </button>{" "}
          and{" "}
          <button
            onClick={() => {
              setSlice("shared");
              setLanguage("All");
            }}
          >
            {pairs.filter((p) => p.sharedMiss).length} agree on the wrong answer
          </button>
          .
        </div>
        <div className="comparison">
          {language} · {name} {rows.filter((r) => r.correct).length}/{rows.length} correct &nbsp; /
          &nbsp; Keywords {rows.filter((r) => r.baseCorrect).length}/{rows.length} &nbsp; / &nbsp;
          Showing {visible.length} rows
        </div>
        <div className="pred labels">
          <span>ID</span>
          <span>Appeal · highlighted model quote</span>
          <span>Expected</span>
          <span>{name}</span>
          <span>{runs[1 - selected]!.name}</span>
          <span>Keywords</span>
        </div>
        {visible.map((r) => {
          const q = r.prediction?.quote ?? "";
          const idx = r.note.indexOf(q);
          return (
            <div key={r.id} className="pred">
              <span className="mono">
                {r.id}
                <small>
                  {r.lang} · {r.ms} ms
                </small>
              </span>
              <span lang={r.lang.toLowerCase()}>
                {r.note.slice(0, idx)}
                <mark>{q}</mark>
                {r.note.slice(idx + q.length)}
              </span>
              <span data-label="Expected">{names[r.expected]}</span>
              <span data-label={name} className={r.correct ? "correct" : "miss"}>
                {r.prediction ? names[r.prediction.topic] : "Invalid"}
              </span>
              <span data-label={runs[1 - selected]!.name}>
                {
                  names[
                    runs[1 - selected]!.results.scored.find((x) => x.id === r.id)!.prediction!.topic
                  ]
                }
              </span>
              <span data-label="Keywords">{names[r.base]}</span>
            </div>
          );
        })}
        {!visible.length && (
          <p>No misses in this slice. Clear the filter to see every prediction.</p>
        )}
      </section>
      <div className="eval-note">
        <p>
          Labels were written for this demo. Topics and quote matching are evaluated separately. A
          literal quote can still support the wrong conclusion. No Kimi calls are included.
        </p>
        <a
          className="link"
          href={repo + "/blob/main/docs/methods.md"}
          target="_blank"
          rel="noreferrer"
        >
          Protocol <ArrowUpRight size={14} />
        </a>
      </div>
    </>
  );
}
