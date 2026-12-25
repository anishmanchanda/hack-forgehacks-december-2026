# Submission text

## Project title
Mark Twice

## Short description
You marked 40 answers. Which ones should you read again? Mark Twice learns how a teacher marks from their own marks, then points to the answers that don't fit. The teacher decides.

## Track
AI + Education

## Links
- Video (3 minutes or less, required): [[VIDEO]]
- Code: [[REPO]]
- Demo: [[DEMO]]

## Problem statement and target users

Marking a pile of short answers is tiring, and marks can slip. Two students can write the same thing and get different marks. In a public set of real science answers with research marks, we found 251 groups of word-for-word identical answers, and in 10 of them the same answer was marked both right and wrong.

Mark Twice is for teachers and teaching assistants who have finished marking a question and are about to hand the work back. Rereading everything takes too long, so it shows which few answers to read again.

## Technical approach and how we used AI

A small AI model trains in the browser on the teacher's own marks. For each answer, it hides that mark, learns from all the others which words go with right and wrong, and predicts the hidden one. The biggest surprises go to the top of the reading list. Each one shows the words that drove the prediction and the closest answer that got a different mark.

It needs no account or outside AI service, and the page never uploads student answers.

Each suggestion is labelled weak, medium or strong. In our simulated tests, 13%, 29% and 52% of them were switched marks.

We tested it on 61 questions kept out of training and tuning, by switching 4 of 40 marks at random, 200 times per question. Reading the 8 suggested answers found 70.5% of the switched marks (95% interval 66.4% to 74.6%). Random rereading found 20.0%, always rereading the rarer mark found 49.5%, and cleanlab, a standard tool for finding label errors, found 66.0% with a basic recipe. We scored these questions twice, so our final version is a second look at them.

Our first version leaned towards long answers and answers marked right. A correction for this, tuned on other questions, raised the result from 68.1% to 70.5%. The gap between the longest and shortest answers almost closed, from 9.0 points to 0.9. The gap between answers marked right and wrong only fell from 9.7 to 7.2, so some of that lean remains.

Our first idea lost this test. We trained a model to spot pairs of answers that mean the same thing. Alone it found 51.6%, and blended with the simpler model 54.8%, so we shipped the simpler model. We also tried a pre-trained model of sentence meaning. It found 73.5%, which missed our bar for giving everyone a 28 MB download, so it is an option on the page. Scored exactly as the page works, words alone found 70.8% and words with meaning 72.8%.

Built with plain JavaScript, web workers and SVG, with no third-party packages by default. The optional meaning model is Universal Sentence Encoder Lite, running in the browser on TensorFlow.js.

## Real-world impact

Fairer marks for students, with a reading list short enough to finish. The teacher stays in charge: Mark Twice never calls a mark wrong and never changes one. It runs in a web browser at no cost, and student work stays on the computer.

The main results come from simulated slips, which are easier to find than real borderline calls. No teacher has tested it yet. A trial with teachers is the next step.

## What we added during the hackathon
Everything. This isn't based on an existing project. Claude and OpenAI Codex wrote most of the code; see DISCLOSURES.md.

## Screenshots and diagram
- docs/top.jpg: every mark at a glance
- docs/pair.jpg: two near-identical answers with different marks, and how strong each hint is
- docs/meaning.jpg: the same list with sentence meaning added
- docs/slips.jpg: catching hidden slips
- docs/tested.jpg: results against the other methods we tried
- docs/mobile.jpg: on a phone
- The diagram is in README.md under "How the AI works"

## Video script (about 2 minutes)
1. **0:00** Open the page on "Max and the cat". Say: "You've marked 40 answers. Which ones should you read again?"
2. **0:10** Point at ring 1, far to the left. Say: "Each dot is an answer. This one was marked right, but the other marks say wrong. These are real student answers, with marks made for research."
3. **0:25** Scroll to the first answer. Read both aloud: "The stimulus was when the cat ran by" was marked right. "The stimulus was when the cat came by" was marked wrong. Point at "Strong hint" and say: "It also says how strong each hint is."
4. **0:45** Press **Change my mark** or **Keep my mark**. Say: "The teacher decides. The AI never changes a mark."
5. **0:55** Show "How it learns". Say: "It hides one mark, learns from the rest, and predicts the hidden one. It all happens in the browser." Point at **Add meaning**: "You can also add a model of sentence meaning, which runs here too."
6. **1:10** Press **Hide 4 slips**, then **Reveal**. Read out the number caught, whatever it is.
7. **1:25** Press **Try 100 times** and read out the average against random.
8. **1:40** Scroll to "What we tested". Say: "On 61 separate questions it found about 70% of slips by rereading 8 of 40. Random rereading found 20%, and a standard label-checking tool found 66%. Our first, more complicated idea lost, so we dropped it."
9. **1:55** Scroll to "What it can't do". Say: "These were simulated slips. Next we want teachers to try it."
