# Copeland TS book: Markdown draft

A full first draft of the Copeland TS book, written by Claude from the published chapters in
`docs-compiler/src/pages/book/`. It's meant to be refined (wording, tone, length) and then ported back into the TSX
chapters.

| File | What it is |
| --- | --- |
| `AUDIT.md` | What the current chapters do well, what they miss, and product issues the book exposes |
| `parts/*.md` | The manuscript source, one file per part. Edit these |
| `manuscript.md` | The assembled book, generated. Don't edit it directly |
| `tools/assemble.py` | Inserts code blocks from the TSX chapters into the parts |

## How code blocks work

The parts don't contain the book's tested examples. They contain references like `{{code Records 4}}`, meaning the
fourth `<CodeBlock>` in `Records.tsx`. `assemble.py` replaces each reference with the block, byte for byte, so the
draft can't drift from the examples `scripts/check-book-examples.mjs` builds and runs on Node and .NET.

From the repository root:

```console
python drafts/copeland-ts-book/tools/assemble.py --index   # list every code block and its number
python drafts/copeland-ts-book/tools/assemble.py           # regenerate manuscript.md
```

A few short fragments are new: the tour in the preface, chapters 29 and 30, and the appendix tables. They're quoted
from tested chapters or from real source files, but they aren't checked. Compile them before publishing.

## Markers

- **Check:** a claim to verify against the compiler or docs before publishing.
- **TODO:** missing material, or a fix that depends on a product change (see the audit's P1–P5).

## Porting back to TSX

The example checker enforces an order inside each chapter. A `copeland`, `typescript` or `copeland-template` block
must be followed by its `output` (or `file:`) block, companion `copeland:<File>.ts` sources come before the program,
and a `node-test` block comes after the output. The draft keeps the original order within every chapter. New
fragments that shouldn't be run, such as the tour, should use the `copeland-fragment` language.

Chapter order changed in two places: the first program now comes before editor setup, and "Name types and express
requirements" moved from the metaprogramming part into the language part, as chapter 9. `Site.ts` holds the page
order and part names.
