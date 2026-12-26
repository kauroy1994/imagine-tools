# When do reconstructed tools improve simulation QA?

**Controlled replay on 990 questions across four domains.** GPT-5.3-Codex reconstructed 1,412 of 3,128 previously rejected tool proposals. Those reconstructions supplied 432 final answers. With the original fallback answers held fixed, 318 decisions became correct, and none went from correct to incorrect. The gain was 10.87 percentage points among the 2,926 decisions with a rejected proposal and 0.382 points across all 83,160 decisions. These estimates answer different questions. A system can benefit substantially when it proposes a missing operation yet rarely make that proposal.

## 1. Downstream evidence

We matched each question across three original proposers, four prompt settings, and seven acquisition budgets (0, 1, 2, 3, 4, 6, 10). Each row below includes the same 83,160 decisions. We report the two fallback rules separately. Accuracy divides correct responses by all decisions, coverage counts correct plus wrong responses, and precision conditions on answering. Format errors and abstentions contribute zero to accuracy. All changes use the original tool-imagination arm as the reference.

| Fallback rule | Arm | Correct | Accuracy | Coverage | Precision | Accuracy change in pp [95% interval] |
|---|---|---:|---:|---:|---:|---:|
| Allowed | Imagined questions only | 21,989 | 26.44% | 48.92% | 54.05% | Separate historical comparison |
| Allowed | Original tool imagination | 22,985 | 27.64% | 51.49% | 53.67% | Reference |
| Allowed | + Qwen3.6-27B | 23,021 | 27.68% | 51.51% | 53.74% | +0.043 [0.024, 0.065] |
| Allowed | + GPT-5.3-Codex | 23,303 | 28.02% | 51.69% | 54.21% | +0.382 [0.302, 0.470] |
| Abstain on fallback | Imagined questions only | 8,832 | 10.62% | 12.53% | 84.73% | Separate historical comparison |
| Abstain on fallback | Original tool imagination | 8,952 | 10.76% | 12.08% | 89.09% | Reference |
| Abstain on fallback | + Qwen3.6-27B | 9,006 | 10.83% | 12.15% | 89.15% | +0.065 [0.039, 0.095] |
| Abstain on fallback | + GPT-5.3-Codex | 9,380 | 11.28% | 12.60% | 89.50% | +0.515 [0.421, 0.615] |

**Where the gains come from.** With fallback allowed, Codex corrected 154 wrong answers and turned 164 abstentions into correct answers. Of 338 displaced fallback operations, 110 already gave the right answer, 154 gave the wrong answer and became correct, 70 had returned no answer and became correct, and four stayed wrong. The remaining 94 uses resolved other abstentions. Qwen displaced 44 fallback operations and added 36 correct outcomes overall (24 corrections and 12 resolved abstentions). Without fallback, Codex resolved 432 abstentions with 428 correct and four wrong answers. Qwen resolved 54 with all 54 correct. Counting only changes from correct to wrong would miss the four errors introduced on abstentions.

**Questions versus repeated decisions.** With fallback allowed, Codex improved at least one configuration for 98 different questions, including 53 with at least one newly answered configuration. Across all configurations, the number of distinct questions ever answered correctly rose from 595 to 635. Those 40 additions comprised 37 Plancraft and three ScienceWorld questions. Qwen raised the count to 605. Without fallback the count rose from 163 to 277 for Codex and 184 for Qwen. The union across configurations measures the reach of the system. A deployed agent chooses one configuration and cannot select the best one after seeing the answer.

**Comparison between reconstruction models.** Codex gained 288 correct outcomes over Qwen and lost six with fallback allowed, for +0.339 pp [0.263, 0.421]. With fallback suppressed it gained 388 and lost 14, for +0.450 pp [0.360, 0.545]. The models have complementary successes. Choosing between them using the true answer would invalidate the comparison.

## 2. From a rejected proposal to an answer

Every count in this table refers to a proposal occurrence except the final two columns, which count changes in correct QA decisions. A decision can have more than one proposal. Valid means a non-null answer that meets the domain output contract when we run a program in isolation. Used means the executor selects that response after applying its priority rules.

| Dataset | Rejected | Qwen accepted | Codex accepted | Codex valid | Codex used | Codex correct when used | Net correct with fallback, Qwen | Net correct with fallback, Codex |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Plancraft | 1,356 | 62 | 1,150 | 576 | 372 | 372 | 32 | 290 |
| ScienceWorld | 972 | 20 | 130 | 50 | 34 | 30 | 2 | 16 |
| CLEVRER | 492 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| SimPhysQA | 308 | 24 | 132 | 56 | 26 | 26 | 2 | 12 |
| Total | 3,128 | 106 | 1,412 | 682 | 432 | 428 | 36 | 318 |

Of 1,412 accepted Codex reconstructions, 728 abstained on their actual question and two produced execution errors. Of the 682 valid responses, existing operations already resolved 232, and earlier generated tools took priority over another 18. Qwen supplied 62 valid responses from 106 accepted reconstructions. Existing operations resolved eight, leaving 54 uses. Applicability in isolation and added predictive capability therefore differ even with accurate programs.

