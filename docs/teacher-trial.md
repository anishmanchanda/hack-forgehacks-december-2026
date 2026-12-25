# A small first trial with teachers
Not run yet. It asks one question: do teachers change more marks among the suggested answers than among random ones?

1. Ask two or three teachers for one short-answer question each, already marked right or wrong, with 30 to 100 answers. Remove student names first, and follow the school's rules on student work.
2. A helper, not the teacher, saves the rows as a CSV file (student, answer, mark) and runs `node bench/trial.mjs make marks.csv`. It picks a fifth of the set as suggested, the same number of others at random, and shuffles them.
3. The teacher gets only `trial-sheet.csv`, which has no first marks or labels, and marks every answer again.
4. The helper puts the filled-in sheet back and runs `node bench/trial.mjs score`. It counts the answers in each group whose mark changed and prints a row for the table.
5. Delete `trial-sheet.csv` and `trial-key.json` afterwards. They hold student answers.

| Teacher | Answers | Suggested: changed / read | Random: changed / read |
|---|---:|---:|---:|
| 1 | | | |
| 2 | | | |
| 3 | | | |

Report the counts whatever they are. With so few teachers, this can show whether the idea is worth a larger trial, not prove that it works. Ask each teacher whether they agree to the counts being published.
