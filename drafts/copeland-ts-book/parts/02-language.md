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

{{code Values 1}}

{{code Values 2}}

Two things in that program are quietly doing extra work. `number` is a double, so the slot count needs
`Math.floor` to stay whole. And nothing stops a caller from passing `2.5` minutes, or from writing `if (estimate)`
and treating zero as false and `-3` as true.

### The Copeland version

Copeland has `int`, a signed 32-bit integer, alongside `number`, its double-precision float. An unannotated literal
like `5` is an `int`; a literal like `5.0` is a float. The rule takes whole minutes, so it says so.

{{code Values 3}}

{{code Values 4}}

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

{{code Records 1}}

{{code Records 2}}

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

{{code Records 3}}

That prints `4 / 5`. Copeland makes the C# behavior the default and applies it identically on Node and .NET.

### Keep the queue before and after a promotion

This program builds two queues, before and after a promotion, and lists the urgent titles in each.

{{code Records 4}}

{{code Records 5}}

Both queues share `other` unchanged. `with` treats untouched fields the same way: they carry the same values into
the new record. Because nothing can mutate them, sharing is always safe, and the runtime never has to copy
defensively. To change a nested record, build its replacement with `with`, then use it in the outer `with`.

Now try to mutate the task directly. Replace the body of `Promote` with these lines:

{{code Records 6}}

The compiler rejects the assignment, even if you first put the task in a `let` variable. A `let` lets you rebind a
name to a different value; it never lets you change a value.

### Build arrays with a mutable list

`Task[]` is an ordered, immutable array. You can read its `length`, index it with an `int` (bounds are checked), and
walk it with `for...of`.

When you discover elements as you go, build them in a `MutableList` and call `freeze()`. `freeze()` copies the
current contents into an immutable array. The builder stays usable, so each snapshot is independent.

{{code Records 7}}

{{code Records 8}}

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

{{code RecordTables 1}}

`Tasks.rows()` reads those columns as a sequence of typed rows without copying them into an array of objects. You can
also write the initializer one task per line, as below; the compiler organizes it into the same columns. Either way,
`key id: int` says IDs identify rows and must be unique.

### Filter, project and summarize

If you know `filter` and `map`, the query reads naturally. Copeland uses LINQ's names: `where` keeps rows that pass a
predicate, in order; `select` turns rows into the values you want; `summarize` reduces them to a typed record.

{{code RecordTables 2}}

{{code RecordTables 3}}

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

{{code Enums 1}}

{{code Enums 2}}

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

{{code Fallibility 1}}

{{code Fallibility 2}}

Look at the signatures. `validateName` and `queueLabel` both say they return `string`. Neither says it can throw;
you learn that from documentation or by reading the body. The `catch` variable is `unknown` because JavaScript lets
you throw anything. You *can* put failure in a TypeScript return type with a discriminated union, but nothing
encourages it and the standard library doesn't do it.

### Absence is an Option

Copeland has no ambient `null` or `undefined`. A function that returns `string` returns a string. A function that
might not have one returns `Option<string>`, which is exactly one of two cases: `Some(value)` or `None`.

{{code Fallibility 3}}

{{code Fallibility 4}}

Matching opens the Option. In the `Some(name)` arm, `name` is an ordinary string, available only there. When all you
need is a default, `??` says it directly, and it only uses the fallback for `None`; `Some("")` still wins.

Optional record fields use the same model: `nickname?: string` is an `Option<string>`, and leaving it out supplies
`None`. See the [optional values reference](https://github.com/yuechen-li-dev/Copeland/blob/2490894430af407b9ebefcf648a12008d9c8ba16/docs/Copeland/language/copeland-ts-option.md)
for `?.` and the shorthand. When a JavaScript API uses `null` or `undefined` for absence, translate it into an
Option at the interop boundary, and the rest of your Copeland code never sees a sentinel.

### Failure is a Result

A Result has two cases: `ok(value)` and `err(error)`. Copeland writes the type `T ! E`, read "a T on success, or an E
on failure". The notation comes from Oct; Rust spells the same idea `Result<T, E>`.

{{code Fallibility 5}}

A Result is an ordinary value. You can store it, pass it, return it or match on it.

### Handle the error, or let it travel

Give the queue an error enum so callers can tell an empty name from a reserved one. A request can also ask for a
preview, which never fails.

{{code Fallibility 6}}

{{code Fallibility 7}}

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

{{code Classes 1}}

{{code Classes 2}}

`saved` was taken before the reservation, and it changed anyway, because it's the same object. That's what you want
when everyone must see the latest state. It's not what you want when you're comparing two scheduling choices, or
keeping the budget from before a change.

### Construct a complete value, or an error

A Copeland class is an immutable, named type with a constructor and associated functions. There's no inheritance and
no `this`. `TimeBudget(30)` calls the constructor, and because the constructor returns `TimeBudget ! BudgetError`,
an invalid limit is a typed error rather than an exception.

{{code Classes 3}}

{{code Classes 4}}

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

{{code TypeRequirements 1}}

{{code TypeRequirements 2}}

### Aliases name, records identify

`type Minutes = int` gives `int` another name. It documents intent and shortens repeated types, but it has the same
identity as `int`, so `5` passes wherever `Minutes` is expected. When data needs an identity of its own, declare a
`record`, as `QueueTask` and `Reminder` do below.

### Interfaces are requirements, not storage

In Copeland an interface is a constraint on a type parameter. `FitsToday<T extends HasEstimate>` reads "for any
concrete type T that has a readable `estimate`". At each call, Copeland checks the concrete type and keeps it: the
function receives a real `QueueTask` or `Reminder`, not an anonymous shape. Records don't need an `implements`
clause, and extra fields are fine.

{{code TypeRequirements 3}}

{{code TypeRequirements 4}}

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

{{code Modules 1}}

The entry module imports the public function and assembles the output.

{{code Modules 2}}

{{code Modules 3}}

Remove `export` from `QueueLabel` and rebuild to see the import fail, then restore it. The private predicate can
change freely while callers keep the same typed interface.

### One source, two runtimes

The workspace from chapter 1 declared two targets. Build both:

{{code Modules 4}}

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

{{code Modules 5}}

{{code Modules 6}}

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
