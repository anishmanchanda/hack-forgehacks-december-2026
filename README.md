# Mark Twice

**You marked 40 answers. Which ones should you read again?** Mark Twice learns how you mark from your own marks, then points to the answers that don't fit. You decide what to do.

Track: **AI + Education**. Demo: [[DEMO]] · Video: [[VIDEO]] · Code: [[REPO]]

![Forty marked answers placed by what the marker's other marks predict. Eight are ringed to read again.](docs/top.jpg)

## The problem

Marking a pile of short answers is tiring, and marks can slip. Two students can write the same thing and get different marks. In a public set of real science answers with research marks, we found 251 groups of word-for-word identical answers. **In 10 of them, the same answer was marked both right and wrong** ([results/identical.json](results/identical.json)).

Rereading everything takes too long. Mark Twice picks where to look.

![Student 30 and Student 7 gave nearly the same answer and got different marks](docs/pair.jpg)

## What it does

In simulated marking, we switched 4 of 40 marks at random. Rereading the 8 answers each method suggested found this share of the switched marks:

| Method | Found |
|---|---:|
| Random rereading | 20.0% |
| Exact text match | 23.5% |
| Word overlap | 46.8% |
| Always reread the rarer mark | 49.5% |
| Our first idea, a trained pair model | 54.8% |
| **Mark Twice** | **68.1%** (95% interval 63.9% to 72.4%) |

The test used 61 questions kept out of training and tuning, 46 of them in new subjects. Source: [results/audit.json](results/audit.json).

## Try it

```sh
./run.sh     # needs Python 3; open http://127.0.0.1:8000
./test.sh    # needs Node.js; tested on version 26
```

1. Open a sample. Numbered rings are the answers to read again.
2. Read the first one, with the closest answer that got a different mark. Keep or change the mark.
3. Press **Hide 4 slips** to test it: marks are switched in a practice copy, and you see how many it catches.
4. Press **Use my own marks** and paste rows from a spreadsheet, then download the result.

Answers stay in the browser. Nothing is uploaded or saved.

## How the AI works

```
your answers + marks ─ word weights (TF-IDF) ─ hide one mark, train on the rest, predict it ─ repeat for all ─ rank by surprise
                                                                                                      └ show words + closest opposite answer
```

- For each answer, a regularised logistic regression trains on all the *other* marks and predicts the hidden one. The gap between prediction and mark sets the reading order.
- It trains from scratch on each set, in a web worker, with no pre-trained model and no outside service. The largest set allowed is 300 answers.
- The underlined words are the strongest few of the model's own word weights, not a separate explanation.
- It never says a mark is wrong and never changes one.

## More results

Measured exactly as the page works, using only the loaded rows ([results/extra.json](results/extra.json)):

| Answers read, of 40 | 4 | 8 | 12 | 20 |
|---|---:|---:|---:|---:|
| Mark Twice | 50.7% | 68.3% | 77.1% | 91.4% |
| Rarer mark first | 27.7% | 49.6% | 63.4% | 77.1% |
| Random | 10.2% | 20.4% | 30.5% | 50.1% |

Smaller classes are harder: with 15 answers it finds 57.1%, and with 100 it finds 75.2% (reading 20% each time; 43 of the 61 questions had 100 answers).

## Our first idea lost

We first trained a model to spot pairs of answers that mean the same thing. It had to beat every simpler method by 10%. It lost to the simple model above, 54.8% to 68.1%, so the simple model ships. The failed work is in [experiment/](experiment/README.md).

## What it can't do

- **Random slips are easier to find than real borderline calls.** We haven't measured real marking mistakes.
- It learns your habits. If you make the same mistake every time, it will agree with you.
- Unusual good answers can be flagged. Longer answers are flagged more often: 24% of the longest third against 15% of the shortest.
- It counts words. It doesn't understand meaning or word order.
- Only right/wrong marks were tested. Other scales work but are untested.
- The marks are research marks, converted from detailed annotations by rules and then revised by hand. They aren't classroom marks.
- No teacher has tested it.

## Reproduce

`node bench/identical.mjs`, `node bench/samples.mjs` and `node bench/extra.mjs` (about a minute) rebuild the results. See [experiment/](experiment/README.md) for the main comparison.

## Related work

Finding inconsistent labels is an established field: see [Klie et al. (2023)](https://aclanthology.org/2023.cl-1.4/) on annotation error detection, and cleanlab. Tools such as Powergrading and Gradescope group similar answers *before* marking. Mark Twice checks marks a teacher has already given, and learns only from that teacher's own set.

See [DISCLOSURES.md](DISCLOSURES.md) for AI use, data and licences.