Plancraft accounts for 290 of 318 Codex gains (91.2%). The domain-specific accuracy changes were +0.696 pp [0.540, 0.863] for Plancraft, +0.098 [0.036, 0.179] for ScienceWorld, +0.143 [0.000, 0.333] for SimPhysQA and zero for CLEVRER. SimPhysQA gains affected three distinct questions and did not extend the set ever answered correctly. Evidence for cross-domain transfer is limited.

## 3. What explains recovery?

**Paired recovery.** Qwen and Codex both recovered 88 occurrences. Codex alone recovered 1,324 and Qwen alone recovered 18. Neither recovered 1,698. The difference in acceptance was 41.75 pp [39.47, 44.04]. Giving each distinct reconstruction prompt one vote, Codex recovered 667 of 1,356 and Qwen recovered 47, a gap of 45.72 pp [43.45, 48.01]. Repeated use of the same request cannot explain the ordering.

**Original proposer.** Codex recovered 1,184 of 2,156 Llama-3.3-70B-Instruct proposals and 228 of 972 GPT-4.1 proposals. Qwen recovered 76 and 30 respectively. Plancraft constituted 1,136 of the Llama proposals versus 220 of the GPT-4.1 proposals. Within Plancraft, Codex recovered 994/1,136 and 156/220 respectively. These are selected sets of failures with different domain and specification mixes. GPT-4.1-mini made no proposals in the logs, so its QA rows remain unchanged and its recovery rate is undefined.

| Last failure in the original run | Rejected | Qwen recovered | Codex recovered | Codex used | Correct when used |
|---|---:|---:|---:|---:|---:|
| Zero answers on the development check | 1,730 | 63 | 732 | 226 | 223 |
| Wrong answer on the probe | 903 | 30 | 523 | 160 | 160 |
| Probe execution or output error | 399 | 5 | 124 | 31 | 30 |
| Program failed to load | 52 | 7 | 22 | 6 | 6 |
| Wrong answer on the check | 17 | 1 | 3 | 3 | 3 |
| One or two clean answers on the check | 15 | 0 | 4 | 4 | 4 |
| Check execution or output error | 12 | 0 | 4 | 4 | 4 |

The 1,730 originally silent programs are especially informative. The same specifications yielded 732 validated Codex implementations, of which 226 supplied final answers. A silent implementation alone cannot establish that the imagined requirement lacks value. A generator may also implement a broader rule than the specification requested. This design establishes performance under a fixed prompt and validation contract, without proving semantic equivalence to the intended operation.

**Revisions.** Codex first passed on attempts one, two and three for 560, 544 and 308 occurrences. Qwen passed for 32, 40 and 34. Later attempts supplied 192 of 432 Codex uses and 40 of 54 Qwen uses. The 1,166 original first attempts with clean but insufficient check coverage yielded 506 Codex and 42 Qwen recoveries. Every retry received feedback, and only failures retried. A randomized retry-without-feedback condition would be necessary to isolate feedback from another generation opportunity.

**Positive controls.** We separately reconstructed the 30 originally accepted proposals. Codex passed 28/30 (11/12 distinct prompts) and Qwen passed 8/30 (3/12). The sample is small and selected for success in the original system. Both replay arms keep the original 30 programs unchanged. Their reimplementations contribute no downstream gains.

## 4. Why CLEVRER differs

We ran the final program for each of 123 distinct prompts per model on all 217 development-check questions (154 descriptive, 27 counterfactual, 23 explanatory and 13 predictive). This diagnostic also includes programs screened out earlier. It changes no acceptance decision.

| Model | Final programs passing probe | Silent on all 217 among probe passers | Correct responses on check among passers | Wrong responses among passers | Accepted |
|---|---:|---:|---:|---:|---:|
| Qwen | 77 | 77 | 0 | 0 | 0 |
| Codex | 100 | 98 | 2 | 2 | 0 |

The two Codex programs that responded after passing the probe each made an error. Even lowering the minimum to one correct response while retaining zero errors would admit none of these final probe passers. Across all final programs, 42 Qwen and 22 Codex programs produced at least one valid response. All 42 Qwen and 21 of 22 Codex responders produced a wrong response. The evidence distinguishes programs that avoid error by remaining silent from programs that respond unreliably. It cannot identify whether the root cause is the observation window, the specification or the implementation.

## 5. Controls and interpretation

**Intervention.** The paired reconstruction comparison keeps the original proposing model, observed scenario, imagined questions, tool specifications, acquisition budget, ranked requests, installed catalog operations and real question fixed. We restore the original accepted programs and fill only rejected slots whose reconstruction passed the original development rule. A program must clear the probe without loading, runtime, output or correctness failures and then answer at least three development-check questions without error. The check can influence later retries through aggregate feedback. We reserve the actual QA questions for evaluation.

