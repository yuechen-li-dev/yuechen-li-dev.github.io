# Copeland TS book: audit

Audited: `docs-compiler/src/pages/book/*.tsx` at `6c65677` (29 chapters, about 2,600 lines), against Copeland
`b63aa03e`. Written by Claude, November 28, 2026.

## Verdict

The existing chapters are accurate, runnable and careful. Every Copeland example has an expected output, most
chapters start from the TypeScript a reader already knows, and the task queue and article panel give the book a
continuous thread. That is a strong base, and the draft keeps every code block exactly as it is.

What the book lacks is an argument. Nowhere does it say what Copeland TS is for, what a reader gains, or why the
design choices fit together. Each feature is introduced as a local technique and immediately qualified, so a reader
finishes the basics knowing how `with` works but not why they should want a language built around it. The fix is
mostly framing and order, not new technical content.

## Findings

### 1. No thesis

`Book.tsx` is three paragraphs of logistics: who the book is for, where the example lives, where to start. The site
summary for the project still reads "Project homepage in progress." A reader never sees the core claims:

- One source compiles to JavaScript for Node and the browser, and to C# for .NET, with the same semantics.
- Values are immutable and nominal, so an update keeps the previous version and a test fixture can't be changed by
  accident.
- Absence and failure are in the type. A function's signature says whether it can fail and how.
- Exhaustive `match` turns "add a case" into a compiler-generated to-do list.
- State machines (`flow`) are declarations the compiler checks, not conventions.
- Build-time evaluation (`static`, templates) and data parallelism (`batch`) are language features.
- npm and NuGet are both first-class, including calls across the runtime boundary.

The draft adds a preface that makes these claims and a short tour that demonstrates them before any setup.

### 2. Payoffs arrive after caveats

The pattern across chapters is: feature, then an immediate qualification. Examples:

- Modules: "To decide which target runs a real workload faster, measure that workload on both targets."
- Batch: "How much work overlaps and whether that saves time depend on the workload and machine."
- Static evaluation ends on "For this simple queue rule, a single division per task may be cheaper than preparing
  any table."
- npm: "A successful build still relies on the package honoring the signature at runtime."

Each caveat is true and worth keeping. Placed first, they make every feature sound marginal. The draft states the
gain, shows it, then gives the limit.

### 3. Order front-loads configuration

The first chapter a reader opens is a mixed-workspace ownership exercise. "Your first program" then needs three
configuration files (`Book.csproj`, `tsconfig.tsx`, `manifest.tsx`) for a one-line `Main`. The draft puts the first
program first and moves editor setup after it, framed as "Copeland and TypeScript can share a repository", which is a
selling point rather than a chore.

### 4. "Metaprogramming" mixes two things

"Name types and express requirements" covers type aliases and interface constraints, which are everyday typing, not
metaprogramming. The draft moves it into the basics and renames the remaining part "Programs that run at build time"
(generics with static parameters, construction templates, `static`).

### 5. The UI part under-sells Copeland

In the article panel, Copeland owns the reducer, the validation and the document view. The browser host
(`browser.mjs`, `document.mjs`, `index.html`, `style.css`) owns the DOM, events and layout. Copeland's own layout
language, contribution streams and component `state`/`on` appear only as fragments that "are a separate exercise".
As written, much of the UI part teaches HTML, CSS and ARIA.

The split is defensible, and the draft makes it the point: the part of a UI that has bugs (which events are legal,
which response is current, which input is valid) is a pure Copeland function you can test without a browser, on two
runtimes. The DOM is a thin host. See product issue P4 for the longer-term fix.

### 6. Missing chapters and appendices

- **Why Copeland** (preface) and **A ten-minute tour**.
- **Coming from TypeScript**: a three-column map of what is the same, what is different and what is new. The
  feature inventory has this information; the book has none of it in one place.
- **Beyond applications**: the book itself is a Copeland program (`Book.tsx` returns a `Document`), and the same
  language family writes GPU shaders for Aurelian. Neither is mentioned. Both are strong, concrete evidence.
- CLR-side testing (`.tsxtest` with xUnit) is mentioned in one bullet and never shown.
- TSON, `groupBy`, and record table changes are referenced but not taught.

The draft adds the first three. The last two are marked as TODO chapters with the material they should cover.

### 7. Small issues

- *Absence and failure* points to the tagged-union example in *Model a loading screen*, which comes ten chapters
  later. Either explain inline or move the reference.
- *Payload enums and match* opens with "Unlike the record from the previous chapter", but the previous chapter is
  now *Record tables*.
- Function names are PascalCase throughout (`FitsToday`, `Main`), unlike the TypeScript examples beside them. The
  book never says why. The draft explains it once as the convention for exported operations that also become .NET
  methods. **Check:** is this a convention or a requirement?
- *Wait for work with async and await* uses a synchronous fixture, so the chapter can't show what waiting buys.
  Replace with a timer- or file-backed loader once the launchers support it on both targets.
- *Score independent items with batch* contains one of the book's best facts, that the same code runs as a
  `Parallel.For` on .NET from 128 items, and presents it as an implementation detail. The draft leads with it.

## Product issues the book exposes

These aren't writing problems. The book can only paper over them.

| # | Issue | Evidence | Suggested fix |
| --- | --- | --- | --- |
| P1 | Chapters pin three different compiler revisions | `2490894`, `e1a2773`, `101b5b3`; the npm chapter builds the compiler from source because Preview 1 rejects the TSPack request with `COPE-TSCL-0005` | Cut a Preview 2 that every chapter runs against, and pin one version in one place |
| P2 | Hello world needs three config files | `FirstProgram` | `tscl new console` (or `dotnet new copeland`) that writes them; the book then shows one command |
| P3 | Every multi-line example joins with `String.FromCode(10)` | Most `Main` functions | Confirm escape handling in the lexer and emitters (the migration tool still warns `COPE-MIGRATE-0108` about escaped newlines). Then either document `"\n"` or add `String.NewLine` / a `Lines([...])` helper and update the examples |
| P4 | The UI example's DOM layer is hand-written JavaScript | `examples/article-panel/web/*.mjs` | When the browser runtime leaves Experimental, rebuild the article panel on Copeland layouts and component state so the UI part runs Copeland end to end |
| P5 | The CLR test path has no runnable example | `Modules` mentions `.tsxtest` only | Add a sample test project the book can pin |

## What the draft does

- Keeps every existing code block byte for byte, inserted from the TSX sources by `tools/assemble.py`.
- Rewrites the prose around them: each chapter now states what you gain, shows it, then gives the limit.
- Adds a preface, a tour, a "Coming from TypeScript" appendix and a "Beyond applications" chapter.
- Reorders: first program before editor setup; type aliases and interfaces into the basics.
- Marks every place that needs verification with **Check:** and every missing chapter with **TODO:**.

New code written for the draft (the tour fragments and the coming-from-TypeScript table) uses only syntax that
appears in a tested chapter. It should still be compiled before publication.
