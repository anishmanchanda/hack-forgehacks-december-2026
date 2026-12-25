# Mark Twice

**You marked 40 answers. Which ones should you read again?** Mark Twice learns how you mark from your own marks, then points to the answers that don't fit. You decide what to do.

Track: **AI + Education**. Demo: [[DEMO]] · Video: [[VIDEO]] · Code: [[REPO]]

![Forty marked answers placed by what the marker's other marks predict. Eight are ringed to read again.](docs/top.jpg)

## The problem

Marking a pile of short answers is tiring, and marks can slip. Two students can write the same thing and get different marks. In a public set of real science answers with research marks, we found 251 groups of word-for-word identical answers. **In 10 of them, the same answer was marked both right and wrong** ([results/identical.json](results/identical.json)).

Rereading everything takes too long. Mark Twice picks where to look.

![Student 30 and Student 7 gave nearly the same answer and got different marks](docs/pair.jpg)

Each suggestion says how strong it is. In simulated tests, 52% of strong hints were switched marks, 29% of medium ones and 13% of weak ones ([results/round3.json](results/round3.json)).

## What it does

In simulated marking, we switched 4 of 40 marks at random. Rereading the 8 answers each method suggested found this share of the switched marks:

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
| With a pre-trained sentence-meaning model, as tested in round two | 73.5% | 69.7% to 77.2% |

The test used 61 questions kept out of training and tuning, 46 of them in new subjects. They were scored in two rounds, so the current Mark Twice, cleanlab, sentence-meaning and pair-model-alone rows are a second look at the same questions, not a fresh sample. Source: [results/round2.json](results/round2.json).

**Sentence meaning is an option on the page.** Scored exactly as the page works, words alone found 70.8% and words with meaning 72.8% (69.0% to 76.5%), a gain of 2.0 points (0.4 to 3.7). This was a third look at the same questions ([round three](experiment/round3/README.md)).

**Real disagreements.** With nothing switched, we took the 10 groups of identical answers that had been marked both ways. Reading a fifth of each question, Mark Twice suggested at least one copy in all 10, against about 5.2 expected at random ([results/conflicts.json](results/conflicts.json)). This is an easy test: an exact text match would find them all too, and only 1 of the 10 came from the questions kept out of tuning.

## Try it

```sh
./run.sh     # needs Python 3; open http://localhost:8000 (PORT=9000 ./run.sh for another port)
./test.sh    # needs Node.js 22 or later; tested on version 26
```

1. Open a sample. Numbered rings are the answers to read again.
2. Read the first one, with the closest answer that got a different mark. Keep or change the mark.
3. Press **Add meaning** to compare what answers mean as well as their words. This loads 28 MB from the same site, once per visit.
4. Press **Hide 4 slips** to test it: marks are switched in a practice copy, and you see how many it catches.
5. Press **Use my own marks** and paste rows from a spreadsheet, then download the result.

Answers stay in the browser. Nothing is uploaded or saved.

## How the AI works

```
your answers + marks ─ word weights (TF-IDF) ─ hide one mark, train on the rest, predict it ─ repeat for all ─ level for mark and length ─ rank by surprise
                                                                                                      └ show words + closest opposite answer
```

- For each answer, a regularised logistic regression trains on all the *other* marks and predicts the hidden one. The gap between prediction and mark is the surprise.
- The rarer mark and long answers get more surprise than they should. We take off 75% of the average surprise for each mark and 50% of its trend with length, then sort. This cut the lean and also found more slips.
- It trains from scratch on each set, in a web worker, with no outside service. The default needs no pre-trained model. The largest set allowed is 300 answers.
- **Add meaning** loads Universal Sentence Encoder Lite, which turns each answer into 512 numbers. The same regression then trains on words and meaning together. It runs in the browser on TensorFlow.js, from files in [meaning/](meaning/README.md). If it can't load, the page goes back to words.
- Each hint is weak, medium or strong, depending on how far the prediction was from the mark.
- The underlined words are the strongest few of the model's own word weights, not a separate explanation.
- It never says a mark is wrong and never changes one.

## More results

Measured exactly as the page works, using only the loaded rows ([results/extra.json](results/extra.json)):

| Answers read, of 40 | 4 | 8 | 12 | 20 |
|---|---:|---:|---:|---:|
| Mark Twice | 50.9% | 70.8% | 80.4% | 90.4% |
| Rarer mark first | 27.7% | 49.6% | 63.4% | 77.1% |
| Random | 10.2% | 20.4% | 30.5% | 50.1% |

Smaller classes are harder: with 15 answers it finds 56.1%, and with 100 it finds 77.6% (reading 20% each time; 43 of the 61 questions had 100 answers).

Which unaltered answers it suggests, when it picks a fifth of each question:

| | Marked right | Marked wrong | Shortest third | Longest third |
|---|---:|---:|---:|---:|
| First version | 25.6% | 16.0% | 15.4% | 24.4% |
| Now | 24.2% | 17.0% | 20.9% | 19.9% |

The length lean is almost gone. Some lean towards answers marked right remains.

## What we tried and dropped

**A trained pair model.** We first trained a model to spot pairs of answers that mean the same thing. Alone it found 51.6%, and blended with learning from the other marks 54.8%. The simple model found 68.1%, so the simple model ships. The audit script asks for a 10% gain over every simpler method, but we have no dated record that this bar was set before the result. The work is in [experiment/](experiment/README.md).

**Sentence meaning for everyone.** Adding Universal Sentence Encoder Lite found 73.5%, which is 7.8% more than our first version (interval 5.0% to 10.9%). The [round-two plan](experiment/round2/PLAN.md) asked for 10% before giving everyone a 28 MB download, so it isn't the default. It is now an option.

**A warning for hard sets.** We tried to spot sets where the model has too little to go on, by how well it separates right from wrong. On held-out questions this didn't tell easy sets from hard ones, so the page shows the strength of each hint instead.

## What it can't do

- Strength labels were measured with 4 of 40 marks switched. With fewer slips in a set, fewer strong hints will be slips.
- **Random slips are easier to find than real borderline calls.** We haven't measured real marking mistakes.
- It learns your habits. If you make the same mistake every time, it will agree with you.
- Unusual good answers can be flagged, and answers marked right are still suggested a little more often than wrong ones.
- By default it counts words. It doesn't understand meaning or word order. The optional meaning model helps a little, and was made for English.
- Only right/wrong marks were tested. Other scales work but are untested, and get no adjustment for mark or length.
- Only English was tested. Chinese, Japanese, Thai and other text without spaces is counted by single character, not by word.
- The marks are research marks, converted from detailed annotations by rules and then revised by hand. They aren't classroom marks.
- No teacher has tested it. [docs/teacher-trial.md](docs/teacher-trial.md) is a plan for a small first trial, and `bench/trial.mjs` prepares its blind sheet and counts the result.

## Reproduce

`node bench/identical.mjs`, `node bench/conflicts.mjs`, `node bench/samples.mjs` and `node bench/extra.mjs` (about a minute) rebuild the results. See [experiment/](experiment/README.md) for the main comparison and [round two](experiment/round2/README.md) for cleanlab, sentence meaning and the lean correction, and [round three](experiment/round3/README.md) for the meaning option and hint strength.

[docs/tools/browser.py](docs/tools/browser.py) clicks through the page in a real browser engine and retakes the screenshots. It isn't part of `./test.sh`, because it needs a large extra package.

## Related work

Finding inconsistent labels is an established field: see [Klie et al. (2023)](https://aclanthology.org/2023.cl-1.4/) on annotation error detection, and [cleanlab](https://github.com/cleanlab/cleanlab), which we compare with above. Tools such as Powergrading and Gradescope group similar answers *before* marking. Mark Twice checks marks a teacher has already given, and learns only from that teacher's own set.

See [DISCLOSURES.md](DISCLOSURES.md) for AI use, data and licences.
