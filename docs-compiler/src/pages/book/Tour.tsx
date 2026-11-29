export function Tour(): Document {
    return <Document>
        <Paragraph>This short program gives a task a priority and prints what happens when you promote it. You can read it now and run it after [making your first project](/copeland-ts/book/first-program/): replace `src/Hello.ts` with the sample and build either the Node or CLR target.</Paragraph>
        <CodeBlock language="copeland">
record Task {
    title: string;
    priority: int;
}

function Promote(task: Task, step: int): Task ! string {
    if (step <= 0) {
        return err("Priority must increase.");
    }
    return ok(task with { priority: task.priority + step });
}

function describe(selection: Option<Task>): string {
    return match selection {
        Some(task) => `${task.title}: ${task.priority}`,
        None => "No task selected.",
    };
}

function ReadPromotion(task: Task, step: int): string {
    return match Promote(task, step) {
        ok(next) => describe(Some(next)),
        err(message) => message,
    };
}

export function Main(): string {
    const task: Task = { title: "Ship the docs", priority: 4 };
    return String.Join([
        describe(Some(task)),
        ReadPromotion(task, 1),
        describe(Some(task)),
        describe(None),
        ReadPromotion(task, 0),
    ], String.FromCode(10));
}
        </CodeBlock>
        <CodeBlock language="output">
Ship the docs: 4
Ship the docs: 5
Ship the docs: 4
No task selected.
Priority must increase.
        </CodeBlock>
        <Heading level="2">Read the two kinds of outcomes</Heading>
        <Paragraph>The first three lines are old, new, and old again. `with` changed only the replacement value, so a screen or test holding the original still sees 4. In a reducer, that lets you pass the next model along while keeping the previous model available.</Paragraph>
        <Paragraph>An `Option` answers whether there is a task to describe. A `Result` answers whether a requested change succeeded and carries the reason if it did not. Those are separate questions: having no selection is normal, while promoting by zero violates the rule. Because each `match` must cover the cases its input can produce, neither outcome has to hide in an exception or a default branch.</Paragraph>
    </Document>;
}
