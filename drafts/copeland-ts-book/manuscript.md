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

# Part I: Getting started

## 1. Your first program

A Copeland program starts the way a TypeScript program does: a function with a typed return value. The difference
you'll notice first is what the compiler does with it. It checks the program against Copeland's rules, then emits a
JavaScript module you run with Node or a .NET application you run with `dotnet`. In this chapter you'll build for
Node. In chapter 10 you'll build the same source for .NET.

Install the Copeland CLI from the [preview feed](/copeland-ts/installation/) and make sure Node is on your PATH.

### Write the source

In an empty directory, save this as `src/Hello.ts`. The exported `Main` function is the entry point, and its return
annotation says the program produces text.

<!-- site language: copeland -->
```ts
export function Main(): string {
    return "Hello, Copeland!";
}
```

### Declare the project

A Copeland project has three small files. Each one has one job.

`Book.csproj` gives the directory a .NET project identity. Copeland uses it to decide which files it owns, and the
.NET target builds from it later.

```xml
<Project Sdk="Microsoft.NET.Sdk" />
```

`tsconfig.tsx` says which files belong to Copeland and which backends exist. It's a typed TSX file, not JSON: your
editor checks it like code. This one declares two targets, `node` and `clr`, for JavaScript and C#.

```tsx
import { defineTypeScriptWorkspace } from "copeland/workspace";

export default defineTypeScriptWorkspace({
    ownership: "partial",
    tscl: {
        project: "./Book.csproj",
        include: ["src/**"],
        targets: {
            node: { backend: "javascript", runtime: "node" },
            clr: { backend: "csharp", runtime: "ryujit", targetFramework: "net10.0" },
        },
    },
});
```

`manifest.tsx` is the package manifest. Both targets use the same entry file and write to their own output path.

```tsx
import { define } from "tspack/manifest";

export default define(
    <Workspace name="book" runtime="nodejs">
        <Package name="book" version="1.0.0" kind="app">
            <Targets rows={[
                { name: "node", export: ".", entry: "src/Hello.ts", runtime: "dist/main.js", deps: [], peers: [] },
                { name: "clr", export: "./clr", entry: "src/Hello.ts", runtime: "dist/clr/app.dll", deps: [], peers: [] },
            ]} />
        </Package>
    </Workspace>,
);
```

**TODO:** once `tscl new` (or a `dotnet new` template) exists, replace this section with one command and show the
three files as its output. Three hand-written files for hello world is the first impression the book gives; see
audit item P2.

### Build and run

Run these commands from the directory that contains the three project files.

```console
tscl build --standalone . --target node --result obj/build.json
node dist/main.js
```

<!-- site language: output -->
```text
Hello, Copeland!
```

The launcher calls `Main` and prints what it returns.

### Let the compiler say no

Change the greeting, build and run again. Then change the return value to the integer `42` and build. The build
fails, and `obj/build.json` reports that an `int` isn't a `string`. In TypeScript you'd get the same error from
`tsc`. The difference is that in Copeland the check is the compiler's, not a separate pass, and there's no `any` to
opt out of it. **Check:** whether `as` type assertions are rejected too; if so, say so here.

