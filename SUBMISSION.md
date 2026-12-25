# Submission text

## Project title
Mark Twice

## Team
Mark Twice (solo): Anish Manchanda

## Short description
Marks can slip when a teacher works through a pile of short answers. Mark Twice learns how the teacher marks from their own marks, then points to the few answers worth reading again. The teacher decides.

## Track
AI + Education

## Public demo video
https://www.youtube.com/watch?v=-wKR-MBl7Ok

## GitHub repository
https://github.com/anishmanchanda/hack-forgehacks-december-2026

## Written project description

### Problem statement and target users
Marking a pile of short answers is tiring, and two students can write nearly the same thing and get different marks. In a public set of real science answers with research marks, 10 groups of word-for-word identical answers were marked both right and wrong.

Mark Twice is for teachers and teaching assistants who have finished marking a question and are about to hand the work back. Rereading everything takes too long, so it shows which few answers to read again.

### Technical approach and how we used AI
A small model trains in the browser on the teacher's own marks. For each answer it hides that mark, learns from all the others which words go with right and wrong, and predicts the hidden one. The biggest surprises go to the top of the reading list, after an adjustment for answer length and the rarer mark. Each suggestion shows the words behind the prediction, the closest answer with a different mark, and whether the hint is weak, medium or strong.

The default is a logistic regression with no pre-trained model. An optional button adds Universal Sentence Encoder Lite, a pre-trained model of sentence meaning that also runs in the browser. There is no outside AI service.

In simulated marking, we switched 4 of 40 marks at random. Reading the 8 suggested answers found about 70% of them, against about 50% when reading the rarer mark first and 20% at random. These results come from 61 questions kept out of training and tuning. The README gives the commands, the comparison with cleanlab, and the experiments we dropped.

AI also built the project: Claude (Anthropic) and OpenAI Codex, directed by me, wrote most of the code, tests and text.

### Real-world impact
The aim is fairer marks for students from a check short enough to finish. It runs in a web browser, needs no account, and student work stays on the computer. It never calls a mark wrong and never changes one.

The limits matter here. The results come from simulated slips, which are easier to find than real borderline calls. Only right/wrong marks and English were tested. No teacher or student has tried it, so the benefit in a classroom is not yet shown. A trial with teachers is the next step.

### Existing project
None. Everything was written for this event, starting on 24 December 2026.

## Screenshots and architecture diagram
- docs/top.jpg: every mark at a glance
- docs/pair.jpg: two near-identical answers with different marks
- docs/meaning.jpg: the list with sentence meaning added
- docs/slips.jpg: catching hidden slips
- docs/tested.jpg: results against the other methods
- docs/mobile.jpg: on a phone
- Architecture diagram: README.md, "How it works"

## Disclosures
- **AI assistance:** Claude (Anthropic) and OpenAI Codex wrote most of the code, tests and text. Claude chose the idea, wrote the plan and test rules, and reviewed the code.
- **AI in the product:** a logistic regression trained in the browser on the loaded marks. By default there is no pre-trained model. The optional **Add meaning** button loads the pre-trained Universal Sentence Encoder Lite, which runs in the browser. No outside AI service.
- **Earlier code:** none; everything was written for this event, starting on 24 December 2026.
- **Data:** SciEntsBank (Dzikovska et al. 2013), original release CC BY-SA 3.0, downloaded from a copy listed as CC BY 4.0; the stricter licence is followed. Beetle was used in the experiment.
- **Changes to the data:** grouped by question, whitespace trimmed, five labels converted to right or wrong, and four questions shortened to 40 answers for the samples.
- **Marks:** research marks converted from detailed annotations by rules and revised by hand, not classroom marks.
- **Testing:** all detection results come from simulated slips, which are easier to find than real borderline calls. No teacher or student took part.
- **First idea:** a trained pair model failed its preset test and was replaced by the simpler model. There is no dated record that the test was set before the result.
- **Libraries:** NumPy, SciPy, scikit-learn and pandas in the experiment, with cleanlab and EnergeticAI packages in a later comparison. The page loads no third-party packages by default; **Add meaning** loads TensorFlow.js and Universal Sentence Encoder Lite (Apache-2.0).
- **Licences:** MIT for code; CC BY-SA 3.0 for student answers and anything trained on them.
- **Related work:** annotation error detection (Klie et al. 2023), cleanlab, Powergrading and Gradescope.
- **Video:** the narration is a synthetic voice.
