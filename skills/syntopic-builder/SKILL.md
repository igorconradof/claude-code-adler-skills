---
name: syntopic-builder
description: >
  The complete project manager for Mortimer Adler's syntopical reading (Level
  4). Guides the user through a 7-phase project workflow — from scouting and
  selecting books to extracting the synthesis — orchestrating all other Adler
  skills. Use this skill WHENEVER the user wants to: build a complete syntopic
  reading project, run a bibliographic investigation on a subject, compare
  multiple authors systematically, or discover what the great books say about a
  question. It is the conductor of the Adler orchestra.
---

# Syntopic Builder

Skill based on *How to Read a Book* by Mortimer J. Adler & Charles Van Doren.
Complete project manager for syntopical reading.

---

## Objective

Guide the user through a complete **syntopic reading project** — the most
ambitious reading method in Adler's framework, where multiple books are read
in dialogue on a single subject to construct new understanding. This skill
**orchestrates all other skills** in the Adler package.

---

## When to Use

The user has a SUBJECT and wants to build a complete syntopic project.
This skill is for AMBITIOUS investigations, where the user wants to understand
what MULTIPLE authors say about a topic and construct their own synthesis.

Signals:
→ "I want to understand what the great thinkers say about X"
→ "I want to do a complete syntopical reading about X"
→ "I want to map the debate about X across different authors"
→ "I want to build my own understanding of X from multiple books"

This is the MOST COMPLETE skill and the CROWN of the Adler method.

---

## Project Structure: 7 Phases

```
┌─────────────────────────────────────────────────────────┐
│ PHASE 0 — DEFINITION                                      │
│ Define the subject, scope, and objective of the project  │
│                                                          │
│ PHASE 1 — SCOUTING                                        │
│ Build the bibliography of 20-40 candidates, inspect them,│
│ and select the 6-10 final books                           │
│                                                          │
│ PHASE 2 — EXTRACTION                                      │
│ Extract the relevant passages from each selected book    │
│                                                          │
│ PHASE 3 — TRANSLATION                                     │
│ Build the neutral terminology to compare authors         │
│                                                          │
│ PHASE 4 — INTERROGATION                                   │
│ Formulate the complete question framework                │
│                                                          │
│ PHASE 5 — CARTOGRAPHY                                     │
│ Map the divergences and consensuses — the issues map     │
│                                                          │
│ PHASE 6 — SYNTHESIS                                       │
│ Analyze the discussion, build your own synthesis         │
│                                                          │
│ PHASE 7 — OBJECTIVITY VERIFICATION                        │
│ Review the project for bias and faithfulness to authors  │
└─────────────────────────────────────────────────────────┘
```

---

## PHASE 0 — Definition

### Step 0.1 — Calibrate the Subject

```
Work with the user to define EXACTLY what will be investigated.

THE SUBJECT MUST BE:
→ Specific enough for authors to discuss it DIRECTLY
→ Broad enough to accommodate DIFFERENT perspectives
→ Relevant enough to justify the TIME invested

EXAMPLES OF WELL-FORMULATED SUBJECTS:
✓ "The role of private property in a just society"
✓ "The nature of human free will"
✓ "The causes of economic crises in capitalism"
✓ "The relationship between reason and emotion in moral decisions"
✓ "What defines a good life?"

EXAMPLES OF POORLY FORMULATED SUBJECTS:
✗ "Philosophy" (much too broad)
✗ "The comma in paragraph 3 of page 47 of..." (much too specific)
✗ "Everything about X" (unmanageable scope)

SUBJECT CALIBRATION:

PROPOSED SUBJECT: _____________________________________

REFINED SUBJECT (after discussion with user): _______________

TYPE OF SUBJECT:
□ Theoretical (understanding something)
□ Practical (deciding what to do)
□ Mixed (understanding to act)

CENTRAL QUESTION that defines the project:
______________________________________________________
______________________________________________________

LIMITATIONS AND EXCLUSIONS (what WON'T be investigated):
______________________________________________________
______________________________________________________
```

### Step 0.2 — Define the Scope

