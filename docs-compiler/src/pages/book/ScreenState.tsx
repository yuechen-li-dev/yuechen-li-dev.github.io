export function ScreenState(): Document {
    return <Document>
        <Paragraph>The details panel loads an article when you select one. Before a selection it prompts. While the request runs it shows progress. When it finishes it shows the title, or an error with a retry.</Paragraph>
        <Heading level="2">The bug this chapter prevents</Heading>
        <Paragraph>Suppose the panel stores `isLoading`, an optional `title` and an optional `error`. What should it show when all three are set? A refresh of an article you can already read? A failure with a leftover title? The fields allow it, so every renderer has to decide, and they won't all decide the same way. That's eight combinations for what is really four screens.</Paragraph>
        <Paragraph>The fix is to model the four screens, not the three fields.</Paragraph>
        <Heading level="2">The TypeScript version</Heading>
        <Paragraph>A [discriminated union](https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions) does it with a literal `kind` on each case.</Paragraph>
        <CodeBlock language="typescript">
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
        </CodeBlock>
        <CodeBlock language="output">
Choose an article
Loading...
Patterns in UI
Could not load: Timed out
        </CodeBlock>
        <Paragraph>It works, and the `never` assignment in `default` makes the switch exhaustive. But exhaustiveness is a pattern you have to remember in every switch, and the `kind` strings are a convention every constructor has to spell correctly.</Paragraph>
        <Heading level="2">The Copeland version</Heading>
        <Paragraph>The enum declares the four cases and their data in one place. `match` checks coverage itself.</Paragraph>
        <CodeBlock language="copeland">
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
        </CodeBlock>
        <CodeBlock language="output">
Choose an article
Loading...
Patterns in UI
Could not load: Timed out
        </CodeBlock>
        <Paragraph>Read {"Ready(title) => title"} in two steps: the pattern selects the case and binds its string; the expression uses it. There's nothing to remember. The constructor `Panel.Ready` requires its string, and the match must cover every case.</Paragraph>
        <Heading level="2">Change the model and follow the compiler</Heading>
        <Paragraph>Product asks for a change: refreshing a loaded article should keep the title visible with a small progress indicator. Add `Refreshing(previousTitle: string)` and build before touching anything else. The compiler reports the missing case in `ViewText`. Add the arm, call it from `Main`, and you're done. `Refreshing` now *promises* the data needed to keep the old view on screen; there's no way to construct a refreshing panel without it.</Paragraph>
        <Paragraph>Use a record for data that varies independently of the case. Whether the panel is expanded is true in every phase, so an `expanded` flag belongs beside the panel in a record. A case can also carry a record: if `Ready` needs a title, body and author, give it an article record.</Paragraph>
    </Document>;
}
