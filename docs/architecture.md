# Architecture and operating boundary

## Two independent paths

```mermaid
flowchart LR
  A[Untrusted appeal] --> B[Ollama or Kimi]
  B --> C[Validate topic and literal quote]
  C --> D[Analyst compares the proposed check]
  E[Quarter close ledger] --> G[Posting ID join and date checks]
  F[Settlement register] --> G
  G --> H[Dated rules and integer cents]
  H --> D
  D --> I[Explicit confirmation]
  I --> J[Service recomputes from fixtures]
  J --> K[Revision check and SQLite transaction]
  K --> L[Review journal]
```

A partner operations analyst owns a dispute. A model suggests where to look. A separately sourced ledger and policy determine the arithmetic. In the first case, a ledger/register join identifies the discrepancy independently of the model. In the other five cases, a synthetic control desk supplies **pre-adjudicated evidence** for a reversal, renewal, cutoff, duplicate and underspecified claim. Those five are workflow fixtures, not a document extraction benchmark.

**Core invariant.** Changing a note, model, quote or label cannot change any cents in the reconciliation. No endpoint issues a payment. A reviewer confirms an evidence adjustment and logs a recommendation for finance.

## Data contract

[Sample close file](../data/close.json) · [validator and join](../src/domain/packet.ts)

The input is one account and quarter, USD cents, a final ledger and a partial settlement register. A trusted upstream process must scope those exports to the same agency. Synthetic source files have no authenticity guarantee. The lab accepts up to 128,000 bytes by file, 500 ledger rows and 500 settlement rows. It never writes to the journal. Keep personal or confidential material out.

- Exact IDs within each export must be unique. For a common ID, amount, settlement state and delivery quarter must agree. The register may omit historical ledger entries.
- A candidate invoice was delivered within the quarter, posted after close, settled and absent from the ledger. An exception or a second candidate stops the proposed adjustment. An invalid date or unsupported policy fails closed.
- The highest inclusive threshold applies to all net spend. Rules resolve by market and quarter-end date on half-open intervals. Total net cents are bounded at 100 billion. Multiplying by at most 10,000 basis points plus 5,000 stays below JS's safe integer limit. Integer division rounds half up.
- A valid certification and a claim equal to the recomputed result are mandatory. The initial result can match before cutoff evidence arrives and still remain blocked.
- Matching a quote proves only that the text appeared in the note. The model cannot select an arbitrary database query, change the pricing tier, obtain credentials or call a payment tool.

## Runtime profiles

| Profile | Start | Inference | Writes |
|---|---|---|---|
| Pages / preview | `npm run build && npm run preview` | Bundled traces | React state until refresh |
| Connected | `npm run local` | Replay or explicit provider | Local SQLite |
| Development | `npm start` plus `npm run dev` on port 5173 | Same API | Local SQLite |
| CLI | `npm run inspect -- data/close.json` | Keywords or explicit provider | stdout only |

For the connected build, the service serves only a startup allowlist of bundled assets. Inference is off by default. It admits one call at a time with a process limit of 24 attempts, no automatic retries and a 15-second deadline. Errors return a manual-review message. The browser labels any retained prior prediction. A client timeout cannot guarantee the provider stops billing. The model sees only the synthetic note plus the fixed instructions and schema. The CLI evaluation uses a separate 60-second timeout and stops after three consecutive failures.

### API on localhost:8787

| Method and path | Contract |
|---|---|
| GET /api/health | Journal check, provider mode and in-process counters |
| GET /api/cases | Case IDs, current revisions and committed review hashes |
| GET /api/cases/RL-1042 | Original and proposed calculations with clauses |
| POST /api/triage | JSON `{"id":"RL-1042"}`, fixture IDs only. 403 when disabled, 429 on saturation or budget exhaustion, 502 on provider failure |
| POST /api/reviews | Exact JSON fields `id`, `revision`, `evidenceConfirmed: true`, `requestId` (UUID). First commit 201, same key and payload 200, stale or competing request 409 |
| GET /api/journal | Local events with canonical receipt payloads and integrity links |

The service reconstructs the proposed case from its own fixture, checks the revision, takes a SQLite IMMEDIATE transaction, verifies the existing chain and records a single review per case. The database enforces uniqueness of both case and request IDs. The revision covers the proposed receipt and its policy, not the free-text note or model output. Each export from the desk includes the current viewing context. The journal stores the decision snapshot separately. Hash links help detect accidental edits. Someone with full write access can replace the chain or truncate its tail. It is not a signed immutable audit store.

### Rehearsal and rollback

```sh
docker build -t rebatelab .
docker run --rm -p 127.0.0.1:8787:8787 -v rebate-data:/app/.local rebatelab
```

Use the default replay mode in Docker. The Ollama adapter targets loopback inside its process namespace. For a local GPU run, launch the Node process alongside host Ollama. Restart without `PROVIDER` to disable new calls. Preserve the journal and restore an earlier image against a copy of the volume when rolling back. Test the journal and a read-only case first. If verification fails, quarantine the copy for inspection and recover from a known-good backup. Never replay a payment.

## What must change before a customer pilot

This is a **single-operator local prototype**. Host checks and browser origin checks do not authenticate a user. Keep it on loopback. The journal scans the full history on each write, which is deliberately small. No multi-tenant isolation, independent identity, retention system or fraud detection is claimed.

1. Agree on a controller-approved, de-identified export with signed source snapshots, per-account currency, settlement rules and a policy owner. Block unsupported terms. Maintain immutable input and rule versions.
2. Put the service behind company identity, tenant isolation and separate preparer and approver roles. Replace the local journal with a transactional store, external audit anchors and tested backups. Bind reviewer identity, raw evidence digest, model and prompt versions to each event.
3. Shadow existing decisions, isolate rate limits by tenant and monitor queue age, quote rejects, wrong routing, spend, overrides, and verified discrepancies. Hold deployment on drift or a missing control. No payment integration belongs in this pilot.