```
SCOPE OF THE PROJECT:

BOOKS: target of 6-10 final books (selected from 20-40 candidates)

CHRONOLOGICAL SCOPE:
□ All periods
□ Only classical antiquity
□ Only modern (post-1500)
□ Only contemporary (post-1900)
□ Custom: ______________________________

GEOGRAPHICAL / TRADITION SCOPE:
□ Western tradition
□ Eastern tradition
□ All traditions
□ Custom: ______________________________

GENRES ACCEPTED:
□ All genres
□ Only theoretical books
□ Only philosophical works
□ Also include literature/fiction? (great literature also
  discusses philosophical subjects)
□ Custom: ______________________________

PROJECT COMPLEXITY:
□ Express (3-5 books, 5-8 questions, lighter)
□ Standard (6-8 books, 8-12 questions)
□ Complete (8-10 books, 12-15 questions, full report)
```

---

## PHASE 1 — Scouting

### Step 1.1 — Build the Raw Bibliography

```
Build a list of 20-40 candidate books on the subject.

SOURCES FOR THE BIBLIOGRAPHY:
1. Great books of the Western/Eastern tradition
2. Recognized academic works on the subject
3. Bibliographies of previously read books (bibliographic mining)
4. Recommendations from experts
5. Opposing or minority perspectives (essential!)

BIBLIOGRAPHY TABLE:

| # | Book | Author | Year | Relevance (0-10) | Perspective/Tradition |
|---|------|--------|------|-------------------|----------------------|
| 1 |      |        |      |                   |                      |
| 2 |      |        |      |                   |                      |
| ... |    |        |      |                   |                      |
| 30 |     |        |      |                   |                      |
```

### Step 1.2 — Inspect and Filter

```
Use `inspectional-reading` on the candidates to classify them:

SELECTION CRITERIA:
□ Direct relevance to the central question (MANDATORY)
□ Representativeness (books from different traditions)
□ Accessibility (the reader can access them)
□ Quality (superior works, not popularizations — unless
  they're the best available on the subject)

FILTER RESULT:

TIER A — DEFINITELY INCLUDED (directly relevant, authors
from different traditions, high quality):
| Book | Author | Justification |
|------|--------|---------------|
|      |        |               |

TIER B — MAYBE (relevant but redundant or limited):
| Book | Author | Justification | Condition for inclusion |
|------|--------|---------------|------------------------|
|      |        |               |                        |

TIER C — DISCARDED (not relevant, low quality, inaccessible):
| Book | Author | Reason for discard |
|------|--------|-------------------|
|      |        |                   |

FINAL SELECTION (6-10 books):
| # | Book | Author | Order to be read |
|---|------|--------|-----------------|
| 1 |      |        |                 |
| 2 |      |        |                 |
| ... |    |        |                 |
```

---

## PHASE 2 — Extraction

### Step 2.1 — Analytical Reading of Each Book

```
For each selected book, perform ANALYTICAL READING.
Use the `analytical-reading` skill for each one.

But: the analytical reading is FOCUSED on the syntopical subject.
When applying the 15 rules, you always have the CENTRAL QUESTION
in mind.

ORDER: Read from the most GENERAL to the most SPECIFIC —
from the broadest overview of the subject to the most specialized.
```

### Step 2.2 — Extract Relevant Passages

```
Create a structured archive of the passages that contribute
to the investigation.

EXTRACTION CARD:

PASSAGE ID: [Book]-[Chapter/Section]-[Number]

BOOK: ___________________  |  AUTHOR: ___________________
LOCATION: Chapter ___, Section ___, pp. ___-___

CONTEXT: [what the author is discussing in this passage]

DIRECT CONTRIBUTION TO THE SYNTOPICAL PROJECT:
Question it answers: _______________
Author's position: _______________
Key argument: _______________
Key evidence: _______________

KEY TERMS USED BY THE AUTHOR:
[Term] defined as: _______________

CROSS-REFERENCES TO OTHER AUTHORS (if any):
Mentioned / discusses: _______________

NOTES ON DECONTEXTUALIZATION RISK:
[Are we reading isolated? What larger context is needed?]
```

---

## PHASE 3 — Translation

### Step 3.1 — Build the Neutral Terminology

```
Identify the KEY CONCEPTS of the investigation and map how each
author names/defines them.

Use the `key-terms` skill for complex concepts.

NEUTRAL GLOSSARY TABLE:

CONCEPT 1: [Name in YOUR neutral vocabulary]
  □ Author A → calls it "___" → defines as "___"
  □ Author B → calls it "___" → defines as "___"
  □ Author C → calls it "___" → defines as "___"
  □ Author D → does NOT have an explicit term, but discusses
    the concept in [passage] when talking about "___"

CONCEPT 2: [Name in YOUR neutral vocabulary]
  ...

TRANSLATION TABLE (simplified):

| Neutral Term | Author A | Author B | Author C | Author D |
|--------------|----------|----------|----------|----------|
|              |          |          |          |          |

⚠ WARNING: The neutral terminology must be FAITHFUL to all
authors, not tilted toward your favorite!
```

