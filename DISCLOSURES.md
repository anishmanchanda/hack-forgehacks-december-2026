# Disclosures

**AI assistance.** Claude (Anthropic) and OpenAI Codex wrote most of the code, tests and text in this repository. Claude chose the idea, wrote the plan and test rules, reviewed the code and tested the page. Codex wrote most of the code from that plan.

**AI in the product.** A logistic regression that trains in the browser on the marks you load. No pre-trained model and no outside AI service.

**Earlier work.** None. Everything was written for this event, starting on 24 December 2026.

**Libraries.** The page has no third-party packages. The failed experiment in `experiment/` was trained with NumPy, SciPy and scikit-learn (BSD licences), and its data were prepared with pandas (BSD). Round two compares with cleanlab (Apache-2.0) and Universal Sentence Encoder Lite through the EnergeticAI packages (Apache-2.0). Neither is included here or used by the page.

**Data.** Student answers come from SciEntsBank, part of the Student Response Analysis corpus: Dzikovska et al. (2013), [SemEval-2013 Task 7](https://aclanthology.org/S13-2045/). The [original release](https://github.com/myrosia/semeval-2013-task7) is licensed [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). We downloaded the copy at [nkazi/SciEntsBank](https://huggingface.co/datasets/nkazi/SciEntsBank), whose page says CC BY 4.0, and follow the stricter original. The Beetle set from the same corpus was used in the experiment.

Changes: grouped by question, whitespace trimmed, five labels converted to right ("correct") or wrong (all others), and four questions shortened to 40 answers for the samples. The answers carry no student names. "Student 1" and so on are our labels.

**Marks.** The research marks were converted from detailed human annotations by rules and then revised by hand. They are not classroom marks.

**Testing.** All detection results come from simulated slips. No teacher or student took part.

**Licence.** Code: MIT, see `LICENSE`. Student answers and anything trained on them (`data/`, `results/`, `experiment/model/`, `experiment/results/`, `experiment/train/models.json`): [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
