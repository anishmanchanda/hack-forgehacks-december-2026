# Round two
The rules are in [PLAN.md](PLAN.md). From the repository root, with Node.js and Python 3 (about five minutes, needs the internet for the packages):

```sh
(cd experiment/round2 && npm install)
python3 -m venv .venv && .venv/bin/pip install cleanlab==2.9.0 scikit-learn==1.10.0
node experiment/round2/embed.mjs                       # sentence embeddings
node experiment/round2/audit.mjs                       # meaning, lean and the pair model alone
.venv/bin/python experiment/round2/cleanlab_audit.py   # cleanlab on the same trials
node bench/round2.mjs                                  # joins everything into results/round2.json
```

| Question | Result on 61 held-out questions | Decision |
|---|---|---|
| A. Does sentence meaning help? | 73.5% against 68.1%, a gain of 7.8% (5.0% to 10.9%) | Not the default: the rule asked for 10%. Offered as an option after [round three](../round3/README.md) |
| B. How does cleanlab do? | 66.0% | Reported |
| C. Can the lean be cut? | Total gap 18.6 to 8.1 points, and 70.5% found | Shipped in `src/level.js` |
| D. The pair model alone | 51.6% (54.8% blended) | Reported |

cleanlab was run with 5-fold TF-IDF logistic regression at scikit-learn defaults and its self-confidence score. A more carefully tuned classifier could do better.
With two marks, that score ranks answers the same way as our raw surprise, so the difference comes from the classifier, training on all but one answer, and the lean correction.
