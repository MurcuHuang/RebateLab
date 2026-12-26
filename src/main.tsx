import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import {
  Layers,
  ChartNoAxesCombined,
  BriefcaseBusiness,
  Presentation,
  ArrowUpRight,
} from "lucide-react";
import { Desk } from "./Desk.tsx";
import { Evaluation } from "./Evaluation.tsx";
import { Pilot } from "./Pilot.tsx";
import { Briefing } from "./Briefing.tsx";
import { defaults } from "./domain/economics.ts";
import { repo } from "./shared.ts";
import "./style.css";
const nav = [
  ["desk", "Review desk", Layers],
  ["evaluation", "Evaluation", ChartNoAxesCombined],
  ["pilot", "Pilot case", BriefcaseBusiness],
  ["briefing", "Briefing", Presentation],
] as const;
function page() {
  return location.hash.slice(1) || "desk";
}
function App() {
  const [tab, setTab] = useState(page);
  const [assumptions, setAssumptions] = useState(defaults);
  useEffect(() => {
    const handle = () => {
      setTab(page());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", handle);
    return () => window.removeEventListener("hashchange", handle);
  }, []);
  const selected = nav.find(([id]) => id === tab)?.[0] ?? "desk";
  return (
    <>
      <header className="top">
        <div className="shell bar">
          <a href="#desk" className="brand">
            <img src="./mark.svg" width="34" height="34" alt="" />
            RebateLab
          </a>
          <nav>
            {nav.map(([key, label, Icon]) => (
              <a key={key} href={"#" + key} aria-current={key === selected ? "page" : undefined}>
                <Icon size={16} />
                {label}
              </a>
            ))}
          </nav>
          <a className="git" href={repo} target="_blank" rel="noreferrer">
            GitHub <ArrowUpRight size={15} />
          </a>
        </div>
      </header>
      <main className="shell">
        <div hidden={selected !== "desk"}>
          <Desk />
        </div>
        {selected === "evaluation" && <Evaluation />}
        {selected === "pilot" && <Pilot a={assumptions} change={setAssumptions} />}
        {selected === "briefing" && <Briefing a={assumptions} />}
      </main>
      <footer className="shell">
        <span>RebateLab &nbsp; / &nbsp; Synthetic agency data · USD · No payments</span>
        <a href={repo + "/blob/main/docs/methods.md"} target="_blank" rel="noreferrer">
          Methods & sources <ArrowUpRight size={13} />
        </a>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
