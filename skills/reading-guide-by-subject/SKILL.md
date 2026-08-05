---
name: reading-guide-by-subject
description: >
  Builds a progressive reading plan on a subject using the matrix of José Monir
  Nasser (Adler's main disciple in Brazil), combining the 4 reading levels with
  6 genres. Use this skill WHENEVER the user mentions: reading plan, reading
  guide, reading pathway, what to read about X, progressive reading,
  bibliography by subject, structured study plan, or "where to start reading
  about X." It organizes books into a path from foundation to mastery, avoiding
  the common mistake of starting with the most difficult book.
---

# Reading Guide by Subject

Skill inspired by the combined method of Mortimer J. Adler and José Monir Nasser
(Adler's main disciple in Brazil), applying the 4 reading levels × 6 genres
framework.

---

## Objective

Build a **progressive reading pathway** on any subject, organizing books
from foundational to most advanced, respecting the 4 reading levels
(Elementary, Inspectional, Analytical, Syntopical) across 6 genres
(Practical, History, Science, Philosophy, Mathematics, Literature).

---

## The Genres × Levels Matrix

```
┌────────────────────────────────────────────────────────────────┐
│                           GENRES                               │
├────────────┬──────────┬────────┬──────────┬─────────┬─────────┤
│ PRACTICAL  │ HISTORY  │SCIENCE │PHILOSOPHY│MATH     │LITERAT. │
├────────────┼──────────┼────────┼──────────┼─────────┼─────────┤
│ Manuals,   │Narratives│Natural │Metaphys.,│Pure,    │Novels,  │
│ Self-help, │of facts, │Social, │Logic,    │Applied, │Poetry,  │
│ Guides,    │Biograph.,│Applied,│Ethics,   │Formal   │Drama,   │
│ Prescript. │Essays    │Formal  │Political │Systems  │Epics    │
└────────────┴──────────┴────────┴──────────┴─────────┴─────────┘
```

---

## Process

### Step 1 — Define the Subject and Goal

```
Work with the user to define precisely what will be studied.

DEFINITION OF THE SUBJECT:

What EXACTLY do you want to learn?
→ [Specific subject, not too broad — e.g. "the French Revolution,"
   not "History of France"]

Why do you want to learn this?
→ [ ] Intellectual curiosity / self-education
→ [ ] Academic need
→ [ ] Professional application
→ [ ] Personal development
→ [ ] Base for another project

What is your CURRENT LEVEL on this subject?
→ [ ] Complete beginner
→ [ ] Read 1-2 books
→ [ ] Intermediate knowledge
→ [ ] Advanced (wants to deepen)

What is your AVAILABLE TIME?
→ [ ] 1 book per month
→ [ ] 2-3 books per month
→ [ ] Intensive (1+ books per week)

PREFERRED GENRES:
→ [Any genre / preference: ______________]

SCOPE OF THE PLAN:
→ [ ] Foundation only (3-5 books to grasp the basics)
→ [ ] Deepening (5-10 books for solid understanding)
→ [ ] Mastery (10-20 books for advanced command)
→ [ ] Syntopical (5-8 books for comparative study)
```

---

### Step 2 — Build the Raw Bibliography

```
METHOD 1 — BIBLIOGRAPHIC SEARCH:

1. Search for "X best introdutory books on [subject]"
2. Search for "X classics on [subject]"
3. Search for "X contemporary studies on [subject]"
4. Search for "X alternative perspectives on [subject]"
5. Consult the TOC/bibliography of already known books
   → "Bibliographic mining": the best books cite other good books
6. Identify works by the MAIN AUTHORS in the field
7. Map different SCHOOLS or TRADITIONS on the subject

METHOD 2 — AUTHORITY MAP:
Build a map of who is who on the subject:

| Author | Affiliation / School | Main Works | Why They Matter |
|--------|---------------------|------------|-----------------|
|        |                     |            |                 |

METHOD 3 — CROSS-REFERENCE STRATEGY:
Ask each book "what should I read next?"
→ Authors cite other authors in the field
→ Bibliographies are treasure maps
→ Cross-referencing is the most organic way to build a reading list
```

---

### Step 3 — Inspect and Filter

```
Use `inspectional-reading` on the candidate books to classify them:

CATEGORY A — ESSENTIAL (mandatory reading)
→ Fundamental works on the subject
→ Classics that everyone in the field cites
→ Maximum 20-30% of the total list

CATEGORY B — IMPORTANT (strongly recommended)
→ Excellent books, but not strictly essential
→ Alternative perspectives that complement the A's
→ 30-40% of the total list

CATEGORY C — SUPPLEMENTARY (if there's extra time)
→ Specific aspects of the subject
→ Divergent or minority views
→ 20-30% of the list

CATEGORY D — DISPOSABLE (discard)
→ Redundant books (say the same thing as a better book)
→ Outdated or superseded
→ Popularized versions without rigor
→ Not relevant after more careful inspection
→ Books that don't match the user's level
```

---

### Step 4 — Create the Progressive Reading Pathway

```
Organize the filtered books in progressive order:

┌─────────────────────────────────────────────────────────────┐
│ LAYER 1 — FOUNDATION (2-4 books)                             │
│ → INTRODUCTORY books, accessible to a beginner                │
│ → Provide the GENERAL PANORAMA of the subject                 │
│ → Establish the KEY VOCABULARY                                │
│ → Map the main QUESTIONS the field tries to answer            │
│ → Goal: "understand what the field is about"                 │
│                                                              │
│ Recommended: 1 general introduction + 1 historical overview + │
│             1 classic accessible introduction                 │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│ LAYER 2 — DEEPENING (3-6 books)                               │
│ → MORE DENSE and SPECIFIC books                                │
│ → Explore different SCHOOLS or perspectives                    │
│ → Introduce CRITICAL positions (not just description)          │
│ → May include PRIMARY sources (original works)                 │
│ → Goal: "understand the internal debates of the field"        │
│                                                              │
│ Recommended: at least 2 books from opposing schools            │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│ LAYER 3 — MASTERY (3-8 books)                                 │
│ → ADVANCED or SPECIALIZED works                                │
│ → May be TECHNICAL or require prerequisites                    │
│ → Include MINORITY or dissident positions                      │
│ → Explore the FRONTIERS of the subject                         │
│ → Goal: "reach the frontier of knowledge in the field"        │
│                                                              │
│ Recommended: include works that CRITICIZE the consensus        │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│ LAYER 4 — HORIZONS (optional — 1-3 books)                      │
│ → Books that CONNECT this subject to others                    │
│ → Interdisciplinary perspectives                              │
│ → Works that QUESTION the field's presuppositions              │
│ → Goal: "see beyond the boundaries of the field"              │
│                                                              │
│ Recommended: read AFTER mastering the base, not before          │
└─────────────────────────────────────────────────────────────┘
```

---

### Step 5 — Create Individual Reading Cards

```
For each book selected for the pathway, create a reading card:

BOOK CARD:
─────────────────────────────────────────

TITLE: ___________________________________
AUTHOR: __________________________________
YEAR: ____ | PAGES: ____ | DIFFICULTY: [1-5]

WHY THIS BOOK IS ON THE PATHWAY:
___________________________________

WHAT I HOPE TO LEARN:
___________________________________

READING STRATEGY:
□ Inspectional (just map the territory)
□ Analytical (deep reading with 15 rules)
□ Syntopical (in dialogue with other books on the pathway)

RELATED BOOKS (prerequisites or complementary):
→ Before this: ___________________________________
→ After this: ___________________________________
→ Read together with: _____________________________

RECOMMENDED TRANSLATION (if applicable):
___________________________________

RECOMMENDED EDITION / COMMENTARY:
___________________________________
```

---

## Examples of Structured Pathways

### Example 1: Introduction to Stoic Philosophy (Foundation Pathway)

```
SUBJECT: Stoic Philosophy | LEVEL: Beginner | GOAL: Foundation

LAYER 1 — FOUNDATION:
├── C1: "A Guide to the Good Life" — William B. Irvine
│   (Modern and accessible introduction — practical)
├── C2: "Lessons in Stoicism" — John Sellars
│   (Short historical overview)
└── C3: "Meditations" — Marcus Aurelius (trans. Gregory Hays)
    (Primary source, modern translation, autobiographical)

LAYER 2 — DEEPENING:
├── C4: "Letters from a Stoic" — Seneca (selected letters)
├── C5: "Discourses" — Epictetus
└── C6: "Stoicism and the Art of Happiness" — Donald Robertson
    (Connects theory and practice)

LAYER 3 — MASTERY:
├── C7: "The Inner Citadel" — Pierre Hadot
└── C8: "The Stoics" — F.H. Sandbach (academic study)

HORIZONS:
└── C9: "Philosophy as a Way of Life" — Pierre Hadot (broadens the framework)
```

### Example 2: Understanding the French Revolution (Deepening Pathway)

```
SUBJECT: French Revolution | LEVEL: Read 1-2 general books

LAYER 2 — DEEPENING:
├── C1: "Citizens" — Simon Schama (revisionist narrative)
├── C2: "The French Revolution" — Georges Lefebvre (Marxist classic)
├── C3: "Interpreting the French Revolution" — François Furet
│   (critique of the Marxist interpretation)
└── C4: "The Coming of the French Revolution" — Georges Lefebvre
    (short, focused on causes)

LAYER 3 — MASTERY:
├── C5: "The Old Regime and the Revolution" — Alexis de Tocqueville
├── C6: "Twelve Who Ruled" — R.R. Palmer (the Committee of Public Safety)
└── C7: "The Oxford History of the French Revolution" — William Doyle

HORIZONS:
└── C8: "Revolutionary Ideas" — Jonathan Israel (the role of the Enlightenment)
```

---

## Structural Considerations

### Book Sequencing Rules

```
1. DON'T START WITH THE MOST DIFFICULT BOOK
   → "Reading Kant before reading an introduction to Kant is
     a recipe for frustration and misunderstanding."
   → The hardest book comes LAST, not first.

2. ALTERNATE GENRES
   → After a theoretical book, read something practical or historical
   → After a dense primary source, read a commentary or interpretation

3. INCLUDE OPPOSING PERSPECTIVES
   → A pathway with only books from one school creates bias
   → At least 20-30% of the books should be from different
     or opposing perspectives

4. RESPECT THE PREREQUISITE PYRAMID
   → Some books PRESUPPOSE others
   → The guide must make these presuppositions explicit

5. REVIEW AND READJUST
   → After each book, review the pathway plan
   → What you learned may change the priority of upcoming books
```

### Pathway Size Guide

```
GOAL              | BOOKS | TIME (1/month) | TIME (3/month)
------------------------------------------------------------------
Foundation        | 3-5   | 3-5 months     | 1-2 months
Deepening         | 5-10  | 5-10 months    | 2-3 months
Mastery           | 10-20 | 10-20 months   | 3-7 months
Syntopical        | 5-8   | 5-8 months     | 2-3 months
```

---

## Complete Reading Plan Template

```
═══════════════════════════════════════════════════════
READING PLAN: [Name of the Subject]

Date of Plan: ___/___/____ | Current Reader Level: _____
Goal: _____ | Books Total: ___ | Est. Duration: ___ months
═══════════════════════════════════════════════════════

SUBJECT DEFINITION:
______________________________________________________

LEARNING OBJECTIVES:
1. ____________________________________________________
2. ____________________________________________________
3. ____________________________________________________

LAYER 1 — FOUNDATION (___ books):
[ordered list with book cards]

LAYER 2 — DEEPENING (___ books):
[ordered list with book cards]

LAYER 3 — MASTERY (___ books):
[ordered list with book cards]

HORIZONS (___ books):
[ordered list with book cards]

READING CALENDAR:
| Month | Book | Layer | Completed | Notes |
|-------|------|-------|-----------|-------|
|       |      |       |           |       |

PLAN REVIEW:
→ Review date scheduled for: ___/___/____
→ Review criteria: [what was learned, whether the course should be adjusted]
```

---

## Best Practices

- **Start with introductions, not classics**: The urge to "go straight to the source" is noble but counterproductive. Read 1-2 good introductions before tackling the classic. You earn the right to read a difficult book by reading the books that make it accessible.
- **The purpose defines the pathway**: A professional seeking practical knowledge, an academic preparing for an exam, and a self-taught enthusiast exploring out of curiosity need DIFFERENT pathways on the same subject.
- **Bibliographic mining is the most efficient method**: The best way to find good books on a subject is to look at the bibliography of a good book you already know. Authors who write well cite well.
- **Opposing views are mandatory**: A plan that includes only books from a single perspective is not a study — it's indoctrination. Include at least one book that FUNDAMENTALLY disagrees with the dominant perspective.
- **Review the plan after each layer**: What you learn in Layer 1 may change what should be in Layer 2. A fixed plan for 12 months ignores that the reader GROWS with each book.
- **The pathway is a hypothesis, not a sentence**: The plan serves to begin, but the reader must feel free to abandon a book that isn't working, skip a layer if they already have the base, or insert a book discovered along the way. "The map is not the territory."
