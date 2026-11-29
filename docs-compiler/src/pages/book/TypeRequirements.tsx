export function TypeRequirements(): Document {
    return <Document>
        <Paragraph>The queue can schedule tasks and reminders. A task has a title and an estimate; a reminder has a message and an estimate. The scheduling rule only cares about the estimate. You want the two kinds of data to stay distinct types, and one rule that works for both.</Paragraph>
        <Heading level="2">The TypeScript version</Heading>
        <Paragraph>TypeScript uses the interface directly as a parameter type, and any compatible object passes.</Paragraph>
        <CodeBlock language="typescript">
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
        </CodeBlock>
        <CodeBlock language="output">
Task: schedule today
Reminder: defer
        </CodeBlock>
        <Heading level="2">Aliases name, records identify</Heading>
        <Paragraph>`type Minutes = int` gives `int` another name. It documents intent and shortens repeated types, but it has the same identity as `int`, so `5` passes wherever `Minutes` is expected. When data needs an identity of its own, declare a `record`, as `QueueTask` and `Reminder` do below.</Paragraph>
        <Heading level="2">Interfaces are requirements, not storage</Heading>
        <Paragraph>In Copeland an interface is a constraint on a type parameter. {"FitsToday<T extends HasEstimate>"} reads "for any concrete type T that has a readable `estimate`". At each call, Copeland checks the concrete type and keeps it: the function receives a real `QueueTask` or `Reminder`, not an anonymous shape. Records don't need an `implements` clause, and extra fields are fine.</Paragraph>
        <CodeBlock language="copeland">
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
        </CodeBlock>
        <CodeBlock language="output">
Task: schedule today
Reminder: defer
        </CodeBlock>
        <Paragraph>Inside `FitsToday`, the constraint guarantees `item.estimate` and nothing else. Reading `item.title` would fail, because `Reminder` has a message instead. You get structural flexibility exactly where you ask for it, at a generic boundary, and nominal identity everywhere else. See the [interface guide](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/authoring/copeland-typescript-guide.md#interfaces-are-constraints-not-storage-types).</Paragraph>
        <Paragraph>Rename the reminder's field to `duration` and the call fails, because `Reminder` no longer meets the requirement.</Paragraph>
    </Document>;
}
