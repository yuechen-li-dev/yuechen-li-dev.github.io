# Appendix A: Coming from TypeScript

Copeland TS isn't a subset of TypeScript, and it isn't a superset. It keeps TypeScript's syntax and type
annotations, leaves out the parts of JavaScript's runtime model that cause the most bugs, and adds an ML-style value
model on top. This appendix maps one to the other. The authority for every row is the
[feature inventory](https://github.com/yuechen-li-dev/Copeland/blob/b63aa03e/docs/Copeland/copeland-feature-inventory.md)
and the compiler's [diagnostics reference](https://github.com/yuechen-li-dev/Copeland/blob/b63aa03e/docs/Copeland/reference/diagnostics.md).

**Check:** pin both links to a full commit hash before publication.

## The same

You can write these exactly as in TypeScript.

| Feature | Notes |
| --- | --- |
| `function`, `export`, `import` from local modules | Chapter 10 |
| `const` and `let` with type annotations | `const` can't be rebound. Records and arrays can't be mutated through either; only explicit builders such as `MutableList` change |
| Type inference for locals | `5` infers `int`, `5.0` infers a float |
| Generics with `<T>` and `extends` constraints | Specialized per use, chapter 24 |
| `if`, `while`, `for`, `for...of`, `break`, `continue`, `return` | Conditions must be `boolean` |
| Arrow functions | Closures that outlive their scope name what they capture with `capture { ... }` |
| Template strings | `` `${value} min` `` |
| `async` and `await` | Return the eventual type, not `Promise<T>`, chapter 18 |
| TSX element syntax | Typed by the active profile: `Document` content, or a React-profile `ReactNode` |
| `?.` and `??` | Defined on `Option`, chapter 7 |

## Different

These look familiar but mean something else, or are spelled differently.

| TypeScript | Copeland TS | Why |
| --- | --- | --- |
| `number` for everything | `int` for whole numbers, `number` for doubles | Integer division and counts without `Math.floor` |
| `===` and `!==` | `==` and `!=` | There's no loose equality to guard against |
| `a ? b : c` | `if a { b } else { c }` | `if` is an expression |
| Truthiness in conditions | A `boolean` is required | `if (estimate)` was a bug waiting to happen |
| `null` and `undefined` | `Option<T>`: `Some(value)` or `None` | Absence is in the type, chapter 7 |
| `throw` and `try`/`catch` | `T ! E` with `ok`, `err` and postfix `?` | Failure is in the signature, chapter 7 |
| Object types, structural typing | `record`, nominal typing | A `Task` is never accidentally a `DraftTask`, chapter 4 |
| `{ ...task, priority: 5 }` | `task with { priority: 5 }` | And the original can't change afterward |
| `kind` field unions | Payload `enum` | Cases and their data are declared together, chapter 6 |
| `switch` with `case x:` and `break` | `match` or `switch` with `=>` arms | Exhaustive, no fall-through |
| `class` with `this`, inheritance and methods | `class` with a constructor and associated functions | Immutable, no inheritance; values are passed explicitly, chapter 8 |
| `interface` as a parameter type | `interface` as a generic constraint | Requirements, not storage, chapter 9 |
| `readonly T[]` | `T[]` | Arrays are always immutable; build with `MutableList` and `freeze()` |
| `Promise<T>` return annotation | The eventual type, `Async<T>` for a pending value | Chapter 18 |
| Free-form `.d.ts` for npm packages | A typed contract for the exports you call | Chapter 26 |

## Not supported

The compiler recognizes these and rejects them with a clear diagnostic, so you'll find out immediately:

`var` in application code (the GPU profile has its own `var`), `eval`, `null`, `===`, `!==`, the ternary operator,
tuple types, `try`/`catch`, inline structural unions, `readonly` arrays, default parameters, general object types and
dynamic types such as `any`.

Inline structural unions have a narrow replacement: nominal `A | B` sugar over two to eight records. For anything
else, declare an enum.

**Check:** default parameters. Static template parameters have defaults (`static Buffer: int = 1`); confirm the
unsupported item is ordinary runtime parameter defaults, and say so.

## New

These have no TypeScript equivalent.

| Feature | What it gives you | Chapter |
| --- | --- | --- |
| `record` and `with` | Immutable, nominal values with copy-and-update | 4 |
| `MutableList`, `MutableArray`, `freeze()` | Local, explicit mutation that produces immutable arrays | 4 |
| `record table` | Columnar typed tables with keys, `where`, `select`, `summarize`, `groupBy` | 5 |
| Payload `enum` and exhaustive `match` | Alternatives with per-case data, checked coverage | 6 |
| `Option<T>` | Explicit absence | 7 |
| `T ! E`, `ok`, `err`, postfix `?` | Typed failure and one-character propagation | 7 |
| The pipe operator, `value \|> F` | Another spelling of `F(value)` | 8 |
| `flow` | Declared, compiler-checked state machines with typed outcomes | 20 |
| `batch` | Pure, order-preserving maps the backend may parallelize | 21 |
| `static` type parameters | Generics over compile-time values | 24 |
| Construction templates and `instantiate` | Typed artifacts built by the toolchain | 24 |
| `static` expressions | Ordinary calls evaluated by the compiler | 25 |
| `layout`, `stream`, `bind` | Typed, compiler-checked layout and slot binding | 15 |
| `state` and `on` in components | Per-instance state with `with`-based transitions | 14 |
| `using` CLR namespaces | Direct calls into .NET assemblies | 27 |
| Cross-runtime package contracts | Generated Node guests and .NET workers | 28 |
| Profiles (`TextDocuments`, GPU) | The same language for documents and shaders | 29–30 |

## Migrating an existing project

You don't have to move a project at once. Copeland and `tsc` can own different files in the same workspace
(chapter 2), and the
[incremental migration guide](https://github.com/yuechen-li-dev/Copeland/blob/a48991b7f8e7fd9b84a27b7a46b3bd24b2a871ad/docs/Copeland/authoring/incremental-migration.md)
moves one public operation at a time behind a Node facade that can route calls to either implementation.
