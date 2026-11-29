export function UiEvents(): Document {
    return <Document>
        <Paragraph>The screen's type says what can be shown. Now decide how it changes. A click asks for an article. A response brings a title or an error. A retry asks to start over. They arrive at different times, and what each one should do depends on what the panel is showing when it arrives.</Paragraph>
        <Heading level="2">A reducer routes events</Heading>
        <Paragraph>A reducer answers one question: given the current state and one event, what's the next state? The event picks the rule. The current state decides whether the rule changes anything. A retry while failed starts loading again; a retry while showing an article does nothing.</Paragraph>
        <Paragraph>In TypeScript, a union names each event and a switch routes it.</Paragraph>
        <CodeBlock language="typescript">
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
        </CodeBlock>
        <CodeBlock language="output">
idle failed loading
        </CodeBlock>
        <Callout>Zustand shows how little machinery this needs. Its core store keeps the current value, applies updates and notifies subscribers. The optional Redux middleware feeds each action to the reducer you provide. Your application owns the switch and its rules. [Store source](https://github.com/pmndrs/zustand/blob/main/src/vanilla.ts) · [Redux middleware source](https://github.com/pmndrs/zustand/blob/main/src/middleware/redux.ts).</Callout>
        <Heading level="2">Events and states are different enums</Heading>
        <Paragraph>In Copeland, give the panel's states and its incoming events separate enums. `Panel.Loading` means the panel is waiting. `PanelEvent.Requested` means something happened that *might* start a load. Whether a received title becomes `Panel.Ready` is the reducer's decision.</Paragraph>
        <Paragraph>In this first version the panel starts one request at a time. It accepts the first click while idle, a retry only after failure, and a completion only while loading. Every other event leaves the panel as it was.</Paragraph>
        <CodeBlock language="copeland">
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
        </CodeBlock>
        <CodeBlock language="output">
Choose an article
Loading...
Could not load: Timed out
Loading...
Patterns in UI
Patterns in UI
        </CodeBlock>
        <Heading level="2">Two decisions, read separately</Heading>
        <Paragraph>`Update` asks *what happened?* It takes the message out of a rejection and proposes a failed panel. `Complete` asks *can the current panel accept that?* Only a loading panel can. `Ready(_)` matches a ready panel without binding its title, because that arm returns the panel unchanged.</Paragraph>
        <Paragraph>Both matches name every case. Add an event and `Update` won't compile until it handles it. Add a panel state and every match that decides what to display or accept needs a decision. The retry button's enabled state can come from the same panel value, which keeps the controls and the rules tied to one model.</Paragraph>
        <Heading level="2">Why this is worth it</Heading>
        <List>
            <Item>
                <Paragraph>**One place for the rules.** A click, a keyboard shortcut and a response handler all send events through the same function. "Retry is only legal after failure" is written once.</Paragraph>
            </Item>
            <Item>
                <Paragraph>**Bugs become reproducible values.** To debug an unexpected screen, read the event and the state it arrived in. To reproduce it, call `Update` with those two values. No browser, server or timer needed.</Paragraph>
            </Item>
            <Item>
                <Paragraph>**The same trace runs on both runtimes.** The example builds for Node and .NET and prints the same six lines. The first shows an early result leaving the panel idle; the last shows a stray retry leaving the article visible.</Paragraph>
            </Item>
            <Item>
                <Paragraph>**Ignoring an event is free.** An ignored event returns the existing value. A store that compares references can skip notifying subscribers.</Paragraph>
            </Item>
        </List>
        <Paragraph>The host does the side effects: it starts the fetch when a request is accepted and dispatches the outcome when it finishes. The reducer stays synchronous and pure. Try sending a second `Requested` while loading and compare the before and after.</Paragraph>
        <Paragraph>So far `Loading` only says a request is pending. The browser version also gives each load an identity, which [Handle out-of-order responses](/copeland-ts/book/stale-ui-responses/) works through.</Paragraph>
    </Document>;
}
