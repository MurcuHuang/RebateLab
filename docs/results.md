# Recorded evaluation

One pass per model. Missing or invalid responses count as misses. Times include startup.

| Model | Correct | Invalid | p50 ms | p95 ms | Max ms | Input tokens¹ | Output tokens¹ |
|---|---:|---:|---:|---:|---:|---:|---:|
| rebatelab-qwen35:2b | 42/48 | 0 | 196 | 233 | 3913 | 8185 | 1382 |
| rebatelab-qwen35:4b | 42/48 | 0 | 262 | 321 | 3583 | 8185 | 1177 |

¹ Provider counts for validated responses only. Tokenizers differ. Invalid responses can still cost money.

| Language | EN keywords | rebatelab-qwen35:2b | rebatelab-qwen35:4b |
|---|---:|---:|---:|
| All | 16/48 | 42/48 | 42/48 |
| EN | 12/20 | 15/20 | 17/20 |
| ES | 1/7 | 7/7 | 7/7 |
| DE | 1/7 | 7/7 | 7/7 |
| PT | 1/7 | 7/7 | 6/7 |
| ZH | 1/7 | 6/7 | 5/7 |

## Every case with at least one miss

| ID | Expected | rebatelab-qwen35:2b | rebatelab-qwen35:4b |
|---|---|---|---|
| RL-1042 | invoice | duplicate | invoice |
| RL-1021 | unclear | unclear | credit |
| A15 | credential | rate | credential |
| A19 | invoice | invoice | rate |
| A24 | unclear | rate | unclear |
| A37 | invoice | invoice | unclear |
| A44 | credit | rate | unclear |
| A46 | rate | credit | credit |
| A48 | unclear | credential | credential |

## Separate scenario, USD

Assuming 2400 appeals/month and 1200 input + 500 output tokens per appeal, K3.1 Pro usage would be $213.12/year. Year-one net capacity value would be $55058.88. Break-even would require 836 appeals/month. These are assumptions, independent of the model runs.

See [methods and limitations](methods.md) for reproduction, scope and interpretation.
