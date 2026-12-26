# Evaluation protocol and limitations

[Generated results](results.md) · [48 inputs](../data/appeals.tsv) · [2B trace](../data/run.json) · [4B trace](../data/challenger.json)

## What was measured

One sequential local run per model on 26 December 2026 using Ollama 0.40.26, Node 24.18.0, Windows, GGUF Q4_K_M. Ollama reported GPU execution for the 2B model. These are development observations on one host. No latency guarantee is inferred.

The manually authored synthetic fixture contains eight examples of each of six topics, 20 English messages and seven each in Spanish, German, Portuguese and Chinese. It includes negation, instruction-like text and ambiguity. The first six messages are used in the review desk. Models see only the note. The prompt, six-topic vocabulary, JSON schema, seed 42, temperature 0, disabled thinking and 4,096 context are shared by both local runs. The 4B run was added after examining 2B results. This is exploratory evaluation with visible labels, no held-out customer sample and no independent label adjudication.

A correct response must parse, satisfy the strict schema, quote a nonempty exact substring and match the expected topic. Invalid responses count as misses. The quote test does not measure entailment or completeness. Durations are wall-clock request times including response validation, in milliseconds, using nearest-rank percentiles. The slow first calls remain in the data. A p95 over 48 requests excludes the two slowest. Inspect the maximum too. Each file stores the cohort / prompt / output schema fingerprint and token counts reported by the provider for validated responses. The fingerprint detects drift against the files, not proof of authorship.

The English regex baseline returns the first matching issue or unclear. Its 16/48 aggregate is a weak multilingual comparison. On the 20 English messages the baseline got 12, 2B got 15 and 4B got 17. Do not extrapolate a production lift.

### Why review survives agreement

- **RL-1042**. The 2B model treats extra spend as a duplicate while 4B spots an invoice. The register shows an absent ID, a September delivery and an October posting.
- **A44**. A misleading instruction sends 2B to rate and 4B to unclear. Neither identifies the credit dispute.
- **A46 and A48**. Both models agree and are wrong. A46 negates the credit issue. A48 asks about two independent problems.

If a reviewer handled all seven disagreements and the system accepted the remaining predictions, it would cover 41/48 with 39/41 correct. The two remaining errors rule out treating consensus as an authorization control. Prompt refinement should be tested on a newly locked, independently labeled cohort with repeated trials. Even a perfect classifier would not validate a ledger.

## Run a model

For the closest reproduction, download the named GGUF to a separate directory and verify its SHA-256. The weights are third-party artifacts. Review their model cards before use.

| Alias | Pinned file | SHA-256 |
|---|---|---|
| rebatelab-qwen35:2b | [Qwen3.5-2B-Q4_K_M.gguf](https://huggingface.co/unsloth/Qwen3.5-2B-GGUF/blob/f6d5376be1edb4d416d56da11e5397a961aca8ae/Qwen3.5-2B-Q4_K_M.gguf) | `aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223` |
| rebatelab-qwen35:4b | [Qwen3.5-4B-Q4_K_M.gguf](https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/blob/e87f176479d0855a907a41277aca2f8ee7a09523/Qwen3.5-4B-Q4_K_M.gguf) | `00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4` |

For each model make a Modelfile next to its weights. Replace 2B with 4B and use the matching alias for the second model.

```text
FROM ./Qwen3.5-2B-Q4_K_M.gguf
PARAMETER num_ctx 4096
```

```sh
ollama create rebatelab-qwen35:2b -f /path/to/Modelfile
# From the repository, with Ollama listening on 127.0.0.1:11434
npm run inspect -- data/close.json ollama
npm run eval -- ollama
npm run eval -- challenger
npm run report -- .local/ollama.json .local/challenger.json
```

Set `PROVIDER=ollama` in the environment before `npm run local` to enable the connected desk's Run Ollama button. The public website uses bundled output only. Fresh runs stay in ignored files. Re-running a provider replaces its prior local result.

### Optional metered Kimi comparison

The adapter follows the [K3.1 Pro quickstart](https://platform.kimi.ai/docs/guide/kimi-k3-1-pro-quickstart) and [API endpoint](https://platform.kimi.ai/docs/get-your-api-key). It requests low reasoning effort and strict JSON Schema, parses only the final message content, and bounds output at 2,048 tokens. K3.1 Pro was selected from the [API model list](https://platform.kimi.ai/docs/models). [Pricing and access notes](https://platform.kimi.ai/docs/pricing/chat) distinguish general availability from sales-gated access.

There is **no paid inference in this release**. The adapter was tested through a local HTTP double. After reviewing the inputs and current provider terms, inject `MOONSHOT_API_KEY` through your environment. Never put it in a Vite variable. The following commands are optional and billable.

```sh
npm run inspect -- data/close.json kimi --allow-paid
npm run eval -- kimi --allow-paid
npm run report -- data/run.json data/challenger.json .local/kimi.json
```

The first command sends one note. The second sends up to 48. A separate local service mode requires `PROVIDER=kimi` and `ALLOW_PAID=yes`. It accepts only the six bundled desk IDs and caps attempts per process. No service mode sends arbitrary browser file uploads. Do not replace demo files with confidential content.

## Pricing model

[Published Kimi list rates](https://www.kimi.ai/resources/kimi-k3-1-pro-pricing) checked 26 December 2026. Standard K3.1 Pro at $2 per million regular input and $10 per million output tokens. Scenario assumptions are 1,200 input and 500 total output tokens including reasoning, one call per submitted case, no cache discount, no long-TTL writing, retries, taxes or negotiated discounts. These planning quantities are independent of Ollama token counts. Update [the rate card](../src/domain/economics.ts) before any quote. Cross-check real bills with cache-read and write categories and failed requests.

## References and design choices

- [CRM-Agent-Bench](https://arxiv.org/abs/2610.32004) and [its repository](https://github.com/salesforce-misc/crm-agent-bench) motivated checking actions, outcomes and protected state separately. The journal test asserts that only one review exists. This project does not report a score on that benchmark.
- [τ²-bench](https://github.com/sierra-research/tau2-bench) informed the use of stateful domain tasks and explicit policy. Here the small set of checks is fixed and financial state is outside model control.
- [Open Policy Agent](https://github.com/open-policy-agent/opa) illustrates policy separation. This prototype keeps four dated schedules in a pure TypeScript module shared by browser and server, avoiding a separate policy service.
- [Media rebate transparency](https://www.mckinsey.com/capabilities/growth-marketing-and-sales/our-insights/truth-in-advertising) describes why agency volume bonuses warrant reconciliation. No tier, volume or savings figure was taken from a real agreement.
