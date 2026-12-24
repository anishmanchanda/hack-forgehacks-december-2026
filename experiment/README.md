# The trained pair experiment
The hybrid found 54.8% of changed marks against 68.1% for leave-one-out and failed its preset gate.
From this directory use Node 26 and Python with NumPy, SciPy and scikit-learn 1.8.
Run `node train/dump.mjs && python3 train/fit.py` using the included answers.
Run `node bench/audit.mjs` to reproduce the same `../results/audit.json`.
Run `node bench/finds.mjs && node bench/traps.mjs && node --test test/core.test.js` for the remaining checks.
