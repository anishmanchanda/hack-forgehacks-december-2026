# Round three: sentence meaning as an option, and how strong a flag is
Written 25 December 2026. The rules and settings below were fixed on the 35 tuning questions with 30 or more answers before the held-out questions were scored, but there is no dated record that proves the order. The 61 held-out questions had been scored in rounds one and two, so this is a third look at them, not a fresh sample.

Unlike rounds one and two, everything here uses only the loaded rows, exactly as the page does. The trials are the same: 200 per question, 4 of up to 40 marks switched, 8 answers read.

**A. Sentence meaning as an optional download.** Round two didn't ship it, because its gain missed the 10% bar for a 28 MB download that everyone would pay for. As an opt-in, each teacher decides whether it is worth it, so there is no bar here: the result is reported whatever it is. Settings are the ones chosen in round two (words + 10 × meaning).

**B. Lean.** The correction in the word model was tuned for that model. For meaning, choose it again on tuning questions with the round-two rule: lose at most 1 point against no correction, then take the smallest total gap. Chosen: nothing off for the mark, all of the length trend.

**C. Strength.** Each suggestion is labelled by its raw surprise, the gap between the prediction and the mark. Cut-offs: 0.5 and 0.7 for words, 0.6 and 0.8 for meaning, chosen by looking at how often each level was a switched mark on tuning questions.

**D. Signal.** For each set: how often does a random answer marked right get a higher prediction than a random answer marked wrong? A low score might mean the set gives the model little to go on. Cut-off: 0.75.

## Results on 61 held-out questions

| Question | Result | Decision |
|---|---|---|
| A. Meaning as an option | 72.8% (69.0% to 76.5%) against 70.8% for words, 2.0 points more (0.4 to 3.7) | Offered as an optional download |
| B. Lean with meaning | Total gap 4.2 points, against 8.1 for words | In use with the option |
| C. Strength, words | Weak 13.3%, medium 29.1%, strong 51.7% were switched marks | Shown on every suggestion |
| C. Strength, meaning | Weak 11.7%, medium 26.9%, strong 60.4% | Shown on every suggestion |
| D. Signal | Words: 72.9% found above the cut-off, 70.3% below. Meaning: 70.6% above, 73.8% below | Dropped: it doesn't tell easy sets from hard ones |

The rates in C depend on 4 of 40 marks being switched. With fewer slips in a set, fewer strong hints will be slips.

```sh
node experiment/round2/embed.mjs               # once, about 15 seconds; see round2/README.md for the packages
node experiment/round3/audit.mjs tune          # about 45 seconds, prints the choices
node experiment/round3/audit.mjs held-out      # about 80 seconds, writes ../../results/round3.json
```