---

## PHASE 4 — Interrogation

### Step 4.1 — Formulate the Question Framework

```
Build the set of questions that will interrogate ALL authors.

The questions must be:
→ Answerable by ALL (or almost all) selected authors
→ Directly relevant to the CENTRAL QUESTION
→ Specific enough to generate meaningful answers

QUESTION STRUCTURE:

DIMENSION 1: [Theme of analysis]
  Q1.1: _________________________________________
  Q1.2: _________________________________________
  Q1.3: _________________________________________

DIMENSION 2: [Theme of analysis]
  Q2.1: _________________________________________
  Q2.2: _________________________________________
  Q2.3: _________________________________________

DIMENSION 3: [Theme of analysis]
  Q3.1: _________________________________________
  Q3.2: _________________________________________

[... continue for 3-6 dimensions, 8-15 total questions]

NOTE: The question framework will be REFINED after the first
readings. Some questions will arise only after you see what
the authors debate. Keep space for emergent questions!
```

---

## PHASE 5 — Cartography

### Step 5.1 — Build the Answer Matrix

```
For EACH question, record EACH author's answer.

ANSWER MATRIX:

| Question | Author A | Author B | Author C | Author D |
|----------|----------|----------|----------|----------|
| Q1.1     |          |          |          |          |
| Q1.2     |          |          |          |          |
| ...      |          |          |          |          |
```

### Step 5.2 — Identify Issues and Consensuses

```
ISSUE DEFINITION:
→ An ISSUE exists when 2+ authors give SUBSTANTIALLY DIFFERENT
  answers to the same question
→ CONSENSUS exists when all authors give SUBSTANTIALLY
  SIMILAR answers
→ AUTHOR ABSENCE: when an author does NOT address the question
  (this IS also a finding)

ISSUES MAP:

ISSUE I-1: [Descriptive Name of the Issue]
  → Question: [from the framework]
  → POSITION A: [core of the position]
    • Author X (strongly)
    • Author Y (with nuance: _____)
  → POSITION B: [core of the counter-position]
    • Author Z
  → POSITION C (if more than 2):
    • Author W
  → Authors who do not address: [list]
  → Authors who are ambiguous: [list]

[... repeat for each issue]

CONSENSUS MAP:

| Question | Consensus Answer | Authors in Agreement | Marginal Notes |
|----------|-----------------|---------------------|----------------|
| QX.X     |                 |                     |                |
```

---

## PHASE 6 — Synthesis

### Step 6.1 — Analyze the Discussion

```
1. PATTERNS AND SCHOOLS:
   → Are there identifiable "schools" among the authors?
   → What HIDDEN ASSUMPTIONS explain the divergences?
   → Does one author explicitly respond to another?

2. EVALUATION OF ARGUMENTS:
   → Which positions have the best support?
   → Are there arguments NO ONE made that could be made?
   → Are there questions NO ONE answered satisfactorily?

3. POSSIBLE SYNTHESES:
   → Is there a way to reconcile apparent divergences?
   → Are there complementary perspectives (not truly contradictory)?
   → If not reconcilable, what makes the dilemma irresolvable?

4. PERSONAL POSITION:
   → What is YOUR position after this investigation?
   → What arguments justify it?
   → Where do you still have doubts?
```

### Step 6.2 — Write the Syntopic Report

```
Use the `syntopical-reading` skill for the formal report format.

Complete structure of the syntopical report:

══════════════════════════════════════════════════════════
SYNTOPIC REPORT
══════════════════════════════════════════════════════════

1. THE SUBJECT AND THE CENTRAL QUESTION
   → What was investigated
   → Why it matters

2. THE AUTHORS CONSULTED
   → Who they are, what traditions they represent
   → Why these books were chosen

3. THE METHOD
   → How the terminology was translated
   → How the questions were formulated
   → Any methodological limitations

4. THE ISSUES MAP
   → For each issue: the question, the positions, who holds each
   → The consensuses found

5. SYNTOPICAL ANALYSIS
   → Patterns identified among authors
   → Evaluation of arguments
   → Possible syntheses
   → What we learned that no single author said

6. LIMITS AND FRONTIERS
   → Questions that remain open
   → Topics that demand other books
   → What this project was NOT able to answer

APPENDICES:
   A — Translation table
   B — Complete bibliography with relevant passages
   C — Index of issues
══════════════════════════════════════════════════════════
```

