# From Imagining Questions to Imagining Tools

**Building Executable World Models for Simulation Question Answering**

Ashraf Abdul-Muumin · Yuxin Zi · Kaushik Roy  
University of Alabama and HPE Labs

[Interactive project website](https://kauroy1994.github.io/imagine-tools/) · [Evaluation protocol](PROTOCOL.md) · [Paired estimates](results/paired.csv) · [Study data](docs/study.json.gz)

## Why use imagination in simulation QA?

A simulator can verify both where two objects end up and whether they collided along the way. A world model that predicts their final positions may leave the collision question unanswered. Which computations should an agent prepare when it has seen the scenario but does not yet know what someone will ask?

The agent can add at most **K tools** to its initial set before seeing the question or answer choices. Preparing a specialized tool can displace a frequently needed one. We test two ways to make this decision.

1. **Question imagination.** Generate plausible questions, identify the operations they require, and rank existing tools. Compare ImagineQ with Direct to test whether explicitly imagining questions improves QA accuracy. Frequency provides a benchmark based on past demand.
2. **Question-guided tool imagination.** When a computation appears missing, specify it for an imagined question. A separate call receives that question and implements the proposed rule. Compare ImagineTool with ImagineQ to test whether permitting construction helps. Since the ranking can also change, trace direct tool use separately.

[Try the two-question illustration](https://kauroy1994.github.io/imagine-tools/) · [Compare policies](https://kauroy1994.github.io/imagine-tools/#explore) · [Inspect proposal revisions](results/revisions.csv)

## Findings

| Question | Evidence |
| --- | --- |
| Does imagining questions improve selection? | With fallback allowed across positive budgets, Frequency led in all 12 model–environment comparisons. ImagineQ exceeded Direct in two. Both 95% intervals included zero. |
| Can agents construct tools that pass validation? | Of 3,158 proposals, 30 passed and 22 ran on the evaluation case. Of 3,128 rejections, 1,730 final programs ran without reported errors but answered no validation questions. |
| Does revision overcome insufficient coverage? | None of the 1,166 proposals initially rejected for insufficient coverage passed after revision. These records cannot distinguish an overly restrictive rule from a lack of applicable examples. |
| When does a new tool supply the answer? | Generated tools supplied four correct answers across two distinct questions. ImagineQ answered all four correctly with fallback allowed and abstained on all four when fallback was withheld. |

The 665,280 recorded scores cover 990 questions from 574 source groups. Repeated evaluations share questions. The analysis resamples source groups to preserve that dependence.

## Reproduce the results

Use Python 3.10 or later. No pip install, API keys, GPU or network access is needed after download.

```bash
git clone https://github.com/kauroy1994/imagine-tools.git
cd imagine-tools
python reproduce.py
```

For the fast integrity check and all counts without bootstrap intervals, use `python reproduce.py --draws 0`. The default runs 10,000 source-group resamples per contrast. Run without Python's -O flag so that the integrity assertions execute. Output is written to `out/`.

| Research question | Output | Interpretation |
| --- | --- | --- |
| Does imagining questions improve selection? | [accuracy.csv](results/accuracy.csv), [paired.csv](results/paired.csv) | Four policies on matched questions. Use positive budgets with fallback allowed for the primary table. |
| Which tools pass validation? | proposals.csv | One row per proposal, with program identifier, outcome and execution flags. |
| What changes after feedback? | [revisions.csv](results/revisions.csv) | First-to-final outcomes. Exclude first-attempt passes when calculating recovery. |
| When does a generated tool supply an answer? | proposals.csv, paired.csv | Direct-use flag and paired differences after rejection. |
| What happens under a particular budget or prompt? | settings.csv | Correct, wrong, abstained and format counts by configuration. |

The [project site](https://kauroy1994.github.io/imagine-tools/#explore) lets you inspect these conditions without installing Python. To preview locally run `python -m http.server 8000 --directory docs` and open http://localhost:8000/.

## Release scope

This is a **reproduction of the analysis from recorded outcomes**. It includes anonymized scores, per-attempt counts and tool-use indicators. It does not redistribute raw simulation trajectories, private prompts, provider responses, generated source programs or credentials. Fresh model inference, independent inspection of program semantics and comparisons requiring unrecorded counterfactuals are outside this release. The optional [exporter](export.py) documents how the study files were derived from the authors' original records. It is unnecessary for reproducing the public analysis.

See [PROTOCOL.md](PROTOCOL.md) for the data dictionary, pairing rules, model settings and scope. The repository does not contain the separate fallback-predictor study.
