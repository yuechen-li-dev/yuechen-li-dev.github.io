# The Copeland TS Book

> Draft manuscript. Code blocks are inserted from the published chapter sources by `tools/assemble.py` and are
> identical to the tested examples. Prose is a first draft for refinement. **Check:** marks a claim to verify;
> **TODO:** marks missing material.

## Preface: why Copeland TS

If you write TypeScript, you already know most of Copeland's syntax. You know `function`, `const`, `let`, type
annotations, generics, `import` and `export`, template strings, `async` and `await`. Copeland keeps all of that.

What Copeland changes is the thing underneath. TypeScript describes JavaScript: a runtime where every object is a
mutable bag of properties, where `null` and `undefined` can stand in for anything, where any function might throw
anything, and where two unrelated shapes are the same type if their fields line up. TypeScript's type system is
remarkable at describing that runtime. It can't change it.

Copeland TS is a TypeScript-family language that replaces that runtime model. It keeps TypeScript's syntax and
replaces JavaScript's semantics with a value model that was designed, not inherited.

- **Values don't change behind your back.** Records are immutable and nominal. `task with { priority: 5 }` makes a
  new task and keeps the old one, so an undo entry, a test fixture or a previous screen state stays exactly what it
  was.
- **Absence and failure are part of the type.** There is no ambient `null` or `undefined`. A value that might be
  missing is an `Option`. An operation that can fail returns `T ! E`, and its signature says so. A postfix `?` passes
  the error up in one character.
- **Alternatives are real types.** A payload enum gives each case its own data, and `match` checks that every case
  is handled. Add a case and the compiler lists every function that needs a decision.
- **State machines are declarations.** A `flow` names its states, events and transitions, and the compiler checks
  them. A late reply to a finished request has nowhere to go.
- **Some of the program runs at build time.** `static` evaluates an ordinary call during compilation and embeds the
  result. Templates take static arguments and specialize code for them.
- **Independent work is a language construct.** `batch` maps an array with a body the compiler checks for purity,
  so a backend is free to run it in parallel.
- **One source, two runtimes.** The same module compiles to JavaScript for Node and the browser, and to C# for
  .NET, with the same results. npm packages and NuGet packages are both first-class, and Copeland can generate the
  bridge when a call crosses from one runtime to the other.

None of these ideas is new on its own. Rust, C#, F#, Elm and Kotlin each have several of them. What Copeland does is
put them in a syntax TypeScript developers can read on the first day, and make them work on the two runtimes most
application code already targets.

### Who this book is for

This book is for developers who write JavaScript or TypeScript and know how to run a Node program. You don't need
to know C#, Rust or functional programming. When an idea comes from another language, the book says where it comes
from and shows the TypeScript you would write today first.

### How the book is organized

- **Part I, Getting started**, compiles a program and runs it on Node, then sets up an editor that shares a
  repository with ordinary TypeScript.
- **Part II, The language**, builds a small task queue: values and functions, immutable records, typed tables,
  payload enums, `Option` and `Result`, classes, type requirements, and modules tested on both runtimes.
- **Part III, Build a UI**, follows one interactive article panel from its first render to a published page.
  Copeland owns the part of the UI that has bugs: which events are legal, which response is current, which input is
  valid. The browser host only draws.
- **Part IV, Concurrency**, waits for results with `async`, ignores stale responses, models a request with `flow`,
  and maps independent items with `batch`.
- **Part V, Ship the UI**, tests and publishes the panel.
- **Part VI, Programs that run at build time**, covers generics with static parameters, construction templates and
  `static`.
- **Part VII, Two ecosystems**, uses npm and NuGet packages, including calls that cross between Node and .NET.
- **Part VIII, Beyond applications**, shows that the same language writes documents (this book is one) and GPU
  shaders.
- **Appendix A** maps TypeScript to Copeland feature by feature.

Every program in the book has its expected output beside it. Build it, run it, then try the change each chapter
suggests. Most of those changes are designed to produce a compiler error, because seeing what the compiler catches
is the fastest way to learn what it guarantees.

## A ten-minute tour

This tour shows the ideas from the preface in a few lines each, using the task queue the book builds. Each fragment
comes from a later chapter, where it appears as part of a complete program. Don't type these in yet; read them to see
where the book is going.

**A record, and an update that keeps the original.** A `record` is a named, immutable type. `with` builds a new
value with one field replaced. Nothing that held the old task sees a change.

```ts
record Task {
    title: string;
    priority: int;
}

function Promote(task: Task): Task {
    return task with { priority: task.priority + 1 };
}
```

Notice `int`. Copeland has real integers alongside the double-precision `number`, and `5 / 2` on two `int`s is `2`.

**A choice, with data on each case, and a match the compiler checks.**

```ts
enum TaskStatus {
    Queued,
    Blocked(reason: string),
    Complete(result: string),
}

function Describe(status: TaskStatus): string {
    return match status {
        Queued => "Queued",
        Blocked(reason) => "Blocked: " + reason,
        Complete(result) => "Complete: " + result,
    };
}
```

Add a `Cancelled` case and every `match` on `TaskStatus` stops compiling until it says what cancellation means.

**Failure in the signature.** `string ! NameError` reads "a string on success, or a `NameError` on failure". The
`?` after a call returns the error to this function's caller immediately, or continues with the value.

```ts
function ValidateName(name: string): string ! NameError {
    if (name == "") {
        return err(NameError.EmptyName);
    }
    return ok(name);
}

function QueueLabel(name: string): string ! NameError {
    return ok("Queued: " + ValidateName(name)?);
}
```

**A typed table, queried like LINQ.**

```ts
function ReadyWithin(limit: int): TaskLine[] {
    return Tasks.rows().where(Fits(limit)).select(ToLine);
}
```

The table's columns, key and types are declared once. Duplicate keys are a compile error.

**Work done by the compiler.** `static` before an ordinary call runs it during the build. The output contains the
computed array, not the loop that built it.

```ts
const slots: int[] = static BuildSlots(24, 8);
```

**Independent work the runtime may parallelize.** The compiler checks that the body is pure. On .NET, an array of
128 items or more runs through `Parallel.For`, from the same source.

```ts
return batch estimates as estimate {
    const score: Score = {
        estimate: estimate,
        fits: estimate > 0 && estimate <= available,
    };
    return score;
};
```

**A request lifecycle the compiler checks.**

```ts
state Loading {
    on Received(id, title) when id == board.requestId -> Ready {
        board.title = title;
    };
}
```

**Two runtimes, one program.**

```console
tscl build --standalone . --target node --result obj/node.json
node dist/main.js

tscl build --standalone . --target clr --result obj/clr.json
dotnet dist/clr/app.dll
```

Both print the same output. The book's tests check that they do.

**Check:** the tour fragments are excerpts of tested programs, slightly reduced (`QueueLabel` here takes a name
instead of a `QueueAction`). Compile a version of each before publication.
