# Mark Twice

**You marked 40 answers. Which ones should you read again?** Mark Twice learns how you mark from your own marks, then points to the answers that don't fit. You decide what to do.

In simulated marking, rereading the 8 answers it suggests found **about 70% of switched marks**, against about 50% when reading the rarer mark first and 20% at random.

Track: **AI + Education** · [Demo video](media/demo.mp4) · Code: [[REPO]] · By [[NAME]] (solo entry, team Mark Twice)

![Forty marked answers placed by what the marker's other marks predict. Eight are ringed to read again.](docs/top.jpg)

## The problem

Marking a pile of short answers is tiring, and marks can slip. Two students can write nearly the same thing and get different marks. Rereading everything takes too long. Mark Twice is for teachers and teaching assistants who have marked a question and want to check it before handing it back.

In a public set of real science answers with research marks, 251 groups of answers were word-for-word identical. In 10 of those groups, the same answer was marked both right and wrong (`node bench/identical.mjs`).

![Student 30 and Student 7 gave nearly the same answer and got different marks](docs/pair.jpg)

## Run it

```sh
./run.sh     # needs Python 3; open http://localhost:8000 (PORT=9000 ./run.sh for another port)
./test.sh    # needs Node.js 22 or later; tested on version 26
```

1. Open a sample. Numbered rings are the answers to read again.
2. Read the first one, with the closest answer that got a different mark. Keep or change the mark.
3. Press **Hide 4 slips** to test it: marks are switched in a practice copy, and you see how many it catches.
4. Press **Add meaning** to compare what answers mean as well as their words. This loads 28 MB from the same site, once per visit.
5. Press **Use my own marks**, paste rows from a spreadsheet (12 to 300 answers), then download the result.

Answers stay in the browser. Nothing is uploaded or saved.

## How it works

```
answers + marks ─ word weights (TF-IDF) ─ hide one mark, train on the rest, predict it ─ repeat for all ─ adjust for mark and length ─ rank by surprise
                                                                                                          └ show words + closest opposite answer
```

- For each answer, a regularised logistic regression trains on all the *other* marks and predicts the hidden one. The gap between prediction and mark is the surprise.
- The rarer mark and long answers get more surprise than they should. We take off 75% of the average surprise for each mark and 50% of its trend with length, then sort.
- It trains from scratch on each set, in a web worker, with no outside AI service. The default uses no pre-trained model.
- **Add meaning** loads Universal Sentence Encoder Lite, a pre-trained model that turns each answer into 512 numbers. The same regression then trains on words and meaning together. It runs in the browser on TensorFlow.js, from files in [meaning/](meaning/README.md). If it can't load, the page goes back to words.
- Each suggestion is labelled weak, medium or strong, by how far the prediction was from the mark.
- The underlined words are the strongest of the model's own word weights.
- It never says a mark is wrong and never changes one.

## Measured results

All detection results are from simulated slips on 61 questions kept out of training and tuning: marks are switched at random, and we count how many are among the answers read. The questions had been scored before, so later results are not a fresh sample.

**Reading 8 of 40, with 4 marks switched** (`node bench/extra.mjs`, about a minute; [results/extra.json](results/extra.json)):

| Answers read, of 40 | 4 | 8 | 12 | 20 |
|---|---:|---:|---:|---:|
| Mark Twice | 50.9% | 70.8% | 80.4% | 90.4% |
| Rarer mark first | 27.7% | 49.6% | 63.4% | 77.1% |
| Random | 10.2% | 20.4% | 30.5% | 50.1% |

The same command shows that smaller classes are harder: reading 20%, it finds 56.1% with 15 answers and 77.6% with 100.

**Real disagreements** (`node bench/conflicts.mjs`; [results/conflicts.json](results/conflicts.json)). With nothing switched, we took the 10 groups of identical answers marked both ways. Reading a fifth of each question, Mark Twice suggested at least one copy in all 10, against 5.2 expected at random. This is an easy test: an exact text match would find them all too, and only 1 of the 10 came from the held-out questions.

**Against other methods, sentence meaning and hint strength:** see the [appendix](#appendix).

## Limits

- **Random slips are easier to find than real borderline calls.** We haven't measured real marking mistakes.
- **No teacher or student has tested it.** [docs/teacher-trial.md](docs/teacher-trial.md) is a plan for a first trial.
- **Suggestions can lean one way.** On the first sample, 7 of the 8 are answers marked right, although 14 of 40 are marked right.
- It learns your habits. If you make the same mistake every time, it will agree with you.
- Unusual good answers can be flagged.
- By default it counts words. It doesn't understand meaning or word order.
- Only right/wrong marks were tested. Partial credit and point scales are untested and get no adjustment for mark or length.
- Only English was tested. Text without spaces, such as Chinese, is counted by single character.
- The marks in the data are research marks, converted from detailed annotations by rules and revised by hand. They aren't classroom marks.

## What was reused

- **Earlier code:** none. Everything was written for this event, starting on 24 December 2026.
- **Data:** SciEntsBank, part of the Student Response Analysis corpus: Dzikovska et al. (2013), [SemEval-2013 Task 7](https://aclanthology.org/S13-2045/). The [original release](https://github.com/myrosia/semeval-2013-task7) is [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). We downloaded [a copy listed as CC BY 4.0](https://huggingface.co/datasets/nkazi/SciEntsBank) and follow the stricter licence. The Beetle set was used in the experiment.
- **Changes to the data:** grouped by question, whitespace trimmed, five labels converted to right or wrong, and four questions shortened to 40 answers for the samples. "Student 1" and so on are our labels.
- **In the page:** the default loads no third-party packages. **Add meaning** loads TensorFlow.js 4.22.0 and Universal Sentence Encoder Lite (both Apache-2.0, Google), copied unmodified into `meaning/`. `src/pieces.js` is our own version of that model's published tokenizer.
- **In the experiments:** NumPy, SciPy, scikit-learn and pandas; in round two also cleanlab and the EnergeticAI packages (Apache-2.0).
- **In the screenshot tool:** Qt for Python (LGPL), not included.
- **Licences:** code is MIT ([LICENSE](LICENSE)). Student answers and anything trained on them (`data/`, `results/`, `experiment/model/`, `experiment/results/`, `experiment/train/models.json`) are CC BY-SA 3.0.

## AI use

Mark Twice was built with Claude (Anthropic) agents and OpenAI Codex, directed by the entrant. They wrote most of the code, tests and text. Claude chose the idea, wrote the plan and test rules, and reviewed the code. The AI inside the product is described under [How it works](#how-it-works). The demo video's narration is a synthetic voice. Full disclosures: [DISCLOSURES.md](DISCLOSURES.md).

## Related work

Finding inconsistent labels is an established field: see [Klie et al. (2023)](https://aclanthology.org/2023.cl-1.4/) on annotation error detection, and [cleanlab](https://github.com/cleanlab/cleanlab). Tools such as Powergrading and Gradescope group similar answers *before* marking. Mark Twice checks marks already given, and learns only from that set.

## Appendix

### Comparison with other methods

4 of 40 marks switched, 8 answers read ([results/round2.json](results/round2.json)). This test used word weights from all answers to each question, so its Mark Twice figure (70.5%) differs slightly from the page's (70.8%).

| Method | Found | 95% interval |
|---|---:|---:|
| Random rereading | 20.0% | 19.7% to 20.4% |
| Exact text match | 23.5% | 22.2% to 25.0% |
| Word overlap | 46.8% | 43.2% to 50.5% |
| Always reread the rarer mark | 49.5% | 43.5% to 55.7% |
| Our first idea, a trained pair model, alone | 51.6% | 47.9% to 55.3% |
| The pair model blended 50/50 with our first version | 54.8% | 51.0% to 58.6% |
| cleanlab with a standard scikit-learn recipe | 66.0% | 61.6% to 70.6% |
| Mark Twice, first version | 68.1% | 63.9% to 72.4% |
| **Mark Twice** | **70.5%** | 66.4% to 74.6% |
| With sentence meaning, as tested in round two | 73.5% | 69.7% to 77.2% |

The held-out set is 61 questions, 46 of them in new subjects. They were scored in two rounds, so the current Mark Twice, cleanlab, sentence-meaning and pair-model-alone rows are a second look. cleanlab was run at scikit-learn defaults; a tuned classifier could do better.

Reproduce (about five minutes, needs the internet for the packages):

```sh
(cd experiment/round2 && npm install)
python3 -m venv .venv && .venv/bin/pip install cleanlab==2.9.0 scikit-learn==1.10.0
node experiment/round2/embed.mjs
node experiment/round2/audit.mjs
.venv/bin/python experiment/round2/cleanlab_audit.py
node bench/round2.mjs
```

### Sentence meaning and hint strength

After the commands above, `node experiment/round3/audit.mjs held-out` writes [results/round3.json](results/round3.json). This was a third look at the same questions ([round three](experiment/round3/README.md)).

- Scored as the page works, words alone found 70.8% and words with meaning 72.8% (69.0% to 76.5%), a gain of 2.0 points (0.4 to 3.7).
- With words, 52% of strong hints were switched marks, 29% of medium ones and 13% of weak ones. These depend on 4 of 40 marks being switched.

### Lean

Which unaltered answers it suggests, when it picks a fifth of each question:

| | Marked right | Marked wrong | Shortest third | Longest third |
|---|---:|---:|---:|---:|
| First version | 25.6% | 16.0% | 15.4% | 24.4% |
| Now | 24.2% | 17.0% | 20.9% | 19.9% |

### What we tried and dropped

- **A trained pair model** to spot answers that mean the same thing. It failed its preset test (a 10% gain over every simpler method), though we have no dated record that the bar was set before the result. The simpler model replaced it. See [experiment/](experiment/README.md).
- **Sentence meaning for everyone.** It gained 7.8% over our first version (interval 5.0% to 10.9%). The [round-two plan](experiment/round2/PLAN.md) asked for 10% before giving everyone a 28 MB download, so it is an option.
- **A warning for hard sets.** Our signal didn't tell easy held-out sets from hard ones, so the page shows the strength of each hint instead.

[docs/tools/browser.py](docs/tools/browser.py) clicks through the page in a real browser engine and retakes the screenshots. It isn't part of `./test.sh`, because it needs a large extra package.
