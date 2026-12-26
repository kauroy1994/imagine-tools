# Evaluation protocol and release schema

## Simulation question answering

An agent observes a simulated scenario and prepares tools before the evaluation question arrives. The question specifies which property of the outcome the agent must predict. We score the answer against the simulation reference.

For a fixed feasible toolset $T$, information $I$ available at acquisition, and fallback condition $b$, expected QA accuracy is

```math
V_b(T \mid I) = \sum_q \Pr(q \mid I)\,a_b(T,q,I).
```

Here $a_b$ is the probability of a correct answer to question $q$ given $I$ and the fixed toolset. Question imagination expresses possible demand through examples of questions. The agent does not estimate the probabilities in this equation. Tool imagination lets it propose a missing operation for a particular imagined question. Each validated addition uses the same budget as a catalog tool.

**Selection comparison.** ImagineQ minus Direct measures the change in accuracy with explicit question imagination. Frequency ranks tools using development demand. It does not condition its ranking on the scenario.

**Construction comparison.** ImagineTool minus ImagineQ measures the effect of allowing new proposals on the full policy, including changes to the selection of existing tools. The planner can produce a question and a specification together. The constructor receives the linked question verbatim in a separate call. We checked this link for all 3,158 proposals. Direct-use flags identify which answers actually came from generated tools.

## Evaluation scenarios

A source group is a crafting trajectory, science task variation, scene or physical trajectory. A fixed starting set contains half the catalog (round ties to even), selected by sorting SHA-256 digests of compact, sorted-key JSON with keys dataset, group, op, seed (41). We match starting sets within groups. The agent can add K operations before receiving the question or choices. The catalog may include an answering operation.

| Environment | Questions / groups | Starting / total | Public observation and answer |
| --- | ---: | ---: | --- |
| Plancraft | 496 / 324 | 6 / 12 | Inventory and action. Predict a candidate inventory index. |
| ScienceWorld | 194 / 100 | 6 / 13 | Context, current action and last 3,500 history characters. Predict an outcome index. |
| CLEVRER | 200 / 100 | 6 / 12 | Object properties and first and last two frames of the observed first quarter. Predict a choice set or normalized text. |
| SimPhysQA | 100 / 50 | 3 / 6 arm, 4 / 7 load | First 0.2 s endpoint measurements, controller and scheduled events. Predict a Boolean or numerical target using the question's tolerances. |

