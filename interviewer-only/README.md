# INTERVIEWER ONLY

**Candidates: stop here.** This folder contains the interview scripts, rubrics and reference solutions. Opening it before a practice session defeats the purpose of the exercise.

| Folder | Contents |
|---|---|
| `01-guided-interview/INTERVIEWER-GUIDE.md` | Scenario, objectives, timing, stage-by-stage prompts and requirements to read aloud, follow-up questions, defect catalogue, rubric |
| `01-guided-interview/reference-solution/` | Reference implementations, using the same paths as `01-guided-interview/` |
| `02-independent-interview/INTERVIEWER-GUIDE.md` | 60-minute assessment plan, task-by-task requirements, optional follow-ups, weighted rubric |
| `02-independent-interview/reference-solution/` | Reference implementations, using the same paths as `02-independent-interview/` |

## Running a session

1. Before the candidate arrives, run `npm install` and `npm test` in the candidate project and check the expected starting counts (guided: 17 passed / 36 failed; independent: 12 passed / 15 failed).
2. Share only the candidate project folder (screen share, or a copy of that folder alone).
3. Introduce later requirements verbally, using the "read aloud" blocks in the guide.
4. Score against the rubric during or immediately after the session.

## Verifying the reference solutions

Copy the candidate project to a scratch location, overlay the reference files and run the checks:

```bash
cp -r 01-guided-interview /tmp/verify01
cp -r interviewer-only/01-guided-interview/reference-solution/. /tmp/verify01/
(cd /tmp/verify01 && npm run typecheck && npm test && npm run db && npm start)
```

Do the same for `02-independent-interview`. The guided session ends with 53 of 53 tests passing and the independent session with 27 of 27.

## Resetting a candidate project

The candidate edits files in place. To reset, restore the folder from version control or from a clean copy kept before the session. The reference solutions are never copied into the candidate folders.