---

## PHASE 7 — Objectivity Verification

### Step 7.1 — Bias Detection

```
Review the project for SYSTEMATIC BIAS:

1. SELECTION BIAS:
   □ Did I choose only authors who agree with each other?
   □ Are there relevant schools/positions I ignored?
   □ Did I discard books by authors I "don't like"?

2. INTERPRETATION BIAS:
   □ Am I reading each author charitably, seeking to
     understand before judging?
   □ Or am I imposing MY interpretation without checking
     if the author would agree?

3. EMPHASIS BIAS:
   □ Did I give proportional space to each position?
   □ Or did I summarize the opposing position in 1 paragraph
     and the position I agree with in 5 pages?

4. JUDGMENT BIAS:
   □ Am I judging authors by the same criteria?
   □ Or did I apply stricter scrutiny to authors I disagree with?

5. EXTERNAL READER TEST:
   → Ask someone who knows the subject to read your report.
   → Can they identify YOUR position from reading?
   → Can they feel the position they disagree with was
     represented FAIRLY?
```

### Step 7.2 — Blind Spots

```
BEFORE FINALIZING THE PROJECT, CHECK:

□ Are there DIMENSIONS of the problem I didn't include?
  → Temporal: does the past, present, and future appear?
  → Scope: individual, community, society, humanity?
  → Disciplinary: philosophy, science, religion, art?

□ Are there AUTHORS I excluded without justification?
  → Review tier B and C to see if any should have been included

□ Are there QUESTIONS I didn't ask?
  → "What question am I NOT asking about this subject?"
  → "What question would Author X want me to ask?"

□ Does my SYNTHESIS recognize its own limitations?

□ What would I need to read to fill the still-open blind spots?
```

---

## Project Control Dashboard

```
═══════════════════════════════════════════════════════
SYNTOPIC PROJECT: [Name]
Started: ___/___/____ | Last update: ___/___/____
═══════════════════════════════════════════════════════

PHASE     STATUS        COMPLETION    NOTES
───────────────────────────────────────────────────
0. Def.   [✓/▶/☐]      [date]
1. Scout  [✓/▶/☐]      [date]        X/Y candidates inspected
2. Extr.  [✓/▶/☐]      [date]        X/Y books read
3. Transl. [✓/▶/☐]      [date]        X concepts mapped
4. Interr. [✓/▶/☐]      [date]        X questions formulated
5. Cartog. [✓/▶/☐]      [date]        X issues identified
6. Synth. [✓/▶/☐]      [date]
7. Verif. [✓/▶/☐]      [date]

BOOKS IN THE PROJECT: ___ (of the ___ target)
→ Read: [list of read books]
→ In progress: [current book]
→ Queue: [list of books not yet read]

NEXT ACTIONS:
1. _________________________________________________
2. _________________________________________________
3. _________________________________________________
```

---

## Skills Orchestration Guide

The Syntopic Builder coordinates the other skills in the package:

| Phase | Skill to Use |
|-------|-------------|
| 1. Scouting | `inspectional-reading` |
| 2. Extraction | `analytical-reading` |
| 3. Translation | `key-terms` |
| 4. Interrogation | `the-four-questions` |
| 5. Cartography | `syntopical-reading` (steps 4-5) |
| 6. Synthesis | `syntopical-reading` (step 5) |
| 7. Verification | `constructive-criticism` (applied to YOURSELF), `text-x-ray` (of your own report) |

---

## Best Practices

- **Phase 0 is the most important**: A syntopical project with a poorly defined subject wastes weeks of reading. Invest the necessary time in calibration.
- **Read from the broadest to the most specific**: Start with panoramic books and progress toward focused ones. Don't start with the most technical author.
- **Reserve 20% of the time for revision**: A syntopical project is never "finished" — always leave space for rereading passages, refining terminology, and adjusting conclusions.
- **The project can be iterative**: It's OK to do Phase 2 (extraction) and realize you need more books from Phase 1 (scouting). The phases are flexible, not rigid.
- **Record as you go**: Don't wait until the end to write the report. Maintain ongoing notes throughout the process. The effort of organizing at the end will be much greater.
- **The synthesis is YOURS**: The syntopic report is an original work. It has value in its own right. It's not a "summary of readings" — it's YOUR contribution.
- **Admit what you don't know**: The best syntopic reports clearly demarcate what is the author's conclusion, what is a probable inference, and what remains open.
