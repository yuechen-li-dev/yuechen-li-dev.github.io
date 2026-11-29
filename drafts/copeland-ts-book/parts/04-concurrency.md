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

{{code AsyncEstimates 1}}

{{code AsyncEstimates 2}}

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

{{code StaleResponses 1}}

{{code StaleResponses 2}}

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

{{code StateAndEffects 1}}

{{code StateAndEffects 2}}

Effects as data is a good idea: you can test the decision without a network. But the state machine itself is
implicit. Nothing declares which events each state accepts, and nothing stops a later edit from adding a transition
out of a finished state.

### Declare the transitions

In a `flow`, the `board` holds data that survives across events. Each `state` lists the events it accepts, guarded
with `when`, and the arrow names the next state. Exactly one state is `initial`.

{{code StateAndEffects 3}}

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

{{code StateAndEffects 4}}

Use the single-file JavaScript emitter, append the harness, and run it (PowerShell):

{{code StateAndEffects 5}}

The stale reply is `Unhandled`, and a reply after completion is `Terminal`. Those are the two bugs from chapter 19,
and here the runtime reports them for you.

### Flows you step yourself

A `flow` can also describe work the caller advances. Parentheses after the name declare its inputs, and each `step`
runs one state body and returns a new frame.

{{code StateAndEffects 6}}

{{code StateAndEffects 7}}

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

{{code BatchEstimates 1}}

{{code BatchEstimates 2}}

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
