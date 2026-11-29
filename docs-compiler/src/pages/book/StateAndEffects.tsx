export function StateAndEffects(): Document {
    return <Document>
        <Paragraph>A reducer handles a screen whose events keep coming. A single article load is different: it has a beginning, a middle and an end. It starts, waits, and ends with a title or an error. After it ends, a second reply has nowhere to go. A Copeland `flow` declares those phases and transitions so the compiler can check them.</Paragraph>
        <Heading level="2">The TypeScript version</Heading>
        <Paragraph>A union of states, a union of events and a switch. When a transition needs outside work, the reducer returns a description of it, and the caller performs it.</Paragraph>
        <CodeBlock language="typescript">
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
        </CodeBlock>
        <CodeBlock language="output">
readTitle loading ready
        </CodeBlock>
        <Paragraph>Effects as data is a good idea: you can test the decision without a network. But the state machine itself is implicit. Nothing declares which events each state accepts, and nothing stops a later edit from adding a transition out of a finished state.</Paragraph>
        <Heading level="2">Declare the transitions</Heading>
        <Paragraph>In a `flow`, the `board` holds data that survives across events. Each `state` lists the events it accepts, guarded with `when`, and the arrow names the next state. Exactly one state is `initial`.</Paragraph>
        <CodeBlock language="copeland-fragment">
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
        </CodeBlock>
        <Paragraph>Follow `Received`. In `Idle` there's no edge for it, so it does nothing. In `Loading`, the guard compares IDs; if it passes, the board update and the move to `Ready` commit together. Entering `Ready` finishes the session with the title (`finish`); entering `Failed` ends it with the error type declared after `!` (`fail`).</Paragraph>
        <Paragraph>The compiler checks every target state, every payload type and the values passed to `finish` and `fail`. The flow's signature, {"-> string ! string"}, is a Result type: a flow is a typed computation that ends in success or failure.</Paragraph>
        <Heading level="2">The host runs the effects</Heading>
        <Paragraph>In the TypeScript version the host interprets a `readTitle` description. With a flow, the host sends `Start`, and if the transition is accepted it begins the request, then delivers `Received` or `Rejected`. I/O and scheduling stay in the host; every transition is a synchronous, checkable decision.</Paragraph>
        <Heading level="2">Test the flow from Node</Heading>
        <Paragraph>The generated JavaScript gives each event its own sender, and each send reports what happened: `Transitioned`, `Unhandled`, `Completed`, `Failed` or `Terminal`. The test injects the request function, so it runs without a server.</Paragraph>
        <CodeBlock language="javascript">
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
        </CodeBlock>
        <Paragraph>Use the single-file JavaScript emitter, append the harness, and run it (PowerShell):</Paragraph>
        <CodeBlock language="powershell">
tscl compile ArticleLoad.ts --emit javascript --out flow.generated.mjs
Get-Content flow.generated.mjs, effect-check.mjs | Set-Content flow.test.mjs
node --test flow.test.mjs
        </CodeBlock>
        <Paragraph>The stale reply is `Unhandled`, and a reply after completion is `Terminal`. Those are the two cases from [Handle out-of-order responses](/copeland-ts/book/stale-ui-responses/), and here the runtime reports them for you.</Paragraph>
        <Heading level="2">Flows you step yourself</Heading>
        <Paragraph>A `flow` can also describe work the caller advances. Parentheses after the name declare its inputs, and each `step` runs one state body and returns a new frame.</Paragraph>
        <CodeBlock language="copeland">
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
        </CodeBlock>
        <CodeBlock language="output">
Preview: Patterns in UI
        </CodeBlock>
        <Paragraph>Event flows like `ArticleLoad` advance when events arrive. Execution flows like `Preview` advance when you step them. Choose by what drives the work.</Paragraph>
        <Heading level="2">Reducer or flow?</Heading>
        <Paragraph>Use a reducer for a screen that keeps receiving events. Use a flow for work with named phases where legal transitions depend on the phase. A screen can use both: a reducer for the selected article, a flow for each load. Component-local `state`, `on` and `effect` follow a separate [component contract](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/language/components.md).</Paragraph>
    </Document>;
}
