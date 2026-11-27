# Cavtera Interview Preparation

Two mock technical interviews for an intermediate software developer role in construction technology: operational applications, relational data models, data pipelines and Palantir Foundry-style solutions. Both combine system design discussion, technical conversation and hands-on TypeScript, SQL and React work completed **without AI assistance**.

These are independent practice assessments. They are not Cavtera's actual interview questions.

```text
cavtera-interview-preparation/
├── 01-guided-interview/        Candidate project: workforce management and project allocation (guided, ~60 min)
├── 02-independent-interview/   Candidate project: equipment scheduling and maintenance (independent, 60 min)
├── interviewer-only/           Interviewer guides, rubrics and reference solutions - candidates must not open
└── README.md
```

## How to use

1. **Recommended order:** do the guided session first, then the independent assessment on a different day.
2. The **candidate** opens only the project folder for the session (`01-guided-interview/` or `02-independent-interview/`) and follows its `README.md`.
3. The **interviewer** follows `interviewer-only/<session>/INTERVIEWER-GUIDE.md` and introduces later requirements verbally.
4. Keep a clean copy of each candidate folder (or commit it to git) so it can be reset after a practice run.

## Requirements

- Node.js 20 or later (tested with Node 22) and npm.
- No Docker, database server, API keys or network access after `npm install`. PostgreSQL queries run on an embedded in-memory PostgreSQL ([PGlite](https://pglite.dev)) and external APIs are mocked with fixture data.

## Quick start (either project)

```bash
cd 01-guided-interview        # or 02-independent-interview
npm install
npm run typecheck
npm test                      # some tests fail by design at the start
npm start
npm run db
```
