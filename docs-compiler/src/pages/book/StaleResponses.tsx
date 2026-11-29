export function StaleResponses(): Document {
    return <Document>
        <Paragraph>A user selects article A, then B before A's response arrives. If A's response is slow and lands last, a naive panel shows A while the user asked for B. Every UI that loads data has this bug somewhere, usually reported as "sometimes the wrong item shows up".</Paragraph>
        <Paragraph>The fix is to give each load an identity and make the reducer accept a response only if its identity is still current.</Paragraph>
        <Heading level="2">Give a load an identity</Heading>
        <Paragraph>Allocate an ID when a selection starts a request, and put it in the loading state. The host sends the same ID back with the outcome. `Model.nextRequest` survives every phase, so it lives in a record beside the panel. The active ID belongs specifically to `Panel.Loading`; once an outcome is accepted, the panel leaves that case and the ID is gone.</Paragraph>
        <CodeBlock language="copeland">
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
        </CodeBlock>
        <CodeBlock language="output">
Loading request 1
Loading request 2
Loading request 2
Loading request 2
Article B
Article B
Could not load: Connection lost
        </CodeBlock>
        <Heading level="2">Two ways a response is ignored</Heading>
        <Paragraph>The trace tries two outcomes for request 1 from the same starting point, just after request 2 started. Both leave request 2 on screen: the IDs differ. Request 2 then succeeds. A duplicate response with ID 2 changes nothing, because the panel is no longer loading. Request 3 fails while active, so its error shows.</Paragraph>
        <Paragraph>Look at how the test is built. `second` is a value, and immutable, so the program feeds it two different completions and gets two independent results. That's the payoff from [using immutable records](/copeland-ts/book/records-and-collections/): a prefix of a trace is a fixture you can branch from as many times as you like.</Paragraph>
        <Heading level="2">Carry the ID across the host boundary</Heading>
        <Paragraph>The host uses the article key to choose *what* to fetch and the captured request ID to identify *this attempt*. The same article can be selected twice and get two IDs. Dispatch the captured ID when the promise settles; reading the latest ID at completion would label an old response as new and defeat the check. Cancelling a superseded request saves work, but keep the check: a response can already be queued when you cancel.</Paragraph>
        <Paragraph>Try delivering request 2's success before request 1's. B stays visible either way. In a real suite, assert the state case and its data directly; display text is easy to read but different states can share copy.</Paragraph>
    </Document>;
}
