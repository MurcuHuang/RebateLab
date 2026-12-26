# Independent review

Start from an unmodified checkout with Node 24.14+ on the Node 24 line. No account, external model or payment is required for verification after installing dependencies and Chromium.

```sh
npm ci
npm run check
npm test
npm run report
npm run bench
npm run build
npx playwright install chromium
npm run e2e
npm run build:local
npm run smoke
```

Set `CHROME=1` to use an installed Google Chrome instead of downloading Chromium. With the optional local model installed, `npm run smoke -- --ollama` also tests live inference against the temporary API. The smoke script creates an in-memory database for the browser session. `npm run capture` regenerates the briefing, review GIF and ignored short video from the static build using Chromium and ffmpeg on PATH.

## Falsification checklist

| Try this | Expected | Implementation |
|---|---|---|
| Switch between model predictions on RL-1042 | The suggested route changes, the arithmetic stays put. | [desk](../src/Desk.tsx), [reconcile](../src/domain/reconcile.ts) |
| Enter invalid JSON, duplicate IDs, a delivery outside the quarter or a second unmatched invoice | The lab rejects or holds the proposal. | [join](../src/domain/packet.ts), [tests](../tests/domain.test.ts) |
| Change cents from 399999 to 400000 on the late invoice | Rate jumps from 2% to 3%. The original $12,240 claim still fails equality. | [policy](../src/domain/policy.ts) |
| Change a model quote to an invented snippet | Validation fails. Preserve a misleading literal snippet and it can pass. | [triage](../src/domain/triage.ts) |
| Put a fabricated payout into the HTTP confirmation | 400, with no ledger mutation. Retry an identical confirmed request for 200. Reuse its key across cases for 409. | [API tests](../tests/api.test.ts) |
| Send 32 competing review requests | Exactly one new row. The load script also times 1,024 local reads with 16 clients. | [bench](../scripts/bench.ts) |
| Zero out assisted share | The case for purchase disappears. Model usage still costs money. | [economics](../src/domain/economics.ts) |

## Scope of the evidence

- The recorded runs are paired on IDs, prompt and schema. [Report code](../scripts/report.ts) uses the labeled TSV only after inference. Check [provider payloads](../server/provider.ts) for label leakage. The embeddings of outputs in a static website make the demo reproducible, not independent proof of a historical inference run. Re-run the models to verify behavior.
- HTTP contract tests cover a loopback Kimi double. No provider response was fabricated as a real measurement. The checked-in sample JSON contains only synthetic data. Inspect the first row of each run to see different conclusions.
- The load test targets a single Node process and local in-memory SQLite. It excludes inference, network transit, customer authentication, storage contention across hosts and production deployment. CI should assert state, not a speed threshold.
- [Known boundaries](architecture.md) include pre-adjudicated evidence in five desk cases, static currency and rules, a local unauthenticated service, a mutable demonstration journal and no money movement.
- [Field assumptions](field-guide.md) are proposals. No open pipeline, genuine customer pilot or contracted revenue is represented.

## File map

`src/domain` holds pure business logic. `src/*.tsx` renders the desk, lab, evaluation, pilot model and live briefing. `server` owns the provider and review boundary. `scripts` contains reproducible measurements and captures. `tests` covers domain behavior, HTTP and browser journeys. `data` contains only the demo inputs and raw local model outputs. CI publishes only `dist`.
