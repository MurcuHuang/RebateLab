# Field guide for an embedded API pilot

**Decision for the account team:** pursue a low-effort design conversation with a media finance platform. Keep a single agency on self-serve unless verified traffic changes the economics. The product hypothesis is that analysts lose time identifying the right evidence across languages during close. Discovery must establish whether that actually happens.

## Prospect research

These are public product signals, not leads, customers, partners or statements of buying intent. No outreach has been sent.

| Account to research | Public signal | First conversation | Disqualifier |
|---|---|---|---|
| Mediaocean / Prisma | [Prisma Finance](https://go.prisma.mediaocean.com/prisma-finance) describes invoice matching, billing reconciliation and ERP integration. | Ask the media finance product lead where unresolved multilingual exceptions go after automated matching. Offer the late-invoice test as an extension to existing reconciliation. | If existing exception automation already meets target time and accuracy, stop. |
| ADvendio | [Commitments](https://www.advendio.com/advendio-unveils-new-commitments-feature) historically described agency arrangements and financial thresholds. | Verify the feature and market are still relevant. Ask how disputed credits affect tier recalculation across customers. | If contracts require bespoke coding for every account, propose one discovery session only. |
| Operative | [IBMS](https://www.operative.com/products/ibms/) spans advertising workflows including reconciliation and finance. | Ask whether an agency-facing exception queue exists and whether the platform or each broadcaster controls data processing. | If there is no shared use case or data authority, do not forecast aggregate volume. |

Prioritize a platform with a repeatable workflow and a product owner across tenants. Each row is a research hypothesis. Public product pages establish workflow adjacency only. No account is assigned invented transaction volume.

### Sample first email, unsent

**Subject — An exception test for quarter-end media reconciliation**

Hi team,

When an agency disputes a volume rebate, how does your analyst distinguish a late invoice from duplicate spend? In a synthetic quarter close, two local models read the same message differently. A settlement check resolved a $4,320 gap without letting either model change the books.

Could we spend 20 minutes mapping how your team handles the exceptions left after automatic matching? I can bring a working browser demo. No customer files are needed for that discussion.

## Qualification call

1. Ask Finance to walk through one closed exception, including the first wrong turn. Record queue volume **after** ordinary matching, by language, issue and account. Never substitute total invoices for eligible appeals.
2. Ask the analytics lead for median and tail handling time, reopens and escalation rates. Identify the cost of a false confirmation separately from time saved.
3. Ask Engineering who owns register IDs, effective dates, credits, currency normalization, API quotas and rollback. Identify which data must stay local.
4. Ask Security about the minimum export, residency, retention, access approval and a written stop condition. Require data approval before processing any sample.
5. Ask the sponsor who controls budget, who signs acceptance, when procurement can review terms and what happens if a rules-only baseline wins.

## Price the work before proposing a contract

The [interactive model](https://murcuhuang.github.io/RebateLab/#pilot) splits buyer value and provider usage. In the Network illustration the buyer has 2,400 cases per month. Each manual review takes 12 minutes. Assume 60% take five minutes with assistance. Every other case retains the full 12 minutes. Model accuracy is **not** the assisted fraction.

| Calculation | Monthly result |
|---|---:|
| 2,400 × 60% × (12 − 5) ÷ 60 | 168 hours |
| 168 × $42 loaded hourly cost | $7,056 capacity value |
| 2,400 × (1,200 × $2 + 500 × $10) ÷ 1,000,000 | $17.76 model usage |
| $7,056 − $950 operations − $17.76 | $6,088.24 net capacity value |

Subtract $18,000 setup once from twelve months for **$55,058.88** of illustrative first-year capacity value. The setup payback is approximately 2.96 months. Break-even is 836 monthly appeals. At 2,400 cases, recovering setup within a year needs roughly **2.45 minutes saved per assisted case**. None of these are measured savings. Additional exception costs, missed claims and change management could erase them.

Only **$213.12** flows to the API provider per year in that example. The $12,000 annual usage screen in the demo is an illustrative field allocation rule, not vendor policy or a contract minimum. At $0.0074 per call it requires 135,136 calls per month. The Platform scenario assumes 150,000 and projects $13,320 a year. Verify a feasible rollout across tenants, margin, support load and data rights before treating the opportunity as qualified. If the smaller local model meets requirements at lower total cost, do not sell a migration solely on model size.

## A mutual plan, subject to approval

| Window | Owner | Deliverable and exit criterion |
|---|---|---|
| Days 1–5 | Finance + security | Agree on five markets or fewer, policies, baseline, de-identification and data path. Freeze 500 approved closed cases, stratified by issue and language. Include ambiguous and high-value cases. Separate prompt development data. |
| Days 6–12 | Solutions engineer | Run baseline, local and approved API arms on the same cohort. Keep invalid outputs in the denominator. Capture evidence conflicts, latency, usage and any unexpected writes. |
| Days 13–23 | Operations | Blind reviewers to the original outcome. Assign each case to different analysts for manual and assisted arms. Randomize order and balance analyst load. Reconcile label disagreements through an independent adjudicator. |
| Days 24–30 | Sponsor + procurement | Review errors, paired times, actual unit costs, capacity plan and risk. Obtain written pilot acceptance or document a no-go. Escalate data and support terms to the accountable owners. |

Proposed gates, to be agreed before the run:

- At least 475 of 500 correct routes. Inspect every language slice, ambiguous note and high-value mistake. Repeat high-risk cases across runs.
- At least 25% reduction in total handling minutes on the same cohort, including rework. Report per-case paired differences and uncertainty alongside the aggregate.
- Zero unauthorized writes and zero wrong confirmed amounts versus the adjudicated ledger. Report the count of confirmed cases, coverage and abstentions. Zero confirmations cannot pass. Block any critical error immediately.
- Model plus operations and implementation cost below measured capacity value over 12 months. A customer must identify how freed capacity will be used. No projected savings count as recognized revenue.

**Close request.** If the gates pass, ask Finance for a signed scorecard, Engineering for an agreed rollout owner, and Procurement for a usage-based quote with a monthly cap, named support contacts and a 30-day cancellation review. Start with one region in shadow mode. If any gate fails, retain manual review, share the error set with the product team and agree on a fresh holdout before reconsidering.

## Objections to rehearse

**“Why use a model when a join finds the invoice?”** Use the join alone wherever structured data already identifies the discrepancy. Test language routing only on the remaining unstructured intake. A model must beat the existing workflow on that subset.

**“Why Kimi?”** Evaluate K3.1 Pro as a candidate for structured, multilingual intake under the same schema and frozen cases. Its API fit is testable today. Its quality, latency, data terms and economics must be established for this customer.

**“Can we automate approval?”** The two local models shared errors and no financial controls have been certified. Keep the existing approval authority. Offer a shadow trial with an explicit kill switch.
