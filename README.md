# From Imagining Questions to Imagining Tools
**Building Executable World Models for Simulation Question Answering**

Ashraf Abdul-Muumin · Yuxin Zi · Kaushik Roy  
The University of Alabama · HPE Labs

[Interactive study](https://kauroy1994.github.io/imagine-tools/) · [Protocol and data dictionary](PROTOCOL.md) · [Controlled reconstruction and replay](REPLAY.md) · [Downloadable tables](docs/replay_results)

## What can an agent prepare before it knows the question?

Simulation questions can ask about different properties of the same trajectory. A model that computes the final state may also need a record of interactions to answer questions about earlier events. We give an agent a scenario and a budget of **K additional tools**. It commits to the tools before seeing the evaluation question or its answer choices.

**Imagining questions** makes possible computational requirements explicit. **Imagining tools** lets the agent specify a missing operation for one of those questions and ask a constructor to implement it. The central comparison asks whether a proposed computation can improve an answer when a different constructor implements the same specification.

## Four research questions

| Experiment | Main result | Inspect the evidence |
|---|---|---|
| **1. Selection.** Does imagining questions improve the choice of existing tools? | With fallback allowed across positive budgets, Frequency led all 12 model–environment comparisons. ImagineQ exceeded Direct in two, with both 95% intervals spanning zero. | [Policy explorer](https://kauroy1994.github.io/imagine-tools/#explore) · [Paired contrasts](results/paired.csv) |
| **2. Validation.** Which imagined tools qualify for use? | Of 3,158 proposals, 30 passed, 22 ran and four supplied final answers on two distinct questions. Among 3,128 rejected proposals, 1,730 final programs ran without reported errors yet answered no validation questions. | [Rejection explorer](https://kauroy1994.github.io/imagine-tools/#validation) · [Revisions](results/revisions.csv) |
| **3. Reconstruction.** Can another constructor implement the same request? | GPT-5.3-Codex recovered 1,412 of 3,128 occurrences. Qwen3.6-27B recovered 106. Counting each distinct initial request once gives 667 and 47 recoveries out of 1,356. | [Paired comparison](https://kauroy1994.github.io/imagine-tools/#reconstruction) · [Recovery tables](docs/replay_results/recovery.csv) |
| **4. Replay.** Which recovered tools change the answer? | With fallback allowed, Codex added 318 correct decisions across 98 questions. Qwen added 36 correct decisions. Both comparisons preserve the original plan and fallback answers. | [Replay explorer](https://kauroy1994.github.io/imagine-tools/#replay) · [Outcome transitions](docs/replay_results/transitions.csv) |

### From admission to a correct answer

| Unit | GPT-5.3-Codex | Qwen3.6-27B |
|---|---:|---:|
| Rejected proposal occurrences submitted to each constructor | 3,128 | 3,128 |
| Passed the original admission rule | 1,412 | 106 |
| Returned a valid answer on the evaluation question in isolation | 682 | 62 |
| Supplied the final answer under the original execution priority | 432 | 54 |
| Supplied a correct final answer | 428 | 54 |
| Net additional correct decisions with fallback allowed | **318** | **36** |

A valid answer may duplicate an existing tool. A correct answer may replace a correct fallback. The 318 additional correct decisions correspond to **+10.87 percentage points** among the 2,926 decisions with a rejection and **+0.382 points** among all 83,160 decisions. Plancraft accounts for 290 of the 318 gains. [The detailed analysis](REPLAY.md) gives the paired intervals, both fallback conditions, domain effects, controls, retry histories, CLEVRER diagnostics, sensitivity bounds and historical inference costs.

## Reproduce the results

Use Python 3.10 or later with the standard library. After downloading the repository, both analyses run offline without model calls or credentials.

```bash
git clone https://github.com/kauroy1994/imagine-tools.git
cd imagine-tools
python reproduce.py
python audit.py
```

1. [reproduce.py](reproduce.py) reads [anonymized original outcomes](docs/study.json.gz) and writes the policy, proposal and revision analyses to `out/`. The default uses 10,000 source-group bootstrap draws. Use `python reproduce.py --draws 0` for counts only. Keep Python assertions enabled.
2. [audit.py](audit.py) verifies [input checksums](checksums.json), checks the 665,280 original policy scores and reconciles counts across [14 reconstruction and replay tables](docs/replay_results). It verifies the website data and writes `budgets.csv`, `format.csv`, `failures.csv` and `downstream.csv` to `out/`. Compare these with [the published summaries](results).
3. Open [docs/index.html](docs/index.html) locally or run `python -m http.server 8000 --directory docs` and visit http://localhost:8000/. The site uses the checked data bundled with the repository. Maintainers can regenerate the browser data and checksums with `python audit.py --build` after independently reviewing changed inputs.

### Release scope

The original study covers **990 questions from 574 source groups** across Plancraft, ScienceWorld, CLEVRER and SimPhysQA. Repeated decisions share questions. The public record supports resampling the original policy comparisons. For reconstruction and replay, we release aggregate counts, paired estimates and verification summaries. These permit arithmetic checks and analysis of the reported effects. Independent execution of generated programs and resampling of the replay intervals require the underlying private records. The [original exporter](export.py) documents the first study's data transformation.

### Browser checks

Install Node.js 22 and run these optional tests from the repository root.

```bash
npm install --no-save --no-package-lock playwright@1.56.1
npx playwright install chromium firefox webkit
node tests/smoke.cjs chromium
node tests/smoke.cjs firefox
node tests/smoke.cjs webkit
```

The [suite](tests/smoke.cjs) checks responsive layout, navigation, the animation controls, data filters and CSV export. Set `SITE_URL` to test a deployed site. Use `chrome` or `msedge` to run against a locally installed browser.
