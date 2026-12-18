# From Imagining Questions to Imagining Tools

**Constructing Executable World Models Before the Question Is Known**

Ashraf Abdul-Muumin · Yuxin Zi · Kaushik Roy  
University of Alabama and HPE Labs

[Interactive project website](https://kauroy1994.github.io/imagine-tools/) · [Evaluation protocol](PROTOCOL.md) · [Paired estimates](results/paired.csv) · [Study data](docs/study.json.gz)

An agent observes a scenario and has a limited budget for acquiring operations. What should it prepare to predict before it knows the question? We compare ranking tools by development frequency, selecting them directly, imagining questions, and proposing new tools guided by imagined questions.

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

## What the records establish

* 990 questions from 574 groups yield 665,280 recorded scores across policies and conditions. Repeated scores share questions.
* Of 3,158 proposals, 30 pass, 22 run on their evaluation case, and four directly answer. These four instances cover two questions.
* Of 3,128 rejections, 1,730 final programs return no validation answers without a reported error. A silent program and a validation set lacking relevant examples can produce the same counts.

## Release scope

This is a **reproduction of the analysis from recorded outcomes**. It includes anonymized scores, per-attempt counts and tool-use indicators. It does not redistribute raw simulation trajectories, private prompts, provider responses, generated source programs or credentials. Fresh model inference, independent inspection of program semantics and comparisons requiring unrecorded counterfactuals are outside this release. The optional [exporter](export.py) documents how the study files were derived from the authors' original records. It is unnecessary for reproducing the public analysis.

See [PROTOCOL.md](PROTOCOL.md) for the data dictionary, pairing rules, model settings and scope. The repository does not contain the separate fallback-predictor study.