Next, set up your editor. Then start the task queue in [Values and functions](#3-values-and-functions).

## 2. Set up your editor

Copeland files and ordinary TypeScript files can live in the same repository, even in the same folder, and both can
end in `.ts`. That matters for adoption: you can move one module of an existing TypeScript project to Copeland and
leave the rest on `tsc`. The workspace file decides which checker owns each file, and the VS Code extension routes
every file to the right language server.

In this chapter you'll set up that split deliberately and confirm it by putting one type error in each kind of file.

### Install matching preview tools

Install the .NET 10 SDK, Node.js, VS Code 1.99 or newer, and the matching Copeland compiler and VSIX. The editor
extension uses the separately installed compiler. Follow the [installation guide](/copeland-ts/installation/) to get
the preview artifacts.

Run these checks in the terminal you'll use for the book. `dotnet` should select a 10.x SDK, and the compiler and
language server should report the preview version you installed. The extension version is on the Copeland TS card
in VS Code's Extensions view.

```console
dotnet --version
node --version
tscl --version
tscl language-server --version
```

### Set up a mixed workspace

Create an empty folder called `editor-check` with this `EditorCheck.csproj`:

```xml
<Project Sdk="Microsoft.NET.Sdk" />
```

Save this workspace as `tsconfig.tsx`. Files under `src/` belong to Copeland's checker, `tscl`. Files under
`legacy/` belong to ordinary TypeScript's checker, `tsc`. The patterns don't overlap, so every file has exactly one
owner.

```tsx
import { defineTypeScriptWorkspace } from "copeland/workspace";

export default defineTypeScriptWorkspace({
    ownership: "partial",
    tscl: { project: "./EditorCheck.csproj", include: ["src/**"] },
    tsc: { include: ["legacy/**"], compilerOptions: { strict: true } },
});
```

Save this minimal manifest as `manifest.tsx`. It gives the language server the project's package context.

```tsx
import { define } from "tspack/manifest";

export default define(
    <Workspace name="editor-check" runtime="nodejs">
        <Package name="editor-check" version="1.0.0" kind="app" />
    </Workspace>,
);
```

Put this Copeland code in `src/Main.ts`. The return value is deliberately wrong.

<!-- site language: copeland-fragment -->
```ts
export record Label {
    text: string;
}

export function Greeting(): Label {
    return { text: 42 };
}
```

Put an ordinary TypeScript error in `legacy/Check.ts`:

```ts
export const greeting: string = 42;
```

Open the folder with `code .`. The extension generates its ownership map when the folder opens. To run that step
yourself, use **Copeland: Workspace Sync** from the Command Palette, or run:

```console
tscl workspace sync
tscl workspace owner src/Main.ts
tscl workspace owner legacy/Check.ts
```

### Read the two diagnostics

Open `src/Main.ts`. The status item reads **Copeland TS: tscl**, and the Problems view shows a `tscl` diagnostic
saying `Label.text` expects a string. The `record` declaration itself is fine: it's Copeland syntax, and the Copeland
server understands it. Now open `legacy/Check.ts`. The status item reads **TypeScript: tsc**, and the error comes
from the built-in TypeScript language service.

Replace both `42`s with `"Hello"` and save. Both diagnostics disappear.

The habit to take away: when a file shows errors you don't expect, check its owner first, then read the error from
the checker that owns it.

### Troubleshoot the editor route

- If the extension can't find the compiler, check PATH in the environment that launched VS Code. The extension can
  also use the workspace's .NET tool manifest, or an explicit path in `copeland.tsclPath`.
- If a file has the wrong owner, check the patterns in `tsconfig.tsx` and run `tscl workspace sync` again. The map
  is written to `obj/copeland/workspace/editor-ownership.generated.json` and regenerated from the workspace file.
- If a terminal check or formatter selects files by path, point it at the TypeScript partition. After a sync,
  `tsc -p obj/copeland/workspace/tsconfig.generated.json --noEmit` checks only the ordinary TypeScript files.

The [VS Code guide](https://github.com/yuechen-li-dev/Copeland/blob/e1a2773c830a1dbc2e68c7e06a7c32d13b593124/docs/Copeland/vscode.md)
lists the extension's commands and the order in which it looks for a compiler.

# Part II: The language

The chapters in this part build a small task queue. Each one starts with the TypeScript you'd write today, then
shows the Copeland version and what it guarantees that the TypeScript version can't. Every program replaces
`src/Hello.ts` in the project from [Your first program](#1-your-first-program), so you can build and run each one the
same way.

## 3. Values and functions

You have five minutes left and a task that takes two. Can you schedule it today? The rule is small: a task fits when
its estimate is positive and no greater than the time available. An exact fit counts. With zero minutes left,
every positive-duration task waits.

Small rules like this are where most bugs live. In this chapter Copeland gives the rule two things TypeScript
can't: a type that means *whole minutes*, and conditions that must be real booleans.

### The TypeScript version

In TypeScript both quantities are `number`. The comparisons express the rule and the ternary picks the label.

<!-- site language: typescript -->
```ts
function fitsToday(available: number, estimate: number): boolean {
    return estimate > 0 && estimate <= available;
}

function queueLabel(available: number, estimate: number): string {
    return fitsToday(available, estimate) ? "schedule today" : "defer";
}

console.log("Under budget: " + queueLabel(5, 2));
console.log("Exact fit: " + queueLabel(5, 5));
console.log("Over budget: " + queueLabel(5, 6));
console.log("No time left: " + queueLabel(0, 2));
console.log("Zero estimate: " + queueLabel(5, 0));
console.log("Whole two-minute slots: " + Math.floor(5 / 2));
console.log("Fractional ratio: " + (5 / 2));
```

<!-- site language: output -->
```text
Under budget: schedule today
Exact fit: schedule today
Over budget: defer
No time left: defer
Zero estimate: defer
Whole two-minute slots: 2
Fractional ratio: 2.5
```

Two things in that program are quietly doing extra work. `number` is a double, so the slot count needs
`Math.floor` to stay whole. And nothing stops a caller from passing `2.5` minutes, or from writing `if (estimate)`
and treating zero as false and `-3` as true.

### The Copeland version

Copeland has `int`, a signed 32-bit integer, alongside `number`, its double-precision float. An unannotated literal
like `5` is an `int`; a literal like `5.0` is a float. The rule takes whole minutes, so it says so.

<!-- site language: copeland -->
```ts
function FitsToday(available: int, estimate: int): boolean {
    return estimate > 0 && estimate <= available;
}

function QueueLabel(available: int, estimate: int): string {
    return if FitsToday(available, estimate) {
        "schedule today"
    } else {
        "defer"
    };
}

export function Main(): string {
    const available = 5;
    const estimate: int = 2;
    const fullSlots: int = available / estimate;
    const fractionalRatio: number = 5.0 / 2.0;

    return String.Join([
        "Under budget: " + QueueLabel(available, estimate),
        "Exact fit: " + QueueLabel(available, available),
        "Over budget: " + QueueLabel(available, 6),
        "No time left: " + QueueLabel(0, estimate),
        "Zero estimate: " + QueueLabel(available, 0),
        `Whole two-minute slots: ${fullSlots}`,
        `Fractional ratio: ${fractionalRatio}`,
    ], String.FromCode(10));
}
```

<!-- site language: output -->
```text
Under budget: schedule today
Exact fit: schedule today
Over budget: defer
No time left: defer
Zero estimate: defer
Whole two-minute slots: 2
Fractional ratio: 2.5
```

Read the program for three differences.

- **Division follows the operand types.** Two `int`s divide as integers and truncate toward zero, so `available /
  estimate` counts whole slots without `Math.floor`. Two floats keep the fraction. Integer division by zero fails,
  so a function that accepts divisors from callers should check first. The
  [numeric policy](https://github.com/yuechen-li-dev/Copeland/blob/2490894430af407b9ebefcf648a12008d9c8ba16/docs/Copeland/language/typescript-instinct-m26.md#numeric-and-mutation-policy)
  covers range, rounding and overflow.
- **Conditions are booleans.** There is no truthiness. `if (estimate)` is a type error, so the rule has to say what
  it means: positive, and within the time available.
- **`if` is an expression.** `QueueLabel` returns an `if` whose branches each produce a string. The last expression
  in a branch is its value. Copeland has no ternary operator because it doesn't need one.

You'll also notice the function names are PascalCase. That's the book's convention for operations a module exposes,
because the same functions become .NET methods on the CLR target. **Check:** convention or requirement?

### Try the boundaries

Change the fit comparison to strict less-than and rebuild. The exact-fit line changes to `defer` while the
under-budget line stays the same. Restore it, then pass `2.5` as the estimate and read the diagnostic in
`obj/build.json`. A quoted `"2"` fails the same check. If the scheduler should accept fractional minutes, that's a
decision for the function's signature, not something a caller can slip past it.

## 4. Records and collections

A task has a title and a priority. Imagine a list of tasks on screen when a user promotes one. The view needs the
new priority. An undo action, a test, or another part of the screen may still need the old one. Whether both
versions can exist depends on how you represent the task.

This chapter shows the most important difference between Copeland and TypeScript: values don't change after they're
made.

### The TypeScript version

A `type` alias names the shape of an object. Watch the two names for the original task: `task` allows writes, and
`oldView` is read-only through its type. Both point at the same object.

<!-- site language: typescript -->
```ts
type Task = {
    title: string;
    priority: number;
};

function promote(task: Readonly<Task>): Task {
    return { ...task, priority: task.priority + 1 };
}

const task: Task = { title: "Write tests", priority: 4 };
const oldView: Readonly<Task> = task;
const promoted = promote(task);

console.log("After spread, original: " + oldView.priority + ", copy: " + promoted.priority);

task.priority = 5;
console.log("After mutation, old view: " + oldView.priority);
```

<!-- site language: output -->
```text
After spread, original: 4, copy: 5
After mutation, old view: 5
```

The spread made a copy, so the original kept priority 4. Then the assignment changed the original object itself,
and `oldView`, which was promised to be read-only, now reads 5. `Readonly<T>` checks writes through one name. It
says nothing about other names for the same object. That's the bug behind a stale undo entry or a test fixture that
another test modified.

### Records are immutable and nominal

A Copeland `record` names a fixed set of fields and is a type of its own. A `Task` and a separately declared
`DraftTask` are different types even with identical fields: Copeland types are *nominal*, not structural.

Fields are fixed once the record is built. To promote a task, write `task with { priority: ... }`. The compiler
checks that the field exists and that the new value is an `int`, and the expression produces a new `Task`. The old
one is untouched. There is no second name through which it can change, because nothing can change it.

The design borrows from two places. A Rust `struct` gives named, typed fields, but allows in-place updates through a
mutable binding. C#'s `readonly record struct` gives immutability and the `with` expression Copeland reuses:

```csharp
var original = new QueueTask("Write tests", 4);
var promoted = original with { Priority = original.Priority + 1 };
System.Console.WriteLine($"{original.Priority} / {promoted.Priority}");

readonly record struct QueueTask(string Title, int Priority);
```

That prints `4 / 5`. Copeland makes the C# behavior the default and applies it identically on Node and .NET.

### Keep the queue before and after a promotion

This program builds two queues, before and after a promotion, and lists the urgent titles in each.

<!-- site language: copeland -->
```ts
record Task {
    title: string;
    priority: int;
}

function Promote(task: Task): Task {
    return task with { priority: task.priority + 1 };
}

function UrgentTitles(tasks: Task[]): string[] {
    const titles = MutableList<string>();
    for (const task of tasks) {
        if (task.priority >= 5) {
            titles.append(task.title);
        }
    }

    return titles.freeze();
}

function DescribeUrgent(tasks: Task[]): string {
    const titles: string[] = UrgentTitles(tasks);
    if (titles.length == 0) {
        return "none";
    }

    return String.Join(titles, ", ");
}

export function Main(): string {
    const original: Task = { title: "Write tests", priority: 4 };
    const other: Task = { title: "Publish guide", priority: 2 };
    const before: Task[] = [original, other];
    const promoted: Task = Promote(original);
    const after: Task[] = [promoted, other];
    const originalPriority: int = before[0].priority;
    const promotedPriority: int = after[0].priority;

    return String.Join([
        `Original priority: ${originalPriority}`,
        `Promoted priority: ${promotedPriority}`,
        "Urgent before: " + DescribeUrgent(before),
        "Urgent after: " + DescribeUrgent(after),
    ], String.FromCode(10));
}
```

<!-- site language: output -->
```text
Original priority: 4
Promoted priority: 5
Urgent before: none
Urgent after: Write tests
```

Both queues share `other` unchanged. `with` treats untouched fields the same way: they carry the same values into
the new record. Because nothing can mutate them, sharing is always safe, and the runtime never has to copy
defensively. To change a nested record, build its replacement with `with`, then use it in the outer `with`.

Now try to mutate the task directly. Replace the body of `Promote` with these lines:

```text
task.priority = task.priority + 1;
return task;
```

The compiler rejects the assignment, even if you first put the task in a `let` variable. A `let` lets you rebind a
name to a different value; it never lets you change a value.

### Build arrays with a mutable list

`Task[]` is an ordered, immutable array. You can read its `length`, index it with an `int` (bounds are checked), and
walk it with `for...of`.

When you discover elements as you go, build them in a `MutableList` and call `freeze()`. `freeze()` copies the
current contents into an immutable array. The builder stays usable, so each snapshot is independent.

<!-- site language: copeland -->
```ts
export function Main(): string {
    const titles = MutableList<string>();
    titles.append("Write tests");
    const before: string[] = titles.freeze();

    titles.append("Publish guide");
    const after: string[] = titles.freeze();

    return String.Join([
        "First snapshot: " + String.Join(before, ", "),
        "Second snapshot: " + String.Join(after, ", "),
    ], String.FromCode(10));
}
```

<!-- site language: output -->
```text
First snapshot: Write tests
Second snapshot: Write tests, Publish guide
```

This is the general pattern for mutation in Copeland: it's allowed, it's local, and it's explicit. Use an array
literal when you have the elements, a `MutableList` when you discover them, and a `MutableArray` when you know the
length and need indexed writes. Callers only ever see frozen arrays they can keep. See the
[runtime arrays reference](https://github.com/yuechen-li-dev/Copeland/blob/2490894430af407b9ebefcf648a12008d9c8ba16/docs/Copeland/language/copeland-ts-runtime-arrays.md).

## 5. Record tables and queries

Applications are full of small fixed datasets: a list of plans, a set of feature flags, a menu, a seed queue. In
TypeScript they're arrays of object literals, and nothing checks that IDs are unique or that every row has every
field. A Copeland `record table` declares the schema once, enforces a key, and gives you typed queries.

### A table stores columns

Here's the queue written as columns. All the IDs are together, all the titles together, and one position across the
columns is one task.

<!-- site language: copeland-fragment -->
```ts
record table Tasks {
    key id: int = [10, 20, 30, 40];
    title: string = ["Triage inbox", "Draft the guide", "Check links", "Review a patch"];
    minutes: int = [15, 45, 10, 20];
    ready: boolean = [true, true, false, true];
}
```

`Tasks.rows()` reads those columns as a sequence of typed rows without copying them into an array of objects. You can
also write the initializer one task per line, as below; the compiler organizes it into the same columns. Either way,
`key id: int` says IDs identify rows and must be unique.

### Filter, project and summarize

If you know `filter` and `map`, the query reads naturally. Copeland uses LINQ's names: `where` keeps rows that pass a
predicate, in order; `select` turns rows into the values you want; `summarize` reduces them to a typed record.

<!-- site language: copeland -->
```ts
record table Tasks {
    key id: int;
    title: string;
    minutes: int;
    ready: boolean;
} = [
    { id: 10, title: "Triage inbox", minutes: 15, ready: true },
    { id: 20, title: "Draft the guide", minutes: 45, ready: true },
    { id: 30, title: "Check links", minutes: 10, ready: false },
    { id: 40, title: "Review a patch", minutes: 20, ready: true },
];

record TaskLine {
    title: string;
    minutes: int;
}

record TaskTotals {
    tasks: int;
    minutes: int;
}

function Fits(limit: int): (task: Tasks.Row) => boolean {
    return capture { limit } (task: Tasks.Row) => task.ready && task.minutes <= limit;
}

function ToLine(task: Tasks.Row): TaskLine {
    return { title: task.title, minutes: task.minutes };
}

function ReadyWithin(limit: int): TaskLine[] {
    return Tasks.rows().where(Fits(limit)).select(ToLine);
}

function TotalsWithin(limit: int): TaskTotals {
    return Tasks.rows().where(Fits(limit)).summarize<TaskTotals>(task => ({
        tasks: count(),
        minutes: sum(task.minutes),
    }));
}

export function Main(): string {
    const limit: int = 30;
    const lines = MutableList<string>();
    for (const task of ReadyWithin(limit)) {
        lines.append(`${task.title} (${task.minutes} min)`);
    }
    const totals: TaskTotals = TotalsWithin(limit);
    const label: string = if totals.tasks == 1 { "task" } else { "tasks" };
    lines.append(`${totals.tasks} ${label}, ${totals.minutes} min total`);
    return String.Join(lines.freeze(), String.FromCode(10));
}
```

<!-- site language: output -->
```text
Triage inbox (15 min)
Review a patch (20 min)
2 tasks, 35 min total
```

A few things to notice:

- `Tasks.Row` is the row type that belongs to `Tasks`. `ToLine` projects two of its fields into an ordinary record,
  and the query materializes a plain `TaskLine[]`.
- `Fits` returns a predicate that captures `limit` explicitly with `capture { limit }`. A closure that outlives the
  function that made it names what it keeps, so you can see at the definition what it depends on. **Check:** state
  the exact rule for when `capture` is required (the `summarize` lambda and `batch` body read outer values without it).
- `summarize` ends with a named result. Inside it, `count()` and `sum(task.minutes)` aggregate the surviving rows.
  For zero rows, both are zero.

The rule checks each task independently, which is why the total can exceed the limit. Choosing a *set* of tasks
within a total budget is a different rule, one that tracks remaining time as it picks.

### Try it

Set `limit` to 14. The output becomes `0 tasks, 0 min total`. Mark **Check links** ready; it should be the only row.
Give it ID 10 and the compiler reports the duplicate key before anything runs.

For one total per category, `groupBy` followed by `summarize` produces an array of typed summary records. See the
[table authoring guide](https://github.com/yuechen-li-dev/Copeland/blob/e1a2773c830a1dbc2e68c7e06a7c32d13b593124/docs/Copeland/language/copeland-ts-table-authoring.md)
and the [summaries reference](https://github.com/yuechen-li-dev/Copeland/blob/e1a2773c830a1dbc2e68c7e06a7c32d13b593124/docs/Copeland/language/copeland-ts-table-summaries.md).

**TODO:** a `groupBy` example belongs in this chapter, not only in the reference. A per-category total for the queue
would do.

## 6. Payload enums and match

A queued task is ready to start. A blocked task has a reason. A completed task has a result. That's a choice among
cases where each case carries different data. A record can't express it well, because a record puts the same fields
on every value. A payload enum can.

This is the feature most TypeScript developers miss first once they've used it. It replaces the `kind` field
pattern, and it makes the compiler responsible for finding every place a new case needs handling.

### Each case brings its own data

Read the declaration as a contract. `Queued` is complete on its own. `Blocked` needs a reason. `Complete` needs a
result string that means something else entirely. Picking a case and supplying its data happen together:
`TaskStatus.Blocked("waiting for review")`.

<!-- site language: copeland -->
```ts
enum TaskStatus {
    Queued,
    Blocked(reason: string),
    Complete(result: string),
}

function DescribeWithMatch(status: TaskStatus): string {
    return match status {
        Queued => "Queued",
        Blocked(reason) => "Blocked: " + reason,
        Complete(result) => "Complete: " + result,
    };
}

function DescribeWithSwitch(status: TaskStatus): string {
    return switch status {
        case Queued => "Queued",
        case Blocked(reason) => "Blocked: " + reason,
        case Complete(result) => "Complete: " + result,
    };
}

export function Main(): string {
    const status: TaskStatus = TaskStatus.Blocked("waiting for review");
    return DescribeWithMatch(status) + " / " + DescribeWithSwitch(status);
}
```

<!-- site language: output -->
```text
Blocked: waiting for review / Blocked: waiting for review
```

In `Blocked(reason)`, the pattern checks the case and binds its data in one step. `reason` exists only in that arm,
so there's no way to read a reason from a task that doesn't have one.

### match and switch are the same construct

The two functions above do exactly the same work. `match` and `switch` are interchangeable spellings: both evaluate
the subject once, pick one arm, bind its payload and check that every case is covered. The `case` prefix is optional
with either. Use `match` when you're taking a value apart and `switch` when you're dispatching events; that's a
convention, not a rule.

If you know TypeScript's `switch`, note what's gone: there are no colon labels, no fall-through, and no `break`. An
arm runs and the construct finishes.

### Let the compiler find every reader

Add a `Cancelled` case to the enum and build before changing anything else. The build fails, and `obj/build.json`
names both description functions. In a real codebase that list might include a renderer, a scheduler and a report,
and each needs its own answer for what cancellation means. The compiler has produced your to-do list.

TypeScript can get close with a discriminated union and a `never` check in every `default` branch, as
[Model a loading screen](#12-model-a-loading-screen) shows. In Copeland it's the language, not a discipline you have
to remember in every switch. The pairing of payload enums and exhaustive match comes from Rust.

## 7. Absence and failure

On a quiet day there may be no tasks to show. When a user submits an empty task name, the queue should say what to
fix. Those are different outcomes. If both came back as the same missing value, the caller would have to guess
whether to show an empty state or an error.

Copeland gives them different types. `Option` answers *is there a value?* A Result answers *did it work, and if not,
why?* Both are visible in the signature, which is the point.

### The TypeScript version

`find` returns `undefined` when nothing matches. Validation throws an `Error`, caught where the program can show a
message.

<!-- site language: typescript -->
```ts
function firstTask(tasks: readonly string[]): string | undefined {
    return tasks.find(() => true);
}

function validateName(name: string): string {
    if (name === "") {
        throw new Error("a task needs a name");
    }
    return name;
}

function queueLabel(name: string): string {
    return "Queued: " + validateName(name);
}

function describeRequest(name: string): string {
    try {
        return queueLabel(name);
    } catch (error: unknown) {
        if (error instanceof Error) {
            return "Rejected: " + error.message;
        }
        throw error;
    }
}

console.log(firstTask([]) ?? "No tasks");
console.log(firstTask(["Write the docs"]) ?? "No tasks");
console.log(describeRequest("Write the docs"));
console.log(describeRequest(""));
```

<!-- site language: output -->
```text
No tasks
Write the docs
Queued: Write the docs
Rejected: a task needs a name
```

Look at the signatures. `validateName` and `queueLabel` both say they return `string`. Neither says it can throw;
you learn that from documentation or by reading the body. The `catch` variable is `unknown` because JavaScript lets
you throw anything. You *can* put failure in a TypeScript return type with a discriminated union, but nothing
encourages it and the standard library doesn't do it.

### Absence is an Option

Copeland has no ambient `null` or `undefined`. A function that returns `string` returns a string. A function that
might not have one returns `Option<string>`, which is exactly one of two cases: `Some(value)` or `None`.

<!-- site language: copeland -->
```ts
function FirstTask(tasks: string[]): Option<string> {
    if (tasks.length == 0) {
        return None;
    }
    return Some(tasks[0]);
}

function DisplayTask(task: Option<string>): string {
    return match task {
        Some(name) => name,
        None => "No tasks",
    };
}

export function Main(): string {
    const empty: string[] = [];
    const tasks: string[] = ["Write the docs"];
    const first: Option<string> = FirstTask(tasks);
    const fallback: string = FirstTask(empty) ?? "No tasks";

    return String.Join([
        DisplayTask(FirstTask(empty)),
        DisplayTask(first),
        fallback,
    ], String.FromCode(10));
}
```

<!-- site language: output -->
```text
No tasks
Write the docs
No tasks
```

Matching opens the Option. In the `Some(name)` arm, `name` is an ordinary string, available only there. When all you
need is a default, `??` says it directly, and it only uses the fallback for `None`; `Some("")` still wins.

Optional record fields use the same model: `nickname?: string` is an `Option<string>`, and leaving it out supplies
`None`. See the [optional values reference](https://github.com/yuechen-li-dev/Copeland/blob/2490894430af407b9ebefcf648a12008d9c8ba16/docs/Copeland/language/copeland-ts-option.md)
for `?.` and the shorthand. When a JavaScript API uses `null` or `undefined` for absence, translate it into an
Option at the interop boundary, and the rest of your Copeland code never sees a sentinel.

### Failure is a Result

A Result has two cases: `ok(value)` and `err(error)`. Copeland writes the type `T ! E`, read "a T on success, or an E
on failure". The notation comes from Oct; Rust spells the same idea `Result<T, E>`.

```text
Result<T, E>                    Name for the two-case type
-> T ! E                        Oct return notation
function Work(): T ! E          Copeland function signature
```

A Result is an ordinary value. You can store it, pass it, return it or match on it.

### Handle the error, or let it travel

Give the queue an error enum so callers can tell an empty name from a reserved one. A request can also ask for a
preview, which never fails.

<!-- site language: copeland -->
```ts
enum NameError {
    EmptyName,
    ReservedName(name: string),
}

enum QueueAction {
    Add(name: string),
    Preview,
}

function ValidateName(name: string): string ! NameError {
    if (name == "") {
        return err(NameError.EmptyName);
    }
    if (name == "system") {
        return err(NameError.ReservedName(name));
    }
    return ok(name);
}

function QueueLabel(action: QueueAction): string ! NameError {
    return match action {
        case Add(name) => ok("Queued: " + ValidateName(name)?),
        case Preview => ok("Preview only"),
    };
}

function DescribeError(error: NameError): string {
    return match error {
        EmptyName => "a task needs a name",
        ReservedName(name) => name + " is reserved",
    };
}

function DescribeRequest(result: string ! NameError): string {
    return switch result {
        case ok(label) => label,
        case err(error) => "Rejected: " + DescribeError(error),
    };
}

export function Main(): string {
    const added: string ! NameError = QueueLabel(QueueAction.Add("Write the docs"));
    const emptyName: string ! NameError = QueueLabel(QueueAction.Add(""));
    const reservedName: string ! NameError = QueueLabel(QueueAction.Add("system"));
    const preview: string ! NameError = QueueLabel(QueueAction.Preview);

    return String.Join([
        DescribeRequest(added),
        DescribeRequest(emptyName),
        DescribeRequest(reservedName),
        DescribeRequest(preview),
    ], String.FromCode(10));
}
```

<!-- site language: output -->
```text
Queued: Write the docs
Rejected: a task needs a name
Rejected: system is reserved
Preview only
```

There are two places to follow the error.

- In `QueueLabel`, postfix `?` after `ValidateName(name)` either produces the name or returns the `err` from
  `QueueLabel` immediately. One character replaces a `try` block, and it's only allowed because `QueueLabel`'s own
  signature declares that it can fail with a `NameError`.
- In `DescribeRequest`, the switch is on the Result itself. The `ok` arm gets a string and the `err` arm gets a
  `NameError`. This is where the program decides how to present the failure, and once it does, the function returns
  a plain string.

### Choose what your caller needs to know

- Return an **Option** when absence is an expected answer. An empty queue has no first task, and that's not an
  error.
- Return a **Result** when the caller needs to know why something failed. Match where you can decide; use `?` where
  you can't.
- Use **both** when the two facts vary independently. A store lookup can return `ok(None)` (reached the store, no
  such task), `ok(Some(task))` (found it) or `err(error)` (store unavailable). The UI can show an empty state, the
  task, or a retry button, and the type tells it which.

Try adding a third error case for names over a length limit. The build points at `DescribeError`, which needs a new
arm. `QueueLabel` needs nothing: `?` already passes any `NameError` along.

## 8. Classes and immutable values

A record lets anyone construct it and anyone `with` it. That's right for plain data. Some values have rules: a time
budget can't go negative, and a reservation can't exceed what's left. A Copeland class is a record that owns its
rules. Only the class can construct it or update it, so every value that exists has passed its checks.

### The TypeScript version

A TypeScript class keeps the used minutes in a private field and updates it through `this`.

<!-- site language: typescript -->
```ts
class TimeBudget {
    private used = 0;

    constructor(readonly limit: number) {
        if (!Number.isInteger(limit) || limit < 0) {
            throw new RangeError("Invalid limit");
        }
    }

    remaining(): number {
        return this.limit - this.used;
    }

    reserve(minutes: number): void {
        if (!Number.isInteger(minutes) || minutes <= 0 || minutes > this.remaining()) {
            throw new RangeError("Invalid reservation");
        }
        this.used += minutes;
    }
}

const budget = new TimeBudget(30);
const saved = budget;
budget.reserve(20);
console.log(saved.remaining(), budget.remaining());
```

<!-- site language: output -->
```text
10 10
```

`saved` was taken before the reservation, and it changed anyway, because it's the same object. That's what you want
when everyone must see the latest state. It's not what you want when you're comparing two scheduling choices, or
keeping the budget from before a change.

### Construct a complete value, or an error

A Copeland class is an immutable, named type with a constructor and associated functions. There's no inheritance and
no `this`. `TimeBudget(30)` calls the constructor, and because the constructor returns `TimeBudget ! BudgetError`,
an invalid limit is a typed error rather than an exception.

<!-- site language: copeland -->
```ts
enum BudgetError {
    NegativeLimit,
    InvalidReservation,
    OverBudget,
}

class TimeBudget {
    limit: int;
    private used: int;

    constructor(limit: int): TimeBudget ! BudgetError {
        if (limit < 0) { return err(BudgetError.NegativeLimit); }
        return ok({ limit: limit, used: 0 });
    }

    remaining(value: TimeBudget): int {
        return value.limit - value.used;
    }

    reserve(value: TimeBudget, minutes: int): TimeBudget ! BudgetError {
        if (minutes <= 0) { return err(BudgetError.InvalidReservation); }
        if (minutes > TimeBudget.remaining(value)) {
            return err(BudgetError.OverBudget);
        }
        return ok(value with { used: value.used + minutes });
    }
}

function Describe(error: BudgetError): string {
    return match error {
        NegativeLimit => "The limit must be zero or more",
        InvalidReservation => "Reserve at least one minute",
        OverBudget => "Not enough time left",
    };
}

function Compare(): string ! BudgetError {
    const before: TimeBudget = TimeBudget(30)?;
    const after: TimeBudget = TimeBudget.reserve(before, 20)?;
    const original: int = TimeBudget.remaining(before);
    const updated: int = after |> TimeBudget.remaining;
    const later: string = match TimeBudget.reserve(after, 15) {
        ok(_) => "Reservation accepted",
        err(error) => Describe(error),
    };
    return ok(`${original} min before, ${updated} min after` + String.FromCode(10) + later);
}

export function Main(): string {
    return match Compare() {
        ok(message) => message,
        err(error) => Describe(error),
    };
}
```

<!-- site language: output -->
```text
30 min before, 10 min after
Not enough time left
```

### Pass the value explicitly

`TimeBudget.reserve(before, 20)` takes the budget as an ordinary argument, checks the request, and returns the next
budget built with `with`. `before` still has all 30 minutes. The pipe in `after |> TimeBudget.remaining` is another
way to write `TimeBudget.remaining(after)`.

Every function names every input, so a call like `TimeBudget.remaining(after)` says exactly which value it reads.
Copeland also checks the argument is a `TimeBudget`, not some other value with the same fields.

### Decide who can change the value

Outside the class, nobody can read `used`, build a budget literal, or apply `with` to a budget. The constructor and
`reserve` are the only ways in, so both can enforce the rules. Try setting the limit to −1: the constructor reports
"The limit must be zero or more". Try `with` on `before` from outside the class: the compiler rejects it. To support
lowering a limit, add an associated function that also checks what's already reserved.

See the [pure classes reference](https://github.com/yuechen-li-dev/Copeland/blob/e1a2773c830a1dbc2e68c7e06a7c32d13b593124/docs/Copeland/architecture/copeland-ts-pure-classes-cts-class-m1.md)
for the full rules.

## 9. Name types and express requirements

The queue can schedule tasks and reminders. A task has a title and an estimate; a reminder has a message and an
estimate. The scheduling rule only cares about the estimate. You want the two kinds of data to stay distinct types,
and one rule that works for both.

### The TypeScript version

TypeScript uses the interface directly as a parameter type, and any compatible object passes.

<!-- site language: typescript -->
```ts
type Minutes = number;

interface HasEstimate {
    estimate: Minutes;
}

function fitsToday(item: HasEstimate, available: Minutes): boolean {
    return item.estimate > 0 && item.estimate <= available;
}

function label(fits: boolean): string {
    return fits ? "schedule today" : "defer";
}

const task = { title: "Review patch", estimate: 4 };
const reminder = { message: "Check build", estimate: 7 };
const available: Minutes = 5;

console.log("Task: " + label(fitsToday(task, available)));
console.log("Reminder: " + label(fitsToday(reminder, available)));
```

<!-- site language: output -->
```text
Task: schedule today
Reminder: defer
```

### Aliases name, records identify

`type Minutes = int` gives `int` another name. It documents intent and shortens repeated types, but it has the same
identity as `int`, so `5` passes wherever `Minutes` is expected. When data needs an identity of its own, declare a
`record`, as `QueueTask` and `Reminder` do below.

### Interfaces are requirements, not storage

In Copeland an interface is a constraint on a type parameter. `FitsToday<T extends HasEstimate>` reads "for any
concrete type T that has a readable `estimate`". At each call, Copeland checks the concrete type and keeps it: the
function receives a real `QueueTask` or `Reminder`, not an anonymous shape. Records don't need an `implements`
clause, and extra fields are fine.

<!-- site language: copeland -->
```ts
type Minutes = int;

interface HasEstimate {
    estimate: Minutes;
}

record QueueTask {
    title: string;
    estimate: Minutes;
}

record Reminder {
    message: string;
    estimate: int;
}

function FitsToday<T extends HasEstimate>(item: T, available: Minutes): boolean {
    return item.estimate > 0 && item.estimate <= available;
}

function Label(fits: boolean): string {
    return if fits { "schedule today" } else { "defer" };
}

export function Main(): string {
    const task: QueueTask = { title: "Review patch", estimate: 4 };
    const reminder: Reminder = { message: "Check build", estimate: 7 };
    const available: Minutes = 5;

    return String.Join([
        "Task: " + Label(FitsToday(task, available)),
        "Reminder: " + Label(FitsToday(reminder, available)),
    ], String.FromCode(10));
}
```

<!-- site language: output -->
```text
Task: schedule today
Reminder: defer
```

Inside `FitsToday`, the constraint guarantees `item.estimate` and nothing else. Reading `item.title` would fail,
because `Reminder` has a message instead. You get structural flexibility exactly where you ask for it, at a generic
boundary, and nominal identity everywhere else. See the
[interface guide](https://github.com/yuechen-li-dev/Copeland/blob/101b5b3826f7fbf3f2f564036756bd8991d51b3b/docs/Copeland/authoring/copeland-typescript-guide.md#interfaces-are-constraints-not-storage-types).

Rename the reminder's field to `duration` and the call fails, because `Reminder` no longer meets the requirement.

## 10. Modules, targets and testing

This is the chapter where Copeland's biggest promise becomes concrete. You'll split the scheduling rule into its own
module, build the same source for Node and for .NET, and run one test that checks both.

### Choose what each module exports

Save the rule as `src/Tasks.ts`. `QueueLabel` is public; `FitsToday` is an implementation detail.

<!-- site language: copeland:Tasks.ts -->
```ts
function FitsToday(available: int, estimate: int): boolean {
    return estimate > 0 && estimate <= available;
}

export function QueueLabel(available: int, estimate: int): string {
    return if FitsToday(available, estimate) {
        "schedule today"
    } else {
        "defer"
    };
}
```

The entry module imports the public function and assembles the output.

<!-- site language: copeland -->
```ts
import { QueueLabel } from "./Tasks";

export function Main(): string {
    return String.Join([
        "Under budget: " + QueueLabel(5, 2),
        "Exact fit: " + QueueLabel(5, 5),
        "Over budget: " + QueueLabel(5, 6),
        "No time left: " + QueueLabel(0, 2),
        "Zero estimate: " + QueueLabel(5, 0),
    ], String.FromCode(10));
}
```

<!-- site language: output -->
```text
Under budget: schedule today
Exact fit: schedule today
Over budget: defer
No time left: defer
Zero estimate: defer
```

Remove `export` from `QueueLabel` and rebuild to see the import fail, then restore it. The private predicate can
change freely while callers keep the same typed interface.

### One source, two runtimes

The workspace from chapter 1 declared two targets. Build both:

```console
tscl build --standalone . --target node --result obj/node.json
node dist/main.js

tscl build --standalone . --target clr --result obj/clr.json
dotnet dist/clr/app.dll
```

Both print the same five lines. The Node target emitted JavaScript; the CLR target built a .NET application. The
source, workspace and manifest didn't change; only the `--target` did.

That's possible because the language, not the runtime, defines what the program means. An `int` is a 32-bit integer
on both. A record is immutable on both. `with`, `match` and `?` behave identically. Logic written against
Copeland's own types is portable by construction. Code that calls a Node API still needs Node, which is why the
packages chapters keep host-specific calls at the edges.

Which target is faster depends on the workload; measure yours.

### Test both builds with the same expectations

This test uses Node's built-in runner to launch both builds and check them against one expected output. Checking
against an expectation, not just against each other, catches a mistake both targets share.

<!-- site language: node-test -->
```js
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

const expected = [
    "Under budget: schedule today",
    "Exact fit: schedule today",
    "Over budget: defer",
    "No time left: defer",
    "Zero estimate: defer",
].join("\n") + "\n";

const targets = [
    { name: "Node", command: process.execPath, artifact: "dist/main.js" },
    { name: ".NET", command: "dotnet", artifact: "dist/clr/app.dll" },
];

for (const { name, command, artifact } of targets) {
    test(name + " follows the scheduling rule", () => {
        const output = execFileSync(command, [artifact], {
            encoding: "utf8",
            timeout: 10000,
        });
        assert.equal(output.replaceAll("\r\n", "\n"), expected);
    });
}
```

```console
node --test queue.test.mjs
```

Two tests pass. Change the fit rule to strict less-than, rebuild both, and both fail on the exact-fit line. Restore
it.

### Test at the boundary you ship

- **Node:** build first, then test the emitted modules with your usual JavaScript runner. `--node-interop` adds a
  Node-friendly facade for typed boundaries such as record arguments.
- **.NET:** put Copeland tests in `.tsxtest` files in an SDK test project and run `dotnet test`. They run through
  xUnit on the CLR.
- **TSPack:** write `.xtest.tsx` suites against the emitted JavaScript boundary.

**TODO:** show a `.tsxtest` file and its project. The CLR test path is mentioned here and nowhere else (audit P5).

The [Node migration guide](https://github.com/yuechen-li-dev/Copeland/blob/a48991b7f8e7fd9b84a27b7a46b3bd24b2a871ad/docs/Copeland/authoring/incremental-migration.md)
shows how to move one export of an existing TypeScript project to Copeland while the rest stays on `tsc`. The
[authoring guide](https://github.com/yuechen-li-dev/Copeland/blob/a48991b7f8e7fd9b84a27b7a46b3bd24b2a871ad/docs/Copeland/authoring/copeland-typescript-guide.md)
covers host contracts and diagnostics.

# Part III: Build a UI

Most UI bugs aren't drawing bugs. They're decision bugs: a spinner that never stops, an old response that overwrites
a newer one, a retry button that works when it shouldn't, a form that accepts what the server will reject. Those
decisions are where this part puts Copeland.

The part follows one [interactive article panel](/copeland-ts/book/example/). The split is deliberate:

- **Copeland owns the decisions.** The panel's state, the events it accepts, request identity, query validation and
  the document it displays are Copeland code. That code is pure, so you can test any sequence of clicks and
  responses as a plain function call, on Node or .NET, without a browser.
- **The browser host owns the DOM.** A small JavaScript host listens for events, starts requests, calls the Copeland
  exports and draws the result. It has no rules of its own.

**TODO (audit P4):** when Copeland's browser runtime leaves Experimental, rebuild the panel on Copeland layouts and
component state so this part runs Copeland end to end. The layout chapter already shows that syntax.

## 11. Render your first view

Open the [article panel example](/copeland-ts/book/example/). Before you select anything, the details say "Choose an
article". That's the first view you'll build: some text with a little structure.

### Build and open the example

Open `examples/article-panel` in the [book's source checkout](https://github.com/yuechen-li-dev/yuechen-li-dev.github.io)
and run these commands from that directory. Leave the server running.

```console
node build.mjs
node serve.mjs
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/). You should see the article list and a section headed
"Article details".

### A view is a function that returns a document

Open `src/View.tsx`. The signature `View(status: string, title: string): Document` says everything the view needs
and what it produces.

```tsx
function Details(title: string): Document {
    return <Document>
        <Heading level="2">Article details</Heading>
        <Paragraph>{title}</Paragraph>
    </Document>;
}

export function View(status: string, title: string): Document {
    if (title != "") { return Details(title); }
    return <Document>
        <Heading level="2">Article details</Heading>
        <Paragraph>{status}</Paragraph>
    </Document>;
}
```

The workspace enables `TextDocuments`, so a `<Document>` expression builds a typed Copeland value, not a string of
markup and not a framework's virtual DOM. Braces fill text slots. Ordinary Copeland control flow picks which
document to return.

This makes the view trivially testable. It's a function from two strings to a value; you can call it in a test and
inspect what it returns. Anything more complicated than choosing a string, such as computing a label from several
fields, belongs in a Copeland function you pass the result of, where it's even easier to test.

### Follow the document into the browser

The build compiles the `node` target with `--node-interop`. The browser host imports `View` from the generated
adapter `dist/src/View.node.js`, which is portable JavaScript the browser can load directly. `web/browser.mjs` gets
the current strings from the Copeland model and calls `View`, and `web/document.mjs` turns the returned document
into DOM nodes. Dynamic strings are inserted as text, so a title containing angle brackets displays as text and can't
inject markup.

### Change a heading and trace it

Replace both "Article details" headings in `src/View.tsx` with "Read an article", run `node build.mjs` in a second
terminal, and refresh. The heading changes; the prompt doesn't. Select an article and the same heading appears above
its title. You changed a Copeland view, rebuilt its module, and the same host picked it up.

If the page is blank, check the build output and the browser console. Serve the page over HTTP so the browser can
load ES modules. If a TSX file shows TypeScript errors, check its owner (chapter 2).

## 12. Model a loading screen

The details panel loads an article when you select one. Before a selection it prompts. While the request runs it
shows progress. When it finishes it shows the title, or an error with a retry.

### The bug this chapter prevents

Suppose the panel stores `isLoading`, an optional `title` and an optional `error`. What should it show when all
three are set? A refresh of an article you can already read? A failure with a leftover title? The fields allow it,
so every renderer has to decide, and they won't all decide the same way. That's eight combinations for what is
really four screens.

The fix is to model the four screens, not the three fields.

### The TypeScript version

A [discriminated union](https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions) does it
with a literal `kind` on each case.

<!-- site language: typescript -->
```ts
type Panel =
    | { kind: "idle" }
    | { kind: "loading" }
    | { kind: "ready"; title: string }
    | { kind: "failed"; message: string };

function viewText(panel: Panel): string {
    switch (panel.kind) {
        case "idle":
            return "Choose an article";
        case "loading":
            return "Loading...";
        case "ready":
            return panel.title;
        case "failed":
            return "Could not load: " + panel.message;
        default: {
            const unhandled: never = panel;
            return unhandled;
        }
    }
}

console.log(viewText({ kind: "idle" }));
console.log(viewText({ kind: "loading" }));
console.log(viewText({ kind: "ready", title: "Patterns in UI" }));
console.log(viewText({ kind: "failed", message: "Timed out" }));
```

<!-- site language: output -->
```text
Choose an article
Loading...
Patterns in UI
Could not load: Timed out
```

It works, and the `never` assignment in `default` makes the switch exhaustive. But exhaustiveness is a pattern you
have to remember in every switch, and the `kind` strings are a convention every constructor has to spell correctly.

### The Copeland version

The enum declares the four cases and their data in one place. `match` checks coverage itself.

<!-- site language: copeland -->
```ts
enum Panel {
    Idle,
    Loading,
    Ready(title: string),
    Failed(message: string),
}

function ViewText(panel: Panel): string {
    return match panel {
        Idle => "Choose an article",
        Loading => "Loading...",
        Ready(title) => title,
        Failed(message) => "Could not load: " + message,
    };
}

export function Main(): string {
    return String.Join([
        ViewText(Panel.Idle),
        ViewText(Panel.Loading),
        ViewText(Panel.Ready("Patterns in UI")),
        ViewText(Panel.Failed("Timed out")),
    ], String.FromCode(10));
}
```

<!-- site language: output -->
```text
Choose an article
Loading...
Patterns in UI
Could not load: Timed out
```

Read `Ready(title) => title` in two steps: the pattern selects the case and binds its string; the expression uses it.
There's nothing to remember. The constructor `Panel.Ready` requires its string, and the match must cover every case.

### Change the model and follow the compiler

Product asks for a change: refreshing a loaded article should keep the title visible with a small progress
indicator. Add `Refreshing(previousTitle: string)` and build before touching anything else. The compiler reports the
missing case in `ViewText`. Add the arm, call it from `Main`, and you're done. `Refreshing` now *promises* the data
needed to keep the old view on screen; there's no way to construct a refreshing panel without it.

Use a record for data that varies independently of the case. Whether the panel is expanded is true in every phase,
so an `expanded` flag belongs beside the panel in a record. A case can also carry a record: if `Ready` needs a title,
body and author, give it an article record.

## 13. Reduce UI events

The screen's type says what can be shown. Now decide how it changes. A click asks for an article. A response brings a
title or an error. A retry asks to start over. They arrive at different times, and what each one should do depends
on what the panel is showing when it arrives.

### A reducer routes events

A reducer answers one question: given the current state and one event, what's the next state? The event picks the
rule. The current state decides whether the rule changes anything. A retry while failed starts loading again; a
retry while showing an article does nothing.

In TypeScript, a union names each event and a switch routes it.

<!-- site language: typescript -->
```ts
type Panel =
    | { kind: "idle" }
    | { kind: "loading" }
    | { kind: "ready"; title: string }
    | { kind: "failed"; message: string };

type PanelEvent =
    | { type: "requested" }
    | { type: "received"; title: string }
    | { type: "rejected"; message: string }
    | { type: "retry" };

function update(panel: Panel, event: PanelEvent): Panel {
    switch (event.type) {
        case "requested":
            return panel.kind === "idle" ? { kind: "loading" } : panel;
        case "received":
            return panel.kind === "loading"
                ? { kind: "ready", title: event.title }
                : panel;
        case "rejected":
            return panel.kind === "loading"
                ? { kind: "failed", message: event.message }
                : panel;
        case "retry":
            return panel.kind === "failed" ? { kind: "loading" } : panel;
    }
    const unhandled: never = event;
    return unhandled;
}

const idle: Panel = { kind: "idle" };
const early = update(idle, { type: "received", title: "Too early" });
const loading = update(early, { type: "requested" });
const failed = update(loading, { type: "rejected", message: "Timed out" });
const retrying = update(failed, { type: "retry" });
console.log(early.kind, failed.kind, retrying.kind);
```

<!-- site language: output -->
```text
idle failed loading
```

> Zustand shows how little machinery this needs. Its core store keeps the current value, applies updates and
> notifies subscribers. The optional Redux middleware feeds each action to the reducer you provide. Your application
> owns the switch and its rules. [Store source](https://github.com/pmndrs/zustand/blob/main/src/vanilla.ts) ·
> [Redux middleware source](https://github.com/pmndrs/zustand/blob/main/src/middleware/redux.ts).

### Events and states are different enums

In Copeland, give the panel's states and its incoming events separate enums. `Panel.Loading` means the panel is
waiting. `PanelEvent.Requested` means something happened that *might* start a load. Whether a received title becomes
`Panel.Ready` is the reducer's decision.

In this first version the panel starts one request at a time. It accepts the first click while idle, a retry only
after failure, and a completion only while loading. Every other event leaves the panel as it was.

<!-- site language: copeland -->
```ts
enum Panel {
    Idle,
    Loading,
    Ready(title: string),
    Failed(message: string),
}

enum PanelEvent {
    Requested,
    Received(title: string),
    Rejected(message: string),
    Retry,
}

function Request(panel: Panel): Panel {
    return match panel {
        Idle => Panel.Loading,
        Loading => panel,
        Ready(_) => panel,
        Failed(_) => panel,
    };
}

function RetryRequest(panel: Panel): Panel {
    return match panel {
        Idle => panel,
        Loading => panel,
        Ready(_) => panel,
        Failed(_) => Panel.Loading,
    };
}

function Complete(panel: Panel, completed: Panel): Panel {
    return match panel {
        Idle => panel,
        Loading => completed,
        Ready(_) => panel,
        Failed(_) => panel,
    };
}

function Update(panel: Panel, event: PanelEvent): Panel {
    return switch event {
        case Requested => Request(panel),
        case Received(title) => Complete(panel, Panel.Ready(title)),
        case Rejected(message) => Complete(panel, Panel.Failed(message)),
        case Retry => RetryRequest(panel),
    };
}

function ViewText(panel: Panel): string {
    return match panel {
        Idle => "Choose an article",
        Loading => "Loading...",
        Ready(title) => title,
        Failed(message) => "Could not load: " + message,
    };
}

export function Main(): string {
    const idle: Panel = Panel.Idle;
    const early: Panel = Update(idle, PanelEvent.Received("Too early"));
    const loading: Panel = Update(early, PanelEvent.Requested);
    const failed: Panel = Update(loading, PanelEvent.Rejected("Timed out"));
    const retrying: Panel = Update(failed, PanelEvent.Retry);
    const ready: Panel = Update(retrying, PanelEvent.Received("Patterns in UI"));
    const afterRetryClick: Panel = Update(ready, PanelEvent.Retry);

    return String.Join([
        ViewText(early),
        ViewText(loading),
        ViewText(failed),
        ViewText(retrying),
        ViewText(ready),
        ViewText(afterRetryClick),
    ], String.FromCode(10));
}
```

<!-- site language: output -->
```text
Choose an article
Loading...
Could not load: Timed out
Loading...
Patterns in UI
Patterns in UI
```

### Two decisions, read separately

`Update` asks *what happened?* It takes the message out of a rejection and proposes a failed panel. `Complete` asks
*can the current panel accept that?* Only a loading panel can. `Ready(_)` matches a ready panel without binding its
title, because that arm returns the panel unchanged.

Both matches name every case. Add an event and `Update` won't compile until it handles it. Add a panel state and
every match that decides what to display or accept needs a decision. The retry button's enabled state can come from
the same panel value, which keeps the controls and the rules tied to one model.

### Why this is worth it

- **One place for the rules.** A click, a keyboard shortcut and a response handler all send events through the same
  function. "Retry is only legal after failure" is written once.
- **Bugs become reproducible values.** To debug an unexpected screen, read the event and the state it arrived in.
  To reproduce it, call `Update` with those two values. No browser, server or timer needed.
- **The same trace runs on both runtimes.** The example builds for Node and .NET and prints the same six lines. The
  first shows an early result leaving the panel idle; the last shows a stray retry leaving the article visible.
- **Ignoring an event is free.** An ignored event returns the existing value. A store that compares references can
  skip notifying subscribers.

The host does the side effects: it starts the fetch when a request is accepted and dispatches the outcome when it
finishes. The reducer stays synchronous and pure. Try sending a second `Requested` while loading and compare the
before and after.

So far `Loading` only says a request is pending. The browser version also gives each load an identity, which
[chapter 19](#19-handle-out-of-order-responses) works through.

## 14. Wire the view to events and state

Now connect the reducer to real clicks. Open the [demo](/copeland-ts/book/example/) or run the example locally.

```text
Browser event → application event → reducer → next model → view
Request result → completion event → reducer → next model → view
```

The browser handler turns a click into an application event. The reducer turns that event into a state transition.
Those are different questions: the button knows what the reader chose; the reducer knows what that choice means, no
matter whether it came from a click, a key or a test.

### Keep one current model

The host holds the current model between events. When a click arrives, it reads the model *at that moment*, passes
it to the reducer and stores the result before rendering. A handler registered at setup runs many times; if it
closed over the initial model, every click would start from scratch.

### Follow a selection

Choose **Patterns in UI**. The host calls `Select(model)`, keeps the result, reads `LatestRequest` from it, and
renders the loading state immediately. Here's the bridge in `web/browser.mjs`. The timer stands in for a request so
the demo can produce slow and fast responses on purpose.

<!-- site language: javascript -->
```js
async function select(article) {
  lastArticle = article;
  model = Select(model);
  const requestId = LatestRequest(model);
  const shouldFail = failNext.checked;
  failNext.checked = false;
  render();

  await new Promise((resolve) => setTimeout(resolve, article.delay));
  model = shouldFail
    ? Reject(model, requestId, "Demo failure")
    : Receive(model, requestId, article.title);
  render();
}
```

On completion the host calls `Receive` or `Reject` with the model that's current **at completion** and the request
identity from **when this request began**. Passing a saved old model would roll the panel back; reading a fresh
identity would make an old response look current.

Choose **Patterns in UI**, then **Records in practice** before the first finishes. The first article is slow on
purpose. When both are done, the panel still shows **Records in practice**, because the reducer only accepts a
completion whose identity is still active.

### Make failure and retry visible

Check **Fail next load**, choose **Records in practice**, wait for the failure, then choose **Retry**. Retry reuses
the last article, allocates a fresh request identity, and shows loading again. Two attempts can load the same
article and still have different identities.

- No loading message after a click: check that the event reaches the reducer and that the host renders the result.
- Loading never ends: check that both completion paths dispatch with the captured identity.
- An old title flashes: check which model and identity the completion carried.

### Component state

The panel keeps state in the host. Copeland also has component-local `state` and `on` declarations for renderers
that support Copeland component frames. Here's a counter in the React presentation profile:

```tsx
record CounterState { count: int; }

function Counter(): ReactNode {
    state current: CounterState = { count: 0 };
    on Increment() => current with { count: current.count + 1 };
    return <span>{current.count}</span>;
}
```

`state` declares a value retained per component instance. `on Increment()` declares a transition, and the
expression after the arrow computes the replacement record with `with`. It's the reducer idea scoped to one
component. This fragment leaves out the host attachment; see the
[component reference](https://github.com/yuechen-li-dev/Copeland/blob/e1a2773c830a1dbc2e68c7e06a7c32d13b593124/docs/Copeland/language/components.md)
for supported renderers and effects.

## 15. Lay out and style the panel

Select **Patterns in UI**, then **Records in practice**. The search controls and list stay put while the details
change. On a wide screen the list and details sit side by side; on a narrow one they stack.

### The CSS the example uses

The browser shell owns two regions: the search form and article list, then the details. Keep that order in the
markup so a keyboard user reaches the controls before the content they change. `.article-layout` keeps the list
between 14 and 20 rem and gives the details the rest; the zero minimum lets the details shrink below an unbroken
title's width.

```css
.article-layout {
  display: grid;
  grid-template-columns: minmax(14rem, 20rem) minmax(0, 1fr);
  gap: var(--space);
  align-items: start;
}

@media (max-width: 44rem) {
  .article-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
```

The media query changes placement without changing document order. `overflow-wrap: anywhere` lets a long title wrap
inside the narrowed track.

### Layout as a typed declaration

CSS layout is a set of rules the browser resolves at runtime; a typo in a class name or a grid area fails silently.
Copeland has a layout language where structure is a typed declaration the compiler checks: slot names, dimensions
and supported style fields. It's absolute-position-first. You can read where every region is from the source.

<!-- site language: copeland-fragment -->
```ts
layout ReadingRoom<0px, 0px> {
    width: 720px;
    height: 360px;

    row root {
        gap: 12px;
        slot list { width: 200px; height: fill; }
        slot detail {
            width: fill;
            height: fill;
            style: { fill: "#fffefb" };
        }
    }
}

layout RoomierReadingRoom<0px, 0px> = ReadingRoom with { root.gap: 24px; };
```

Each layout declares its origin. The detail slot fills the rest of the row and carries its own surface style. The
derived layout uses `with` to change one gap and keep everything else, the same update you use on records, applied
to a layout. Save the declarations as `ReadingRoom.ts` outside a TSPack workspace and inspect the result:

```console
tscl layout inspect RoomierReadingRoom --source ReadingRoom.ts
```

### Streams put content into slots

A layout reserves named slots. A `stream` supplies the content for each name. `bind Layout using Stream` joins them by
name and returns a renderable view.

<!-- site language: copeland-fragment -->
```ts
layout CompactReadingRoom<0px, 0px> {
    width: 320px;
    height: 360px;
    column root {
        gap: 12px;
        slot list { height: 72px; }
        slot detail { height: fill; }
    }
}

export function ReadingView(title: string, narrow: boolean): View {
    stream Content {
        list: <aside>Choose an article</aside>;
        detail: <article><h2>{title}</h2></article>;
    }
    if (narrow) {
        return bind CompactReadingRoom using Content;
    }
    return bind ReadingRoom using Content;
}
```

Read it in three steps: build the two contributions once, choose an arrangement, place the contributions in its
slots. Rearranging the slots never touches the content, and no generated class names travel through your views. The
compiler checks that every slot has exactly one contribution. Rename `detail` to `details` in the stream and it
tells you the layout still expects `detail`.

When content and placement always go together, put both in one stream with an origin:

<!-- site language: copeland-fragment -->
```ts
stream ReadingColumn<0px, 0px> {
    width: 320px;
    height: 360px;
    list: <aside>Choose an article</aside> { height: 72px; }
    detail: <article>Article details</article> { height: fill; }
}
```

Call `ReadingColumnStream()` for the composed view. Both forms need a supported presentation target; the article
panel demo uses the CSS above. See the
[layout guide](https://github.com/yuechen-li-dev/Copeland/blob/e1a2773c830a1dbc2e68c7e06a7c32d13b593124/docs/Copeland/language/layout.md).

### Check with real content

- At a wide viewport, both regions are visible and the details fill the space beside the list.
- At 320 CSS pixels, the list comes first, the details follow, and only vertical scrolling is needed.
- Give an article a long unbroken title in `web/browser.mjs`, rebuild, and confirm it wraps at 320 pixels. Tab
  through the controls at both widths and check their order and focus indicators.

The [W3C reflow guide](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) explains why the narrow check matters.

## 16. Extract reusable components

Give each part of the panel the smallest set of inputs it needs. You should be able to render the details of a
failed load without creating a request or a browser event.

### Find the details view's inputs

`Snapshot(model)` in `src/Panel.ts` turns the model into a status message, a title and `canRetry`. The host uses
`canRetry` to enable the retry button and passes the two strings to `View`.

```text
Current model → status and title → Copeland TSX → Document → browser renderer
```

`Snapshot` matches on the model, so by the time the view runs its inputs are plain text. `View` calls the smaller
`Details` function when there's a title. Each function returns a complete document.

```tsx
function Details(title: string): Document {
    return <Document>
        <Heading level="2">Article details</Heading>
        <Paragraph>{title}</Paragraph>
    </Document>;
}

export function View(status: string, title: string): Document {
    if (title != "") { return Details(title); }
    return <Document>
        <Heading level="2">Article details</Heading>
        <Paragraph>{status}</Paragraph>
    </Document>;
}
```

The fixture's articles always have a title and the intermediate states supply an empty one, so the view can choose
by checking the title. If your app allows empty titles, pass an explicit field or the phase instead; otherwise "empty
title" and "no result" mean the same thing to the view.

### Give each part an owner

- An article row needs a key and a label, plus a selected flag if it marks selections. When activated, it reports its
  key.
- The details view accepts presentation strings.
- The host connects retry to the reducer and keeps the last selected key.

`render` in `web/browser.mjs` replaces only the children of `#panel-view`. The form and buttons stay mounted, so they
keep their identity, handlers and focus.

### Identity is the key, not the position

Filter or reorder a list and positions change: row 2 can be article B before and article C after. A callback that
remembers position 2 opens the wrong article; one that remembers the key keeps naming the right one. Keys also give
focus a target: if the focused article is still visible, focus stays on its button; if it disappears, move focus to
something that still makes sense, such as the search field.

Change the TSX view's text and rebuild; selection, retry and mid-request changes still reach the same reducer. Swap
the two article buttons in `web/index.html`; each still opens the article on its label, because the host reads its
`data-article` key.

## 17. Add a search form

Search narrows the article list. The field holds a draft; a valid query applies on submit. An invalid one returns
focus to the field and leaves the previous results visible.

### Give the input an accessible name

The **Search articles** label names the field, and a native **Search** button submits. Enter and a click go through
the same submit listener; the host prevents navigation because search updates the page in place.

```html
<form id="article-search" role="search" aria-label="Articles">
  <label for="query">Search articles</label>
  <div class="search-controls">
    <input id="query" name="query" type="search" aria-describedby="query-error">
    <button type="submit">Search</button>
  </div>
  <p id="query-error" hidden></p>
  <p id="search-status" role="status">2 articles</p>
</form>
```

The error sits beside the field and is tied to it with `aria-describedby`. A status region announces the result
count without moving focus. See the W3C guidance on [labels](https://www.w3.org/WAI/tutorials/forms/labels/) and
[status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).

### Validation is a Copeland function

The input owns the draft while you type. On submit, the host trims the text and passes it to `ValidateQuery`. The
Copeland function owns which queries the application accepts: empty clears the filter; anything else must be 2 to 60
UTF-16 code units.

<!-- site language: copeland-fragment -->
```ts
export function ValidateQuery(query: string): string ! string {
    if (query != "" && query.length < 2) { return err("Use at least 2 characters."); }
    if (query.length > 60) { return err("Use at most 60 characters."); }
    return ok(query);
}
```

`string ! string` is the Result from chapter 7, with a message as its error. On `ok`, the host filters the rows and
updates the count. On `err`, it shows the message, sets `aria-invalid`, keeps the old results and focuses the field.
The rule lives in one typed place; the same function could validate the same query on a .NET server.

### Give each outcome its own meaning

- Submit `records`: the list narrows to **Records in practice**. Submit blank: both return.
- Submit `x` after a valid search: **Use at least 2 characters.** appears and the previous results stay.
- Submit `unmatched`: a valid query with zero matches. The status reads **0 articles**; the field stays valid.
- Choose an article with **Fail next load** checked: that failure belongs to the details and offers **Retry**. The
  query stays valid.

Four different outcomes, four different presentations. That's what typed results buy you in a UI.

### Run it with a keyboard

Tab to **Search articles**, type `records`, press Enter, and check that the status reads **1 article**. Tab to
**Records in practice**, activate it, and wait for the title. Repeat with invalid input: focus returns to the field;
correct it and the error clears. Repeat at a narrow width, and with a screen reader if you have one.

# Part IV: Concurrency

Concurrency bugs are timing bugs, and timing bugs are hard because they don't reproduce. This part takes the
opposite approach. It turns timing into data: a pending result is a typed value, a response carries the identity of
the request that produced it, a request's lifecycle is a declared state machine, and independent work is a construct
the compiler checks for purity. Once timing is data, you can test any order of events as an ordinary function call.

## 18. Wait for work with async and await

The queue needs its estimates before it can decide what fits today. A real loader waits on a file or a service.
`await` marks the point where a function needs the answer.

### The result type is the result you'll get

In TypeScript you annotate an async function with `Promise<T>`. In Copeland you write the type you'll eventually
get, and a call gives you an `Async` of it. `LoadEstimates` declares an array of integers on success or an
`EstimateError` on failure. Awaiting the call gives you that Result.

> Use the [compiler revision pinned by the book](https://github.com/yuechen-li-dev/Copeland/tree/101b5b3826f7fbf3f2f564036756bd8991d51b3b)
> when [building the local preview](/copeland-ts/installation/) for this chapter. Its Node and .NET launchers await
> an async `Main` and print the result. **TODO (audit P1):** one pinned version for the whole book.

<!-- site language: copeland -->
```ts
enum EstimateError {
    Unavailable,
}

function ReadFixture(available: boolean): int[] ! EstimateError {
    if (!available) {
        return err(EstimateError.Unavailable);
    }

    return ok([5, 0, 2, 6]);
}

async function LoadEstimates(available: boolean): int[] ! EstimateError {
    return ReadFixture(available);
}

function DescribeEstimates(estimates: int[]): string {
    return `Loaded ${estimates.length} estimates`;
}

async function SummarizeEstimates(available: boolean): string ! EstimateError {
    const pending: Async<int[] ! EstimateError> = LoadEstimates(available);
    const estimates: int[] = await pending?;
    return ok(DescribeEstimates(estimates));
}

function DescribeOutcome(result: string ! EstimateError): string {
    return match result {
        ok(summary) => summary,
        err(error) => match error {
            Unavailable => "Could not load: estimate feed unavailable",
        },
    };
}

function DescribeRuns(successful: string ! EstimateError, failed: string ! EstimateError): string {
    return DescribeOutcome(successful) + String.FromCode(10) + DescribeOutcome(failed);
}

export async function Main(): string {
    const successful: string ! EstimateError = await SummarizeEstimates(true);
    const failed: string ! EstimateError = await SummarizeEstimates(false);
    return DescribeRuns(successful, failed);
}
```

<!-- site language: output -->
```text
Loaded 4 estimates
Could not load: estimate feed unavailable
```

### Read await and ? from left to right

`await pending?` does two things in order. `await` produces the Result. `?` then takes the array from `ok`, or
returns the error from `SummarizeEstimates` immediately, skipping `DescribeEstimates`. Waiting and failing compose
with the same operators you already know; there's no separate `.catch` path or `try` around the `await`.

`Main` awaits without `?`, keeps the whole Result and lets `DescribeOutcome` choose what to show. The rules are the
ones from chapter 7.

The `pending` local names the computation and its type before the answer is needed. When the call and the wait
belong together, write `await LoadEstimates(available)?` directly; the output stays the same.

### Await where the answer is needed

`await` suspends the current function and resumes it when the result is ready. The second call in `Main` starts
after the first finishes. This fixture completes immediately, so it demonstrates types and the error path; an I/O
loader would use the same code. See the
[async authoring guide](https://github.com/yuechen-li-dev/Copeland/blob/2490894430af407b9ebefcf648a12008d9c8ba16/docs/Copeland/authoring/copeland-typescript-guide.md#async).

**TODO:** replace the fixture with a timer- or file-backed loader once both launchers support it, so the chapter
shows what waiting buys.

Knowing *when* a value is ready isn't enough for a UI with overlapping work. You also need to know *which* request it
belongs to.

## 19. Handle out-of-order responses

A user selects article A, then B before A's response arrives. If A's response is slow and lands last, a naive panel
shows A while the user asked for B. Every UI that loads data has this bug somewhere, usually reported as "sometimes
the wrong item shows up".

The fix is to give each load an identity and make the reducer accept a response only if its identity is still
current.

### Give a load an identity

Allocate an ID when a selection starts a request, and put it in the loading state. The host sends the same ID back
with the outcome. `Model.nextRequest` survives every phase, so it lives in a record beside the panel. The active ID
belongs specifically to `Panel.Loading`; once an outcome is accepted, the panel leaves that case and the ID is gone.

<!-- site language: copeland -->
```ts
enum Panel {
    Idle,
    Loading(request: int),
    Ready(title: string),
    Failed(message: string),
}

record Model {
    nextRequest: int;
    panel: Panel;
}

enum PanelEvent {
    Requested,
    Received(request: int, title: string),
    Rejected(request: int, message: string),
}

function Start(model: Model): Model {
    const request: int = model.nextRequest;
    return model with {
        nextRequest: request + 1,
        panel: Panel.Loading(request),
    };
}

function Complete(model: Model, request: int, completed: Panel): Model {
    return match model.panel {
        Idle => model,
        Loading(active) => if active == request {
            model with { panel: completed }
        } else {
            model
        },
        Ready(_) => model,
        Failed(_) => model,
    };
}

function Update(model: Model, event: PanelEvent): Model {
    return match event {
        Requested => Start(model),
        Received(request, title) => Complete(model, request, Panel.Ready(title)),
        Rejected(request, message) => Complete(model, request, Panel.Failed(message)),
    };
}

function ViewText(model: Model): string {
    return match model.panel {
        Idle => "Choose an article",
        Loading(request) => `Loading request ${request}`,
        Ready(title) => title,
        Failed(message) => "Could not load: " + message,
    };
}

export function Main(): string {
    const initial: Model = { nextRequest: 1, panel: Panel.Idle };
    const first: Model = Update(initial, PanelEvent.Requested);
    const second: Model = Update(first, PanelEvent.Requested);
    const afterOldSuccess: Model = Update(second, PanelEvent.Received(1, "Article A"));
    const afterOldFailure: Model = Update(second, PanelEvent.Rejected(1, "A timed out"));
    const ready: Model = Update(afterOldSuccess, PanelEvent.Received(2, "Article B"));
    const afterDuplicate: Model = Update(ready, PanelEvent.Received(2, "Duplicate response"));
    const third: Model = Update(afterDuplicate, PanelEvent.Requested);
    const failed: Model = Update(third, PanelEvent.Rejected(3, "Connection lost"));

    return String.Join([
        ViewText(first),
        ViewText(second),
        ViewText(afterOldSuccess),
        ViewText(afterOldFailure),
        ViewText(ready),
        ViewText(afterDuplicate),
        ViewText(failed),
    ], String.FromCode(10));
}
```

<!-- site language: output -->
```text
Loading request 1
Loading request 2
Loading request 2
Loading request 2
Article B
Article B
Could not load: Connection lost
```

### Two ways a response is ignored

The trace tries two outcomes for request 1 from the same starting point, just after request 2 started. Both leave
request 2 on screen: the IDs differ. Request 2 then succeeds. A duplicate response with ID 2 changes nothing, because
the panel is no longer loading. Request 3 fails while active, so its error shows.

Look at how the test is built. `second` is a value, and immutable, so the program feeds it two different
completions and gets two independent results. That's the payoff from chapter 4: a prefix of a trace is a fixture you
can branch from as many times as you like.

### Carry the ID across the host boundary

The host uses the article key to choose *what* to fetch and the captured request ID to identify *this attempt*. The
same article can be selected twice and get two IDs. Dispatch the captured ID when the promise settles; reading the
latest ID at completion would label an old response as new and defeat the check. Cancelling a superseded request
saves work, but keep the check: a response can already be queued when you cancel.

Try delivering request 2's success before request 1's. B stays visible either way. In a real suite, assert the state
case and its data directly; display text is easy to read but different states can share copy.

## 20. Model state and effects with flow

A reducer handles a screen whose events keep coming. A single article load is different: it has a beginning, a
middle and an end. It starts, waits, and ends with a title or an error. After it ends, a second reply has nowhere to
go. A Copeland `flow` declares those phases and transitions so the compiler can check them.

### The TypeScript version

A union of states, a union of events and a switch. When a transition needs outside work, the reducer returns a
description of it, and the caller performs it.

<!-- site language: typescript -->
```ts
type LoadState =
    | { phase: "idle" }
    | { phase: "loading"; id: number }
    | { phase: "ready"; title: string };

type LoadEvent =
    | { kind: "start"; id: number }
    | { kind: "received"; id: number; title: string };

type ReadTitle = { kind: "readTitle"; id: number };

type Decision = { state: LoadState; effect?: ReadTitle };

function advance(state: LoadState, event: LoadEvent): Decision {
    switch (event.kind) {
        case "start":
            if (state.phase === "idle" && event.id > 0) {
                return {
                    state: { phase: "loading", id: event.id },
                    effect: { kind: "readTitle", id: event.id },
                };
            }
            return { state };
        case "received":
            if (state.phase === "loading" && state.id === event.id) {
                return { state: { phase: "ready", title: event.title } };
            }
            return { state };
    }
}

const started = advance({ phase: "idle" }, { kind: "start", id: 2 });
const stale = advance(started.state, { kind: "received", id: 1, title: "Old title" });
const ready = advance(stale.state, { kind: "received", id: 2, title: "Patterns in UI" });

console.log(started.effect?.kind, stale.state.phase, ready.state.phase);
```

<!-- site language: output -->
```text
readTitle loading ready
```

Effects as data is a good idea: you can test the decision without a network. But the state machine itself is
implicit. Nothing declares which events each state accepts, and nothing stops a later edit from adding a transition
out of a finished state.

### Declare the transitions

In a `flow`, the `board` holds data that survives across events. Each `state` lists the events it accepts, guarded
with `when`, and the arrow names the next state. Exactly one state is `initial`.

<!-- site language: copeland-fragment -->
```ts
flow ArticleLoad -> string ! string {
    board {
        requestId: int = 0;
        title: string = "";
        message: string = "";
    }

    event Start(id: int);
    event Received(id: int, title: string);
    event Rejected(id: int, message: string);

    state Idle initial {
        on Start(id) when id > 0 -> Loading {
            board.requestId = id;
        };
    }

    state Loading {
        on Received(id, title) when id == board.requestId -> Ready {
            board.title = title;
        };
        on Rejected(id, message) when id == board.requestId -> Failed {
            board.message = message;
        };
    }

    state Ready { finish board.title; }
    state Failed { fail board.message; }
}
```

Follow `Received`. In `Idle` there's no edge for it, so it does nothing. In `Loading`, the guard compares IDs; if it
passes, the board update and the move to `Ready` commit together. Entering `Ready` finishes the session with the title
(`finish`); entering `Failed` ends it with the error type declared after `!` (`fail`).

The compiler checks every target state, every payload type and the values passed to `finish` and `fail`. The flow's
signature, `-> string ! string`, is a Result type: a flow is a typed computation that ends in success or failure.

### The host runs the effects

In the TypeScript version the host interprets a `readTitle` description. With a flow, the host sends `Start`, and if
the transition is accepted it begins the request, then delivers `Received` or `Rejected`. I/O and scheduling stay in
the host; every transition is a synchronous, checkable decision.

### Test the flow from Node

The generated JavaScript gives each event its own sender, and each send reports what happened: `Transitioned`,
`Unhandled`, `Completed`, `Failed` or `Terminal`. The test injects the request function, so it runs without a server.

<!-- site language: javascript -->
```js
import assert from "node:assert/strict";
import { test } from "node:test";

async function attempt(session, id, readTitle) {
    if (session.sendStart(id).kind !== "Transitioned") return;

    let title;
    try {
        title = await readTitle();
    } catch (error) {
        return session.sendRejected(id, error instanceof Error ? error.message : String(error));
    }
    return session.sendReceived(id, title);
}

test("a stale reply leaves the current request loading", () => {
    const session = ArticleLoad.start();
    assert.equal(session.sendStart(0).kind, "Unhandled");
    assert.equal(session.sendStart(2).kind, "Transitioned");
    assert.equal(session.sendReceived(1, "Old title").kind, "Unhandled");
    assert.equal(session.state, "Loading");

    const received = session.sendReceived(2, "Patterns in UI");
    assert.equal(received.kind, "Completed");
    assert.equal(received.value, "Patterns in UI");
    assert.equal(session.sendReceived(2, "Duplicate").kind, "Terminal");
});

test("the host runs the effect and delivers its outcome", async () => {
    const success = await attempt(ArticleLoad.start(), 2, async () => "Patterns in UI");
    assert.equal(success.kind, "Completed");
    assert.equal(success.value, "Patterns in UI");

    const failure = await attempt(ArticleLoad.start(), 3, async () => {
        throw new Error("Timed out");
    });
    assert.equal(failure.kind, "Failed");
    assert.equal(failure.error, "Timed out");
});
```

Use the single-file JavaScript emitter, append the harness, and run it (PowerShell):

```powershell
tscl compile ArticleLoad.ts --emit javascript --out flow.generated.mjs
Get-Content flow.generated.mjs, effect-check.mjs | Set-Content flow.test.mjs
node --test flow.test.mjs
```

The stale reply is `Unhandled`, and a reply after completion is `Terminal`. Those are the two bugs from chapter 19,
and here the runtime reports them for you.

### Flows you step yourself

A `flow` can also describe work the caller advances. Parentheses after the name declare its inputs, and each `step`
runs one state body and returns a new frame.

<!-- site language: copeland -->
```ts
flow Preview(title: string) -> string {
    board { label: string = ""; }

    state Prepare initial {
        board.label = "Preview: " + title;
        transition Publish;
    }

    state Publish {
        finish board.label;
    }
}

export function Main(): string {
    const started = Preview.start("Patterns in UI");
    const prepared = Preview.step(started);
    const published = Preview.step(prepared);

    return match published.outcome {
        Active => "Still active",
        Yielded => "Paused",
        Completed(label) => label,
    };
}
```

<!-- site language: output -->
```text
Preview: Patterns in UI
```

Event flows like `ArticleLoad` advance when events arrive. Execution flows like `Preview` advance when you step them.
Choose by what drives the work.

### Reducer or flow?

Use a reducer for a screen that keeps receiving events. Use a flow for work with named phases where legal
transitions depend on the phase. A screen can use both: a reducer for the selected article, a flow for each load.
Component-local `state`, `on` and `effect` follow a separate
[component contract](https://github.com/yuechen-li-dev/Copeland/blob/e1a2773c830a1dbc2e68c7e06a7c32d13b593124/docs/Copeland/language/components.md).

## 21. Score independent items with batch

The estimates have arrived, and the queue asks the same question of every one: does it fit the time left? Each
answer depends only on that estimate and the shared limit. When that's true, the work can run in any order, or all
at once.

`batch` says that in the language. The compiler checks the body is pure, so a backend may parallelize it. The .NET
backend does: the same source runs as a sequential loop for small arrays and as `Parallel.For` from 128 items.

### One input, one output

If you know `Array.map`, the shape is familiar. `batch` evaluates its input once, binds each element with `as`, and
the body returns one result. The output has the same length and order as the input, however the work was divided.

<!-- site language: copeland -->
```ts
record Score {
    estimate: int;
    fits: boolean;
}

function ScoreEstimates(estimates: int[], available: int): Score[] {
    return batch estimates as estimate {
        const score: Score = {
            estimate: estimate,
            fits: estimate > 0 && estimate <= available,
        };
        return score;
    };
}

function DescribeScore(score: Score): string {
    return if score.fits {
        `${score.estimate} fits`
    } else {
        `${score.estimate} defers`
    };
}

function DescribeScores(scores: Score[]): string {
    const descriptions = MutableList<string>();
    for (const score of scores) {
        descriptions.append(DescribeScore(score));
    }

    return String.Join(descriptions.freeze(), ", ");
}

function CountFits(scores: Score[]): int {
    let total: int = 0;
    for (const score of scores) {
        if (score.fits) {
            total = total + 1;
        }
    }

    return total;
}

export function Main(): string {
    const estimates: int[] = [5, 0, 2, 6];
    const scores: Score[] = ScoreEstimates(estimates, 5);
    const large: Score[] = ScoreEstimates([5, 2 ... 126, 6], 5);
    const empty: Score[] = ScoreEstimates([], 5);
    const first: Score = large[0];
    const last: Score = large[large.length - 1];
    const fits: int = CountFits(large);

    return String.Join([
        DescribeScores(scores),
        `Large batch: ${fits} of ${large.length} fit`,
        "First and last: " + DescribeScore(first) + ", " + DescribeScore(last),
        `Empty batch: ${empty.length} scores`,
    ], String.FromCode(10));
}
```

<!-- site language: output -->
```text
5 fits, 0 defers, 2 fits, 6 defers
Large batch: 127 of 128 fit
First and last: 5 fits, 6 defers
Empty batch: 0 scores
```

`2 ... 126` in an array literal repeats the value 126 times, so the large input has 128 elements and takes the
parallel path on .NET. The short and empty inputs take the sequential path.

### Why the compiler insists on purity

Each item gets everything it needs from its own value and read-only inputs. Formatting, counting and appending
happen afterward, on the finished array, as `CountFits` does. A shared counter inside the body would make the answer
depend on which worker ran when. Copeland rejects that at compile time: it checks the body is pure and that captured
values are safe to read concurrently. See the
[batch reference](https://github.com/yuechen-li-dev/Copeland/blob/2490894430af407b9ebefcf648a12008d9c8ba16/docs/Copeland/language/copeland-ts-batch-cts-batch-m1.md).

That's the general bargain. In JavaScript, parallelism means workers, message passing and a different programming
model. In Copeland, you describe independent work once, and the target decides how to run it, with results that
can't depend on scheduling.

### Same output on both runtimes

Build both targets (chapter 10). Both return the full array before the next statement runs. On the compiler used for
this book, JavaScript runs the items in a loop; .NET switches to `Parallel.For` at 128. Identical output checks the
mapping contract. Whether the parallel path saves time depends on the work per item and the machine; measure it. See
the [backend policy](https://github.com/yuechen-li-dev/Copeland/blob/2490894430af407b9ebefcf648a12008d9c8ba16/docs/Copeland/language/typescript-instinct-m26.md#branches-and-batch).

Put the last two chapters together: await the load, then batch the scoring. `await` marks where you need the input;
`batch` says what to compute for each item once you have it. Change the available time to 2, predict which items
fit, and check both builds.

# Part V: Ship the UI

## 22. Test the UI

The article panel has two kinds of behavior worth testing. The reducer decides which responses belong to the
current selection. The browser host puts those decisions on screen and connects them to controls. Because the
decisions are pure Copeland functions, the first kind needs no browser at all, and that's where most of the panel's
bugs would live.

### Test the compiled reducer

From `examples/article-panel`, build the fixture and run its tests with Node. They import the same exports the
browser uses, so they test the emitted code and the JavaScript boundary together.

```console
node build.mjs
node --test tests/panel.test.mjs
```

Read the first test as a sequence of decisions: start two selections, keep both request IDs, and deliver the first
result after the second selection started. The model is unchanged. A result with the active ID would update it.

<!-- site language: javascript -->
```js
const first = Select(Initial());
const second = Select(first);
const oldId = LatestRequest(first);
const activeId = LatestRequest(second);
assert.notEqual(oldId, activeId);
assert.deepEqual(Receive(second, oldId, "Patterns in UI"), second);
assert.deepEqual(Reject(second, oldId, "Old failure"), second);
```

This is the race from chapter 19, written as five lines that run in milliseconds and fail the same way every time.
No timers, no mocked network, no flakiness. Compare that with reproducing "sometimes the wrong article shows up" in
a browser.

The test uses structural equality on the returned model: the fields still describe the same state. It makes no
assumption about whether two calls return the same JavaScript object.

The other tests check that a real failure enables retry, that invalid queries produce typed errors, and that the
view emits a heading and a text run. When one fails, you know which boundary broke before you open a browser.

### Exercise the browser behavior

Run `node serve.mjs` after building, or use the [live demo](/copeland-ts/book/example/). Check the visible state
after each step.

- Choose **Patterns in UI**, then **Records in practice** before the first completes. **Records in practice**
  stays when the old completion arrives.
- Check **Fail next load**, choose **Records in practice**, wait, then **Retry**. The title returns.
- Focus **Search articles**, enter `records`, press Enter, then submit `x`. A validation message appears, focus is
  on the field, and the previous results stay. Clear and submit to show both articles.
- Repeat the search at 320 CSS pixels. Every control is reachable by keyboard and nothing scrolls horizontally.

If you automate this, find controls by role and name and wait for observable outcomes, such as the retry button
becoming enabled. Keep completion-order tests in the reducer suite, where you control the order exactly. A browser
test still earns its place: it catches the host passing the wrong model or request ID.

## 23. Build and publish the UI

Build the panel and serve the output from an empty directory. That proves the published files run on their own.

### Build the deployable directory

`build.mjs` compiles the target, then copies the page shell, browser adapter and stylesheet into `dist/`. The
compiler replaces its output directory on each successful build.

```console
node build.mjs
node --test tests/panel.test.mjs
```

`dist/index.html` loads `browser.mjs` and `style.css` from the same directory. The browser module imports the
generated model and view through `src/Panel.node.js` and `src/View.node.js`, which import other generated files.
Copy the whole `dist/` tree so relative imports resolve.

### Test a copy from outside the project

Make a temporary deployment copy and serve it (PowerShell):

```powershell
$deployment = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid())
New-Item -ItemType Directory -Path $deployment
Copy-Item -Path dist/* -Destination $deployment -Recurse
node serve.mjs $deployment
```

The copied page should open on **Choose an article**. Run the browser checks from chapter 22. If a module fails to
load, check the Network tab: an HTML error page returned for a module URL usually shows up as a MIME type error.

### Publish under your URL

Put the contents of `dist/` under the document root or a subdirectory. The sample uses relative paths, so the same
tree works under a prefix. Keep the trailing slash on directory URLs such as `/copeland-ts/book/example/`. The book
publishes its own copy at [the live article panel](/copeland-ts/book/example/).

What you've shipped is static files: an HTML page, a stylesheet, and ES modules the browser loads directly. The
Copeland compiler is a build tool; nothing Copeland-specific runs on the server. Keep the source, shell and build
scripts in version control and publish the generated files together.

# Part VI: Programs that run at build time

In TypeScript, the type system describes your program and then disappears; anything you want computed before
runtime needs a separate build tool, a code generator or a bundler plugin. Copeland treats the build as a place where
your own code can run. A generic can take a value as well as a type. A template can construct a file tree. An
ordinary function call can be evaluated by the compiler and replaced by its result. All three use the same language,
the same types and the same checks as the rest of your program.

## 24. Reuse code with generics and templates

A queue entry can carry an estimate in minutes, or a note about where the estimate came from. A generic record keeps
the same structure and lets each caller choose the payload type, and a generic function preserves that choice.

### Two spellings, one meaning

Write type parameters after the name, as in TypeScript, or put a `template` prefix before the declaration. Use
trailing parameters for short signatures; the prefix reads better once there are constraints, defaults and static
settings. The compiler accepts either for functions, records, aliases and interfaces. See
[shared generics syntax](https://github.com/yuechen-li-dev/Copeland/blob/101b5b3826f7fbf3f2f564036756bd8991d51b3b/docs/Aurelian/visual-typescript-generics.md#two-spellings-one-meaning).

### Types and values as parameters

<!-- site language: copeland -->
```ts
record Entry<T> {
    value: T;
}

function Pack<T>(value: T): Entry<T> {
    return { value: value };
}

template<type T>
function Unpack(entry: Entry<T>): T {
    return entry.value;
}

template<static Buffer: int = 1>
function Reserve(estimate: int): int {
    return estimate + Buffer;
}

export function Main(): string {
    const duration: Entry<int> = Pack(5);
    const note: Entry<string> = Pack<string>("from the queue");
    const estimate: int = Unpack(duration);
    const padded: int = Reserve<Buffer: 2>(estimate);
    const standard: int = Reserve(estimate);

    return String.Join([
        `Estimate: ${estimate} minutes`,
        "Source: " + Unpack(note),
        `Custom reservation: ${padded} minutes`,
        `Default reservation: ${standard} minutes`,
    ], String.FromCode(10));
}
```

<!-- site language: output -->
```text
Estimate: 5 minutes
Source: from the queue
Custom reservation: 7 minutes
Default reservation: 6 minutes
```

`Pack` infers `int` from `5`; the second call names `string` explicitly; `Unpack` uses the prefix form. Each caller
gets back exactly the type it put in.

`Reserve` shows what TypeScript generics can't do. `static Buffer: int = 1` is a *value* parameter the compiler
knows at build time. `Reserve<Buffer: 2>` selects the two-minute specialization; the plain call uses the default.
The `estimate` in parentheses is still an ordinary runtime argument. If the buffer can vary with user input, make it
an ordinary parameter instead.

### Specialization is real

The compiler closes each generic for the arguments the program actually uses, and calls with the same type and
static arguments share one specialization. That's how generics work in C# and Rust, not TypeScript: types are
present in the emitted code, not erased. The cost is that more distinct combinations mean more compile work and more
code, so reserve static parameters for values that genuinely should be fixed. See
[specialization and execution](https://github.com/yuechen-li-dev/Copeland/blob/101b5b3826f7fbf3f2f564036756bd8991d51b3b/docs/Aurelian/visual-typescript-generics.md#specialization-and-execution-are-separate).

**Check:** whether "types are present in the emitted code, not erased" is accurate for both backends, or only for
the CLR target.

### Build an artifact with instantiate

`template` has a second use: a declaration that *constructs a typed value during compilation*. Look at what follows
the parameter list. `template` before `function` makes a generic function. `template` followed by a name and a
result type declares a construction template, and `instantiate` asks for its completed value.

This is code generation without a code generator. In a new directory, save this as `Presets.ts`:

<!-- site language: copeland-template -->
```ts
template<static Name: string, static Buffer: int = 1> MakePreset: ProjectTree {
    emit(textFile("preset.txt", `${Name} buffer: ${Buffer} minutes`));
}

template<> Example: ProjectTree {
    return instantiate MakePreset<Name: "Morning", Buffer: 2>;
}
```

Materialize it:

```console
tscl template materialize Presets.ts --entry Example --output ./preset-preview
```

<!-- site language: file:preset.txt -->
```text
Morning buffer: 2 minutes
```

Leave out `Buffer` and materialize into another directory; the file uses the default. The compiler checks the
template's parameters and its `ProjectTree` result before anything is written. Keep generic functions for what the
running app computes; use construction templates when you want the toolchain to produce an artifact. See
[construction templates](https://github.com/yuechen-li-dev/Copeland/blob/101b5b3826f7fbf3f2f564036756bd8991d51b3b/docs/Copeland/templates.md#declaration-and-instantiation).

## 25. Precompute values with static

The queue can estimate how many tasks of a given length fit a budget. A preset budget is known when you build; the
task's length arrives at runtime. Copeland can compute the preset's answers during the build and leave only the
lookup for runtime. That's partial evaluation, and in Copeland it's one keyword in front of an ordinary call.

### Evaluate one call during the build

`static` before an expression asks the compiler to evaluate it. The helper is an ordinary function: called with
known values under `static`, it runs in the compiler; called with runtime values, it runs at runtime. You don't
write two versions.

<!-- site language: copeland -->
```ts
function BuildSlots(budget: int, limit: int): int[] {
    const slots = MutableArray<int>(limit + 1);
    let duration: int = 1;
    while (duration <= limit) {
        slots[duration] = budget / duration;
        duration = duration + 1;
    }
    return slots.freeze();
}

function LookupSlots(slots: int[], duration: int): int {
    if (duration <= 0 || duration >= slots.length) {
        return 0;
    }
    return slots[duration];
}

function PresetSlots(duration: int): int {
    const slots: int[] = static BuildSlots(24, 8);
    return LookupSlots(slots, duration);
}

function CustomSlots(budget: int, duration: int): int {
    const slots: int[] = BuildSlots(budget, 8);
    return LookupSlots(slots, duration);
}

export function Main(): string {
    const preset: int = PresetSlots(3);
    const custom: int = CustomSlots(18, 3);
    const zero: int = PresetSlots(0);

    return String.Join([
        `Preset budget of 24: ${preset} slots`,
        `Custom budget of 18: ${custom} slots`,
        `Zero-minute task: ${zero} slots`,
    ], String.FromCode(10));
}
```

<!-- site language: output -->
```text
Preset budget of 24: 8 slots
Custom budget of 18: 6 slots
Zero-minute task: 0 slots
```

### Look at what the compiler emitted

Build for Node and open `dist/src/Hello.js`. The preset path contains the computed array
`[0, 24, 12, 8, 6, 4, 4, 3, 3]`; the loop that built it is gone. The custom path still calls `BuildSlots`. Both keep
the lookup, because it uses the caller's duration. The compiler embeds the value before lowering, so .NET gets the
same constant. See [static evaluation](https://github.com/yuechen-li-dev/Copeland/blob/101b5b3826f7fbf3f2f564036756bd8991d51b3b/docs/Copeland/architecture/cts-static-meta-m1.md#post-static-phase-and-backend-boundary).

Notice what `BuildSlots` does: it allocates a `MutableArray`, writes to it in a loop, and freezes it. Local mutation
is allowed in a static-safe helper; the compiler only needs the result to be deterministic and immutable.

Now put `static` before `BuildSlots` in `CustomSlots` and build. The compiler reports that `budget` has no value at
that call site: a runtime parameter doesn't exist during the build. You can't accidentally bake user input into the
binary.

### Choose what's worth precomputing

- Use `static` when the inputs are fixed for the build, the work is deterministic, and the result is useful at
  runtime: lookup tables, fixed coefficients, presets derived from configuration.
- Keep work that depends on requests, environment or I/O at runtime. The evaluator accepts a bounded set of
  operations and reports a diagnostic when a computation or its result exceeds its limits.
- Weigh computing against embedding. A large embedded value grows the artifact and still costs time to load. For a
  rule as cheap as one division, a table may not pay for itself.

The three build-time tools fit together. A type parameter selects a type. A static parameter fixes a value for one
specialization. A `static` expression runs a computation in the compiler. Choose the one that matches the decision
your program actually makes.

# Part VII: Two ecosystems

A new language usually means a new, empty package ecosystem. Copeland starts with two full ones. On Node it imports
npm packages and emits ordinary ESM imports. On .NET it reads NuGet assemblies' metadata and emits direct C# calls.
And when a call has to cross from one runtime to the other, Copeland can generate both ends of the bridge from one
typed contract.

## 26. Use npm packages

The queue needs to turn a title into a camel-case label. The `change-case` package does that. Declare the dependency
and the one export the queue calls; Copeland emits a normal JavaScript import and Node runs the package.

### Set up the compiler and package manager

Start in an empty directory with Node, .NET 10 and
[TSPack v0.1.14-m80i.2](https://github.com/yuechen-li-dev/tspack/releases/tag/v0.1.14-m80i.2). Build the compiler
revision this book uses into `tools`. The published Preview 1 CLI rejects this TSPack request with
`COPE-TSCL-0005`.

```console
git clone https://github.com/yuechen-li-dev/Copeland.git ../Copeland
git -C ../Copeland checkout --detach 101b5b3826f7fbf3f2f564036756bd8991d51b3b
dotnet build ../Copeland/src/Copeland/Copeland.Cli/Copeland.Cli.csproj -c Release -o tools
```

**TODO (audit P1):** remove this step once a preview release supports the TSPack build path.

### Declare the dependency and its signature

Save this as `manifest.tsx`. On Windows, use `./tools/Copeland.Cli.exe` as the compiler path.

```tsx
import { define, dep, npm } from "tspack/manifest";

const changeCase = dep(npm("change-case", "5.4.4"));

export default define(
    <Workspace name="queue-npm" runtime="nodejs">
        <Package name="queue-npm" version="1.0.0" kind="app"
            compiler="tscl" compilerPath="./tools/Copeland.Cli"
            dependencies={{ values: [changeCase] }}>
            <Policies types={{ missingTypes: "ignore" }} />
            <Targets rows={[{
                name: "node",
                export: ".",
                entry: "src/Main.ts",
                runtime: "dist/main.js",
                deps: [changeCase],
                npmContracts: [{
                    package: "change-case",
                    exports: [{ name: "camelCase", parameters: ["string"], result: "string" }],
                }],
            }]} />
        </Package>
    </Workspace>,
);
```

The dependency tells TSPack what to resolve and lock. The `npmContracts` entry tells Copeland the type of the one
export you use: `camelCase` takes a string and returns a string. You don't need a `.d.ts` file, and you don't
declare the whole library, only the call your code makes. The real function has optional settings; the queue
asserts the one-argument form it needs. See the [change-case package](https://www.npmjs.com/package/change-case/v/5.4.4).

Save the project identity as `Queue.csproj`:

```xml
<Project Sdk="Microsoft.NET.Sdk" />
```

Save the workspace as `tsconfig.tsx`:

```tsx
import { defineTypeScriptWorkspace } from "copeland/workspace";

export default defineTypeScriptWorkspace({
    ownership: "partial",
    tscl: {
        project: "./Queue.csproj",
        include: ["src/**"],
        targets: {
            node: { backend: "javascript", runtime: "node" },
        },
    },
});
```

And the entry point as `src/Main.ts`. It looks exactly like a TypeScript import.

<!-- site language: copeland-npm -->
```ts
import { camelCase } from "change-case";

export function Main(): string {
    return camelCase("Ship the docs");
}
```

### Resolve, build and run

```console
tspack update
tspack sync
tspack build node
node dist/main.js
```

<!-- site language: output -->
```text
shipTheDocs
```

`update` resolves dependencies and writes the lockfile; commit it. `sync` reproduces that resolution on another
checkout. Build through TSPack so it hands the resolved contract to the compiler.

### What the compiler emitted

Open `dist/src/Main.js`. The import and the call survive as written:

<!-- site language: javascript -->
```js
import { camelCase } from "change-case";

function Main() {
    return camelCase("Ship the docs");
}

export { Main };
```

There's no wrapper and no runtime layer. Node resolves the import to the installed package, which must be present
where you run or deploy.

Pass `42` to `camelCase` and the build fails before Node runs. Remove the export from the contract and the import no
longer binds. The contract is an assertion about the package, so rerun your tests when you update the lockfile. A
JavaScript exception thrown by the package stays a host exception unless you handle it at the boundary.

A browser target needs a browser-compatible entry for the package; Node built-ins and native addons don't get
browser implementations from a manifest. TSPack has a separate
[browser materialization path](https://github.com/yuechen-li-dev/tspack/blob/c830bd678f3e74700f89851af4f394d5a4054012/docs/reviews/tspack-tscl-browser-m1.md)
that prepares package entries and an import map.

## 27. Use NuGet packages

On .NET, the queue can use Newtonsoft.Json to quote a task title. Keep the normal NuGet setup; call the library from
Copeland.

### Use a normal SDK project

The Copeland SDK package adds the compiler to the MSBuild pipeline. Newtonsoft.Json is an ordinary dependency, and
`CopelandCompile` lists the Copeland source. See the
[Newtonsoft.Json package](https://www.nuget.org/packages/Newtonsoft.Json/13.0.4).

```xml
<Project Sdk="Microsoft.NET.Sdk">
    <PropertyGroup>
        <OutputType>Exe</OutputType>
        <TargetFramework>net10.0</TargetFramework>
    </PropertyGroup>
    <ItemGroup>
        <PackageReference Include="Copeland.TS.Sdk" Version="0.1.0-preview.1" PrivateAssets="all" />
        <PackageReference Include="Newtonsoft.Json" Version="13.0.4" />
        <CopelandCompile Include="QueueJson.ts" />
    </ItemGroup>
</Project>
```

Save this as `QueueJson.ts`. `using` opens a CLR namespace, which may differ from the package ID.

<!-- site language: copeland-nuget -->
```ts
using Newtonsoft.Json;

export function Encode(title: string): string {
    return JsonConvert.ToString(title);
}
```

Call it from `Program.cs`. The SDK generates `Queue.Copeland.QueueJson` for the module, and C# calls it like any
other .NET method.

```csharp
using Queue.Copeland;

System.Console.WriteLine(QueueJson.Encode("Ship the docs"));
```

### Restore and run

```console
dotnet restore
dotnet run --no-restore
```

<!-- site language: output -->
```text
"Ship the docs"
```

### What the compiler emitted

NuGet picks the version and assets for the target framework. MSBuild passes the reference assemblies to Copeland,
which reads their metadata, checks the argument and selects the `string` overload. MSBuild then compiles the
generated C# together with `Program.cs`. Open `obj/Debug/net10.0/Copeland/QueueJson.g.cs`:

```csharp
return global::Newtonsoft.Json.JsonConvert.ToString(title);
```

A direct call to the library. No reflection, no marshalling, no Node process.

Constructors, readable properties and supported overloads also bind. When a CLR signature is too complex to
express, write a small C# wrapper with the simpler signature your module needs. Note that a CLR `null` or a thrown
CLR exception doesn't become an `Option` or Result automatically; convert at the boundary. See the
[CLR interop guide](https://github.com/yuechen-li-dev/Copeland/blob/101b5b3826f7fbf3f2f564036756bd8991d51b3b/docs/Copeland/authoring/copeland-typescript-guide.md#clr-interop).

A NuGet package written *for* Copeland can also ship a package contract that exposes named Copeland modules you
`import`. Its build-transitive targets hand the contract to Copeland on restore. See the
[Copeland NuGet package design](https://github.com/yuechen-li-dev/Copeland/blob/101b5b3826f7fbf3f2f564036756bd8991d51b3b/docs/Copeland/architecture/copeland-nuget-packages.md).

## 28. Use both ecosystems in one app

So far each package ran on its own runtime: npm on Node, NuGet on .NET. This chapter crosses the line. A .NET app
calls an npm package, and a Node app calls a NuGet library, through bridges Copeland generates from typed contracts.

### Four ways a package call can run

- **npm on Node**: a declared export contract and an ordinary ESM import.
- **NuGet on .NET**: `PackageReference`, CLR metadata, and a direct in-process call.
- **npm from .NET**: a generated Node guest. The contract describes inputs, result and application errors. The call
  is awaited, because the package runs in another process.
- **NuGet from Node**: a generated .NET worker. Select the package methods and declare any data shapes the CLR
  signatures leave open.

Portable code such as the queue rule builds for both targets unchanged. Package calls need compatible contracts and
the right runtime assets on each target.

### Run an npm package from .NET

Use the pinned [CopelandHello sample](https://github.com/yuechen-li-dev/Copeland/tree/e1a2773c830a1dbc2e68c7e06a7c32d13b593124/samples/copeland-ts/CopelandHello/CopelandHello).
Copy the project with its source, contract and lock, then save this `NuGet.Config` beside it, replacing the preview
path with your extracted `nuget` directory. Source mapping takes Copeland packages from the preview feed and
everything else from NuGet.org; the project-local cache keeps older builds of the preview out.

```xml
<configuration>
  <packageSources>
    <clear />
    <add key="preview" value="/path/to/copeland-preview/nuget" />
    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" />
  </packageSources>
  <packageSourceMapping>
    <packageSource key="preview"><package pattern="Copeland.TS.*" /></packageSource>
    <packageSource key="nuget.org"><package pattern="*" /></packageSource>
  </packageSourceMapping>
  <fallbackPackageFolders><clear /></fallbackPackageFolders>
</configuration>
```

```console
npm ci
dotnet restore --configfile NuGet.Config --packages obj/preview-packages
dotnet run --no-restore
```

```text
C# says hello to Copeland through System.String
lodash-es says: helloFromNpm
"helloFromNpm"
```

Two runtimes and two package ecosystems contributed to that output. The `CopelandNpmContract` names the locked lodash-es export and its data.
The SDK emits a Node guest and copies its dependency closure into the build. At runtime the .NET host starts Node and
sends the arguments as a framed TSON message; the guest calls lodash-es and replies. The app then hands the string to
Newtonsoft.Json, in-process. One program, written once, calling into both ecosystems with typed boundaries the
compiler checked.

A framed request costs serialization and a process hop, so keep high-frequency work inside one runtime. Ship the
whole publish directory, with Node on PATH.

### Call NuGet from Node and .NET

The pinned [Newtonsoft.Json round-trip sample](https://github.com/yuechen-li-dev/Copeland/tree/e1a2773c830a1dbc2e68c7e06a7c32d13b593124/samples/copeland-ts/nuget-roundtrip-m5)
goes the other way. Its `nuget-worker.json` selects exact overloads and declares the nested shipment record once.
From the restored signatures, the compiler generates the Copeland bindings, the CLR data contracts and the TSON
codecs.

```console
tscl nuget generate .
tscl build --standalone . --target node --result obj/node.json
tscl build --standalone . --target clr --result obj/clr.json
node dist/node/main.js
dotnet dist/clr/main.dll
```

Both builds print the serialized shipment after checking it decodes back to the expected values. The Node build
calls the .NET worker with a typed request; the .NET build calls the methods directly. The data includes nested
records, arrays, nullable fields, and present values such as zero and `false`, which are exactly the values ad-hoc
JSON bridges tend to get wrong.

The worker carries declared data shapes. Live CLR objects, arbitrary generic methods and JavaScript callbacks need
their own supported boundaries. Node deployment needs the worker directory and the .NET 10 runtime. See the
[package interop milestones](https://github.com/yuechen-li-dev/Copeland/blob/e1a2773c830a1dbc2e68c7e06a7c32d13b593124/docs/Copeland/architecture/copeland-package-interop-milestones.md)
for the tested surface.

# Part VIII: Beyond applications

Copeland TS has *profiles*: subsets of the language, plus a few profile-specific additions, for jobs other than
application logic. You've already used one. The views in Part III were written in the `TextDocuments` profile. This
part shows two more places the language runs, both of which you can inspect today.

## 29. This book is a Copeland program

Every page you've read was produced by Copeland. The book's chapters are Copeland TSX functions that return a
`Document`. Here is the beginning of the book's index page, from `docs-compiler/src/pages/book/Book.tsx`:

```tsx
export function Book(): Document {
    return <Document>
        <Paragraph>This book is for developers who already write JavaScript or TypeScript. It assumes you know functions, modules, and how to run a Node program. Start by compiling a small Copeland program, then learn the types and control flow you’ll use in an interactive UI.</Paragraph>
```

The site generator around the chapters is Copeland too. It plans routes, builds the navigation from a typed page
table, and renders each article. Rendering can fail, so it says so in its signature, with the Result type from
chapter 7:

```ts
export function RenderArticle(plan: PagePlan, parts: DocumentPart[]): StaticFile ! string {
```

A malformed route is a build error with a message, not a 404 discovered after publishing. Even the site's
stylesheet is generated from typed Copeland records rather than written as CSS by hand.

That's the argument of this book applied to itself. Documentation is usually the least-checked code in a project:
prose in Markdown, examples that drift from the code they describe. Here the pages are typed values, and the
examples are tests. `scripts/check-book-examples.mjs` reads the book's documents through the same generated site
module, finds every Copeland program, builds it for **both** the Node and CLR targets, runs each build, and compares
what it prints with the output shown on the page. A chapter can't show a program without its expected output, and an
example that drifts from the compiler fails the check on both runtimes. Every "both builds print the same output" in
this book is enforced, not claimed.

**TODO:** a short walkthrough of adding a page: declare the page in `Site.ts`, write its `Document`, build, and watch
the navigation update. That's the best possible "Writing docs" example, and it already exists as a page
(`/copeland-ts/writing-docs/`).

## 30. Shaders in the same language

Copeland's GPU profile, called Visual TypeScript, compiles to GPU shaders: HLSL and SPIR-V for Vulkan, and WGSL for
WebGPU in the browser. Aurelian, the game engine in the Copeland repository, writes its renderer in it. Here are two
functions from its tone-mapping pass, `src/Aurelian/Aurelian.Shaders/Assets/PostProcessing/ToneMapColor3D.v.ts`:

```ts
function Filmic(x: f32): f32 {
    let limited: f32 = Min(x, 60000.0);
    return Clamp((limited * (2.51 * limited + 0.03)) / (limited * (2.43 * limited + 0.59) + 0.14), 0.0, 1.0);
}
function EncodeSrgb(x: f32): f32 {
    if (x <= 0.0031308)
    {
        return x * 12.92;
    }
    return 1.055 * Pow(x, 1.0 / 2.4) - 0.055;
}
```

You can read that without knowing anything about shaders. The profile has GPU scalar and vector types (`f32`,
`u32`, `float4`), GPU intrinsics such as `Min`, `Clamp` and `Pow`, and its own binding rule: `const` is a
compile-time constant, `let` an immutable runtime value and `var` a mutable local. Everything else, including
functions, `if`, typed parameters and generics, is the language you've been writing.

The WGSL backend is a managed .NET assembly with no native shader compiler behind it. It has been qualified running
inside browser WebAssembly, producing shaders that executed on WebGPU in Edge.

Why this matters even if you never write a shader: it's evidence that Copeland's design isn't tied to one runtime
model. The same frontend, binder and type system target JavaScript, C#, and GPU code, because the language defines
its own semantics and treats each runtime as a backend.

See the [Visual TypeScript language guide](https://github.com/yuechen-li-dev/Copeland/blob/b63aa03e/docs/Aurelian/visual-typescript-language-port.md)
and the [WGSL backend release notes](https://github.com/yuechen-li-dev/Copeland/blob/b63aa03e/docs/release/VD-WGSL-X0.md).

**Check:** pin these two links to a full commit hash, and confirm the WGSL qualification wording against
`VD-WGSL-X0.md` ("Accepted, 2026-10-05, for the existing bounded graphics profile").

## TODO chapters

These features are in the compiler and referenced by the book, but not taught:

- **TSON**: Copeland's typed data notation, used for assets and for the cross-runtime messages in chapter 28. A
  chapter should load a TSON file into records and show the schema check.
- **Record table changes and identities**: the table chapters in the language docs (`copeland-ts-table-changes.md`,
  `copeland-ts-table-identities-m0.md`).
- **Native `int64`**: `copeland-ts-native-int64.md`. One paragraph in chapter 3 would do.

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
