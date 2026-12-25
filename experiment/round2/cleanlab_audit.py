"""Score the round-two trials with cleanlab. Run audit.mjs first; it writes trials.json."""
import json, os
from pathlib import Path
for k in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS"):
    os.environ[k] = "1"
from multiprocessing import Pool
import warnings
import numpy as np
from cleanlab.rank import get_label_quality_scores
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold

here = Path(__file__).parent
# With two classes, normalized_margin ranks exactly like self_confidence.
# cleanlab doesn't allow the adjusted form of confidence_weighted_entropy.
OPTIONS = {"self_confidence": ("self_confidence", False), "self_confidence, adjusted": ("self_confidence", True),
           "confidence_weighted_entropy": ("confidence_weighted_entropy", False)}

def score(q):
    hits, skipped = {n: 0 for n in OPTIONS}, 0
    for t in q["trials"]:
        y = np.array(t["marks"])
        folds = min(5, np.bincount(y, minlength=2).min())
        if folds < 2:  # one lone mark can't be cross-validated: read the first 8 of a shuffled set
            skipped += 1
            for n in hits:
                hits[n] += sum(i < 8 for i in t["changed"])
            continue
        X = TfidfVectorizer(token_pattern=r"(?u)\b\w+\b").fit_transform([q["texts"][i] for i in t["ids"]])
        p = np.zeros((len(y), 2))
        for a, b in StratifiedKFold(folds, shuffle=True, random_state=0).split(X, y):
            p[b] = LogisticRegression().fit(X[a], y[a]).predict_proba(X[b])
        for n, (method, adjust) in OPTIONS.items():
            quality = get_label_quality_scores(y, p, method=method, adjust_pred_probs=adjust)
            top = set(np.argsort(quality, kind="stable")[:8].tolist())
            hits[n] += sum(i in top for i in t["changed"])
    return dict(id=q["id"], split=q["split"], changes=800, hits=hits, skipped=skipped)

if __name__ == "__main__":
    warnings.filterwarnings("ignore")
    qs = json.loads((here / "trials.json").read_text())
    with Pool(6) as pool:
        rows = pool.map(score, qs, chunksize=1)
    share = lambda rs, n: sum(r["hits"][n] for r in rs) / (800 * len(rs))
    tune = [r for r in rows if r["split"] == "tune"]
    held = [r for r in rows if r["split"] != "tune"]
    tuned = {n: share(tune, n) for n in OPTIONS}
    chosen = max(tuned, key=tuned.get)
    out = dict(tune=tuned, chosen=chosen, heldOut=share(held, chosen), skippedTrials=sum(r["skipped"] for r in held),
               rows=[dict(id=r["id"], hits=r["hits"][chosen]) for r in held])
    (here / "../../results/round2-cleanlab.json").write_text(json.dumps(out))
    print({k: v for k, v in out.items() if k != "rows"})
