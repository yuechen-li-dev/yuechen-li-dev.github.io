export function Enums(): Document {
    return <Document>
        <Paragraph>A queued task is ready to start. A blocked task has a reason. A completed task has a result. That's a choice among cases where each case carries different data. A record can't express it well, because a record puts the same fields on every value. A payload enum can.</Paragraph>
        <Paragraph>This is the feature most TypeScript developers miss first once they've used it. It replaces the `kind` field pattern, and it makes the compiler responsible for finding every place a new case needs handling.</Paragraph>
        <Heading level="2">Each case brings its own data</Heading>
        <Paragraph>Read the declaration as a contract. `Queued` is complete on its own. `Blocked` needs a reason. `Complete` needs a result string that means something else entirely. Picking a case and supplying its data happen together: `TaskStatus.Blocked("waiting for review")`.</Paragraph>
        <CodeBlock language="copeland">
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
        </CodeBlock>
        <CodeBlock language="output">
Blocked: waiting for review / Blocked: waiting for review
        </CodeBlock>
        <Paragraph>In `Blocked(reason)`, the pattern checks the case and binds its data in one step. `reason` exists only in that arm, so there's no way to read a reason from a task that doesn't have one.</Paragraph>
        <Heading level="2">match and switch are the same construct</Heading>
        <Paragraph>The two functions above do exactly the same work. `match` and `switch` are interchangeable spellings: both evaluate the subject once, pick one arm, bind its payload and check that every case is covered. The `case` prefix is optional with either. Use `match` when you're taking a value apart and `switch` when you're dispatching events; that's a convention, not a rule.</Paragraph>
        <Paragraph>If you know TypeScript's `switch`, note what's gone: there are no colon labels, no fall-through, and no `break`. An arm runs and the construct finishes.</Paragraph>
        <Heading level="2">Let the compiler find every reader</Heading>
        <Paragraph>Add a `Cancelled` case to the enum and build before changing anything else. The build fails, and `obj/build.json` names both description functions. In a real codebase that list might include a renderer, a scheduler and a report, and each needs its own answer for what cancellation means. The compiler has produced your to-do list.</Paragraph>
        <Paragraph>TypeScript can get close with a discriminated union and a `never` check in every `default` branch, as [Model a loading screen](/copeland-ts/book/model-ui-state/) shows. In Copeland it's the language, not a discipline you have to remember in every switch. The pairing of payload enums and exhaustive match comes from Rust.</Paragraph>
    </Document>;
}
