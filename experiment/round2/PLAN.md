# Round two: test plan
Dated 25 December 2026. We have no dated record that it was written before the round-two code was run: both were saved together.

**Data.** Same split as round one. All choices are made on the 37 `tune` questions. The 61 held-out questions are then scored once.
Those 61 were already scored in round one, so this is a second look at them, not a fresh sample.
Same trials as round one: 200 per question, 4 of up to 40 marks switched, 8 answers read.

**A. Meaning.** Replace or extend the word counts with sentence embeddings (Universal Sentence Encoder Lite, 512 numbers per answer), using the same leave-one-out logistic regression.
Ship only if the best tuned version finds at least 10% more switched marks (relative) than the current model on held-out questions, and the 95% interval of the gain is above zero. The encoder is a 28 MB download, so a small gain isn't enough.

**B. Standard label-error method.** Score the same trials with cleanlab: 5-fold TF-IDF logistic regression from scikit-learn, then cleanlab's label quality scores. Choose cleanlab's scoring option on `tune`. Report the held-out result whatever it is.

**C. Lean.** Current flags favour answers marked right and longer answers. Try subtracting part of the average surprise for each mark, and the trend with length.
On `tune`, consider versions that lose at most 1 point of switched marks found, and take the one with the smallest total gap (right against wrong, plus longest against shortest third).
Ship it if, on held-out questions, it also loses at most 1 point and at least halves the total gap.

**D. Pair model alone.** Round one reported a 50/50 blend of the pair model and the shipped model. Score the pair model without the blend. Nothing is chosen from this.