We tested 769 distinct program–case pairs under the original sandbox and domain answer contracts. We passed only the public inputs to each program. The evaluator checked returned answers against the recorded gold answers, including numerical tolerances in SimPhysQA. We first measured each program independently. In system replay, earlier catalog resolutions take precedence, followed by valid generated responses in rank order. Unresolved cases retain the original downstream outcome. The strict rule suppresses hosted inference, direct physical fallback and nearest-development transitions. The two policies share decisions. Stacking them would double count observations.

**Hosted answers.** The controlled comparison measures the direct contribution of generated answers. Additional evidence from silent tools could also change a fresh hosted answer. We reused those outcomes to avoid new inference. Even allowing arbitrary correctness changes on all 434 such Codex rows produces a range of +189 to +623 correct decisions under fallback, compared with +318 under frozen answers. Qwen spans +29 to +47 over 18 potentially affected rows. These are deterministic sensitivity bounds, separate from bootstrap uncertainty. They presume the rest of the executor remains fixed.

**Historical comparison.** The question-only arm uses archived AnticipateQA labels and the original executor. The original tool-imagination arm comes from a separate run. In the 71,280 positive-budget rows with fallback allowed, the latter led by 1,014 correct (+1.423 pp). On the 48,163 rows where neither run reported a format error, the difference was −166 (−0.345 pp). The remaining rows contributed +1,180 net correct, from 2,466 format-error-to-correct and 1,286 correct-to-format-error transitions. The shared subset conditions on a post-acquisition outcome, so it is a sensitivity analysis. Even at zero budget the historical arms differed by 18 correct. These contrasts cannot isolate the effect of executable tools. The controlled comparison with the original tool-imagination arm avoids changing acquisition and leaves every zero-budget decision and every decision without a rejected proposal unchanged.

**Uncertainty.** We used 10,000 paired bootstrap replicates (seed 20261226), resampling source groups within each dataset and keeping the observed domain weights fixed. Each draw keeps together all questions, prompts, budgets, proposers and paired model outcomes attached to the same source. The full QA cohort has 574 groups. The reported intervals are percentile intervals conditional on the observed generators, settings, prompts and collected completions. They do not estimate run-to-run model randomness. Per-domain comparisons are exploratory. A zero interval on CLEVRER follows from zero accepted interventions.

**Integrity.** We matched the 990 case and group identifiers to each original tool-imagination database. We checked source and reference hashes for all 790 cases in datasets with eligible interventions. CLEVRER required no test inputs because neither model passed validation there. We recomputed 166,320 original gated labels from recorded traces and matched them to the outcomes. The historical question-only arm uses frozen scores. We checked both reconstruction reports for all 3,158 proposal identities against the original specification and prompt digest and verified every acquisition budget. A second pass using reverse priority traversal matched all 665,280 labels across four arms and two gates. These are paired repeated measurements on 990 questions.

## 6. Historical inference costs

| Phase | Model | Confirmed responses | Input tokens | Output tokens | Length stops | Confirmed USD | Unconfirmed requests | Reserved USD |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Pilot | Qwen | 297 | 2,188,054 | 564,845 | 107 | 2.51 | 0 | 0 |
| Pilot | Codex | 274 | 1,570,427 | 502,776 | 89 | 8.45 | 0 | 0 |
| 8,192 | Qwen | 4,055 | 35,852,089 | 11,028,332 | 173 | 45.91 | 5 | 0.52 |
| 8,192 | Codex | 3,305 | 19,872,571 | 6,681,828 | 0 | 112.76 | 3 | 1.52 |

Historical confirmed charges total \$169.63. The eight uncertain requests carry \$2.04 in reservations, for \$171.68 including reservations before rounding. The offline replay and diagnostics added \$0 in model API charges. Dividing confirmed 8,192-token run costs, including controls, by distinct recovered prompts yields \$0.977 for Qwen and \$0.169 for Codex. These are descriptive averages. The run contains cache reuse and early stopping. The 173 length stops for Qwen constrain interpretation of the model contrast.

## Public evidence

[Reproduction instructions](README.md#reproduce-the-results) · [Protocol and table conventions](PROTOCOL.md#reading-the-public-replay-tables)

- [Scores, coverage and precision](docs/replay_results/qa.csv)
- [Paired outcome changes](docs/replay_results/transitions.csv)
- [Paired accuracy intervals](docs/replay_results/qa_intervals.csv)
- [Distinct questions and first successes](docs/replay_results/unique_questions.csv)
- [Which answers were replaced](docs/replay_results/replacement.csv)
- [Applicability and priority](docs/replay_results/applicability.csv)
- [Reconstruction counts and controls](docs/replay_results/recovery.csv)
- [Paired recovery intervals](docs/replay_results/recovery_intervals.csv)
- [Failure transitions](docs/replay_results/failure_transitions.csv)
- [Attempts and revisions](docs/replay_results/attempt_outcomes.csv)
- [CLEVRER applicability diagnostics](docs/replay_results/clevrer.csv)
- [Hosted-answer sensitivity bounds](docs/replay_results/sensitivity.csv)
- [Integrity checks](docs/replay_results/verification.csv)
- [Historical token and cost accounting](docs/replay_results/historical_costs.csv)
