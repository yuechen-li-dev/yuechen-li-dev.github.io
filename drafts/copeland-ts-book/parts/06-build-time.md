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

{{code GenericsTemplates 1}}

{{code GenericsTemplates 2}}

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

{{code GenericsTemplates 3}}

Materialize it:

{{code GenericsTemplates 4}}

{{code GenericsTemplates 5}}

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

{{code StaticEvaluation 1}}

{{code StaticEvaluation 2}}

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
