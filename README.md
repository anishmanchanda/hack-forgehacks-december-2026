# Twin Marks

Run `./test.sh` for the saved model and results. Reproduction from the repo root uses Python 3 with pandas, parquet support, NumPy and sklearn 1.8, then Node 26. The runtime files under src are standalone browser ES modules.

```
python3 train/prepare.py
node train/dump.mjs
python3 train/fit.py
node bench/audit.mjs
node bench/finds.mjs
node bench/traps.mjs
./test.sh
```

The audit command includes the held-out evaluation. Use `--tune-only` to stop before that step. Results here use one held-out run. The raw files give 196 SciEntsBank question IDs. SHA-256 first byte below 64 assigns tune. Up to 600 correct-involving pairs per question receive equal total question weight. Tune fits sigmoid calibration and chooses by changed marks recovered. No word vectors. Text statistics use all unmarked texts within each question, including those outside a trial. Training and held-out questions never share these statistics.

Trials shuffle before sampling and tie-breaking. Random, rarer mark and leave-one-out rank individual answers. Pair methods count unique endpoints, skip pairs that exceed the budget and fill spare slots in shuffled order. The vote uses fourth powers of similarity and adds 0.25 to total weight. Hybrid averages suspicion with leave-one-out. Logistic leave-one-out uses a fixed 25 iterations per omitted answer and a shared TF-IDF kernel. Relative gains use paired resampling of whole eligible questions. The cutoff is the lowest observed similarity with at least 90% cumulative tune precision among pairs involving a correct answer. It filters finds only. Exact matching ignores case and whitespace differences. Sorted matching uses stemmed content tokens including duplicates.

Data and trained weights are shared under CC BY-SA following the [original SemEval 2013 Task 7 release](https://github.com/myrosia/semeval-2013-task7), despite CC BY 4.0 on the re-upload. Adaptations include trimming, grouping, binary conversion and fitting. SciEntsBank marks derive from detailed human annotations converted by rules and manually revised, with test data rechecked by hand (Dzikovska et al., 2013). These are research labels, not classroom marks.

Related work includes Klie et al. (2023) on annotation error detection, confident learning and cleanlab, and grouping answers before marking in Powergrading and Gradescope.

## Held-out decision

Leave-one-out won with 68.14% versus 54.82% for the hybrid. Random changes are easier to find than real borderline inconsistency. The hybrid failed the prespecified comparison. Use `rank(answers, question, model)` from src/rank.js with parsed model/pair.json. Its ranked entries use zero-based answer indices. Opening an optional twin outside the ranked eight costs an extra read and was not part of the classifier measurement.

Of 52 unaltered disagreements above cutoff, sorted content caught 50. The remaining two were read by an AI assistant, not a teacher. EM.13 reverses the mineral comparison. HB.59a omits what Max saw. Neither establishes inconsistent marking. The template unit check also showed the pair model missed all 50 role swaps at its best accuracy threshold.
