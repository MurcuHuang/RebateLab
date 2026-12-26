# RebateLab

**A $12,000 invoice changed a quarterly rebate by $4,320. Two models disagreed on why.**

[Open the live desk](https://murcuhuang.github.io/RebateLab/) · [Buyer briefing](https://murcuhuang.github.io/RebateLab/#briefing) · [Evaluation report](docs/results.md) · [中文导览](docs/zh.md)

[![Verify and publish](https://github.com/MurcuHuang/RebateLab/actions/workflows/verify.yml/badge.svg)](https://github.com/MurcuHuang/RebateLab/actions/workflows/verify.yml)

RebateLab is a working sales engineering prototype for a media platform's partner finance team. It turns a multilingual agency appeal into a reviewable ledger adjustment, then asks whether the workload justifies an enterprise API deal.

[![Model comparison, invoice confirmation and analyst review in the actual workbench](docs/review.gif)](https://murcuhuang.github.io/RebateLab/)

## Try to break the recommendation

1. Open **Cobalt Media**. Qwen3.5 2B suspects duplicate spend. Select **Compare 4B replay**. The second model sees a missing invoice. Both leave the calculated rebate at $7,920.
2. Select **Include late invoice**. An independent settlement record moves spend from $396,000 to $408,000. The whole-quarter rate jumps from 2% to 3%. Inspect **Policy**, **Decision trace** and the exported case.
3. Open **Evidence lab → Below tier**. The ledger now closes at $399,999.99. Add one cent to the invoice in the JSON. Watch the rate change while the unmatched claim remains blocked.
4. In [Evaluation](https://murcuhuang.github.io/RebateLab/#evaluation), inspect the two cases where both models made the same mistake. In [Pilot case](https://murcuhuang.github.io/RebateLab/#pilot), switch from Network to Platform and change the assisted share to zero. Click **Present this scenario** to see the buying recommendation update in the briefing.

## Three decisions

| Question | Evidence | Decision |
|---|---|---|
| Can an LLM resolve the dispute? | Two local models each classified **42/48** synthetic messages correctly. They disagreed on seven and agreed on two wrong answers. | Let the model suggest a check. Require independent records and a human review. |
| Can concurrent reviewers double-log a case? | The [loopback test](scripts/bench.ts) submits 32 competing confirmations. One commits and 31 conflict. | Recompute in the service, compare revisions and enforce uniqueness in SQLite. |
| Should the provider staff this opportunity? | The Network preset models **$55,059** in first-year net capacity value but only **$213** in annual API usage. | Start self-serve. Qualify an embedded platform with verified aggregate demand before allocating field engineers. |

**Scope.** All agencies, claims, policies and buyer assumptions are fictional. The hosted app runs locally in the browser with recorded inference and tab-only review state. The measured runs used Ollama. Kimi K3.1 Pro has a tested HTTP adapter and an opt-in paid path. There are no live Kimi scores, customer deployments, realized savings or money movement in these results.

## Run locally

Node 24.14+ on the Node 24 line and npm. No API key, Python or database setup required.

```sh
git clone https://github.com/MurcuHuang/RebateLab.git
cd RebateLab
npm ci
npm test
npm run report
npm run local
```

Open [localhost:8787](http://127.0.0.1:8787). This connected build persists confirmed reviews in `.local/reviews.db`. To get a fresh, stateless demo, use `npm run build` then `npm run preview`. For live inference, use the [provider runbook](docs/methods.md#run-a-model). To inspect a new synthetic file, run `npm run inspect -- data/close.json` or edit it in Evidence lab.

## Review the work

| Reader | Start here |
|---|---|
| Finance sponsor | [Six-page briefing](docs/briefing.pdf) · [economics formulas](src/domain/economics.ts) |
| Account lead | [Prospect signals, discovery, objections and 30-day close plan](docs/field-guide.md) |
| Engineer | [Architecture, API, local deployment and rollback](docs/architecture.md) · [rules](src/domain/policy.ts) |
| Evaluator | [Reproduction and limitations](docs/methods.md) · [inputs](data/appeals.tsv) · [2B outputs](data/run.json) · [4B outputs](data/challenger.json) |
| Independent reviewer | [Audit checklist](docs/review.md) · [CI workflow](.github/workflows/verify.yml) |

Built with React 19, Vite 8, TypeScript, Zod, Node's SQLite module and Playwright. No LLM judge, rendered answer keys or external analytics are needed to grade a run.