The discrete tasks use [NeSyS transitions](https://huggingface.co/datasets/cindermond/nesys-world-model-benchmark). CLEVRER uses [structured scene data](https://clevrer.csail.mit.edu/). SimPhysQA (Yuxin Zi, *SimPhysQA: Evidence-Bound Language Annotation of Physical Simulations for Grounded Scientific Question Answering*, 2026, manuscript under review) uses project trajectories with 75 fit, 25 development and 25 evaluation groups per physical system.

## Four policies

1. Frequency ranks eligible identifiers by development requirement counts, then identifier.
2. Direct selects existing operations using the observation, starting set, catalog and budget.
3. ImagineQ additionally anticipates one to three questions and links each operation to an imagined question.
4. ImagineTool jointly proposes those questions and up to one missing operation per question. It supplies the name, computation and rationale. A separate call to the same model receives the linked question, specification, public observation, domain contract and up to six labeled development examples. The shortlist is truncated at K. Rejection leaves an empty slot. Generated programs do not accumulate across cases.

Planning uses temperature zero, at most 900 output tokens and one format correction. Guidance on acquisition emphasizes relevant dynamics. Guidance on hosted answering emphasizes evidence and abstention. Code generation uses temperature zero and at most 2,400 output tokens. There are at most three attempts. The probe uses up to 300 examples and supplies diagnostics and up to three failing examples. The validation split uses 30% of development groups by digest with keys rule_holdout and seed (41). The program must load and run without error or wrong predictions on both partitions, answering at least three validation examples. Only aggregate validation feedback is returned. This is adaptive development validation.

The withheld condition replaces a response with abstention when the last operation was hosted inference, nearest development-transition retrieval or direct physical prediction. Plans are unchanged. Correctness uses all outcomes in the denominator. The budget limits operations, not tokens.

## Data dictionary

Read the single gzip file with Python:

```python
import gzip, json
with gzip.open('docs/study.json.gz', 'rt') as f:
    study = json.load(f)
```

SHA-256 of the published gzip file: `250fa8037889ca684a5ae98b23a58aca2f689c73f8f56551aea7bd5cd8cd0d3b`.

* domains, models, prompts, budgets and gates define zero-based indexes d, m, p, b and g. The gate selects how to score a fallback.
* groups[d][i] is the anonymous source group of case i in environment d. Case indexes are local to the environment.
* grid rows are [d,m,p,b,g,F,D,Q,T]. The last four fields are outcome strings indexed by case, ordered Frequency, Direct, ImagineQ, ImagineTool. C = correct, W = wrong, A = abstained, F = format failure.
* proposals rows are [d,m,p,b,i,program,added,eligible,executed,used,admitted,attempts]. Program IDs indicate exact equality of final source text within a model and domain. Counts added and eligible refer to the acquisition plan. Flags distinguish execution from a tool supplying the answer. A proposal has one row across both scoring conditions.
* Each attempt contains [probe,validation]. A missing validation means the probe failed. Each non-null assessment is [load_failure,errors,wrong,answered,examples]. Wrong is a subset of answered. A load failure is a binary indicator.
* order preserves the order of anonymous group IDs for seeded bootstrap replay. The resampler uses a 32-bit linear congruential generator with seed 29 and retains all evaluations from each sampled group. Within a model the primary contrasts share draws across policies. Rejection comparisons use separate draws stratified by environment. The script saves pointwise percentile intervals. Last-decimal rounding can depend on software.

## Interpretation

The full scope averages all seven budgets. The positive scope excludes zero. The all_valid scope also excludes cases with any format failure among the four policies. Rejection contrasts are different: they condition on a rejected proposal and valid formatting in the two imagination policies only. They describe a selected population. Comparing two different plans cannot determine what the original plan would have achieved had a rejected slot been filled.

To regenerate the export with the original nonpublic study directory, run `python export.py PATH_TO_STUDY`. The directory must contain results/case_outcomes.zip with cases.csv and scores.csv and data/runs/imaginetool-matrix-001/MODEL/imaginetool.sqlite for each of the three models. The exporter opens databases read-only. It overwrites the local public data bundle. No raw inputs are needed for reproduce.py.

## Controlled reconstruction

Each rejected proposal occupies one position in the original plan. A single decision may contain several such positions. We preserve their order, their linked imagined questions and the original specifications. Among 3,128 rejected occurrences, repeated initial requests reduce to 1,356 distinct requests. The occurrence analysis weights requests by their frequency in the study. The distinct-request analysis gives each request one vote.

GPT-5.3-Codex and Qwen3.6-27B each receive the same initial request, including the same development examples. Each constructor has up to three attempts with a maximum of 8,192 output tokens per attempt. After failure, each receives feedback from its own implementation. Generation stops at the first pass. The original 2,400-token construction setting differs from this comparison. Comparisons between the two reconstruction models share a token ceiling, although the models reach that ceiling at different rates. We separately reconstruct the 30 original admissions as positive controls and retain their original implementations during replay.

## Paired replay

For each decision, restore the original catalog choices and admitted tools. Fill a rejected position only if the new program passes. Evaluate whether each recovered program can provide a valid answer in isolation. Then apply the original priority order. Existing operations take precedence and the first eligible generated answer wins. Preserve the recorded outcome if no recovered program supplies the final answer. Score both fallback rules separately. Under the strict rule the system abstains when it would require a fallback.

A decision combines one question, one of three proposing models, one of four guidance settings and one of seven budgets. Each arm therefore has 990 × 3 × 4 × 7 = 83,160 decisions per fallback rule. The 2,926 decisions with a rejected proposal form the exposed subset. The remaining 80,234 provide a check that replay leaves unaffected decisions unchanged. The historical question-only arm, original tool-imagination arm and two reconstruction arms across both rules yield 665,280 replay labels. This total happens to equal the size of the original four-policy experiment. The two analyses share observations and use different arms.

For an original decision scored either zero or one, subtract that score from the replay score. Sum the differences and divide by the number of decisions in the chosen population. Multiplying by 100 gives the percentage-point change. A decision that stays correct contributes zero even when its answer source changes. The distinct-question analysis separately counts questions that improve under at least one setting and those answered correctly for the first time across all settings.

The replay intervals use 10,000 paired draws with seed 20261226, resampling source groups within each environment while preserving environment weights. Keep all repeated evaluations of a sampled source together. These intervals reflect source variation conditional on recorded completions. Sensitivity bounds instead allow hosted answers to change on decisions where a silent recovered tool could alter the evidence supplied to the fallback.

## Reading the public replay tables

Use one aggregation level at a time. An `all` field pools that dimension. Exposure 1 means that the original decision contained a rejection. The codes C, W, A and F denote correct, wrong, abstained and format error. Recovery attempt columns count first passes. Failure classification prioritizes loading errors, execution or output errors, wrong answers, then insufficient coverage. See [the analysis and table index](REPLAY.md) for domain breakdowns and checks.
