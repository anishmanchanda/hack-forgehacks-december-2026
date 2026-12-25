# The trained pair experiment
The hybrid (the pair model blended 50/50 with leave-one-out) found 54.8% of changed marks against 68.1% for leave-one-out, and failed the 10% gate in `bench/audit.mjs`. The pair model alone found 51.6%. There is no dated record that the gate was set before the result.
The later comparison with cleanlab and sentence embeddings is in [round2](round2/README.md).
From this directory use Node 26 and Python with NumPy, SciPy and scikit-learn 1.8.
Run `node train/dump.mjs && python3 train/fit.py` using the included answers.
Run `node bench/audit.mjs` to reproduce the same `../results/audit.json`.
Run `node bench/finds.mjs && node bench/traps.mjs && node --test test/core.test.js` for the remaining checks.
