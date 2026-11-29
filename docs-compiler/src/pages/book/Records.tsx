export function Records(): Document {
    return <Document>
        <Paragraph>A task has a title and a priority. Imagine a list of tasks on screen when a user promotes one. The view needs the new priority. An undo action, a test, or another part of the screen may still need the old one. Whether both versions can exist depends on how you represent the task.</Paragraph>
        <Paragraph>This chapter shows the most important difference between Copeland and TypeScript: values don't change after they're made.</Paragraph>
        <Heading level="2">The TypeScript version</Heading>
        <Paragraph>A `type` alias names the shape of an object. Watch the two names for the original task: `task` allows writes, and `oldView` is read-only through its type. Both point at the same object.</Paragraph>
        <CodeBlock language="typescript">
type Task = {
    title: string;
    priority: number;
};

function promote(task: Readonly<Task>): Task {
    return { ...task, priority: task.priority + 1 };
}

const task: Task = { title: "Write tests", priority: 4 };
const oldView: Readonly<Task> = task;
const promoted = promote(task);

console.log("After spread, original: " + oldView.priority + ", copy: " + promoted.priority);

task.priority = 5;
console.log("After mutation, old view: " + oldView.priority);
        </CodeBlock>
        <CodeBlock language="output">
After spread, original: 4, copy: 5
After mutation, old view: 5
        </CodeBlock>
        <Paragraph>The spread made a copy, so the original kept priority 4. Then the assignment changed the original object itself, and `oldView`, which was promised to be read-only, now reads 5. {"Readonly<T>"} checks writes through one name. It says nothing about other names for the same object. That's the bug behind a stale undo entry or a test fixture that another test modified.</Paragraph>
        <Heading level="2">Records are immutable and nominal</Heading>
        <Paragraph>A Copeland `record` names a fixed set of fields and is a type of its own. A `Task` and a separately declared `DraftTask` are different types even with identical fields: Copeland types are *nominal*, not structural.</Paragraph>
        <Paragraph>Fields are fixed once the record is built. To promote a task, write {"task with { priority: ... }"}. The compiler checks that the field exists and that the new value is an `int`, and the expression produces a new `Task`. The old one is untouched. There is no second name through which it can change, because nothing can change it.</Paragraph>
        <Paragraph>The design borrows from two places. A Rust `struct` gives named, typed fields, but allows in-place updates through a mutable binding or borrow. That is right when you mean to edit a value in place; it is a different promise from keeping both versions. C#'s `readonly record struct` gives immutability and the `with` expression Copeland reuses:</Paragraph>
        <CodeBlock language="csharp">
var original = new QueueTask("Write tests", 4);
var promoted = original with { Priority = original.Priority + 1 };
System.Console.WriteLine($"{original.Priority} / {promoted.Priority}");

readonly record struct QueueTask(string Title, int Priority);
        </CodeBlock>
        <Paragraph>That prints `4 / 5`. Copeland makes the C# behavior the default and applies it identically on Node and .NET.</Paragraph>
        <Heading level="2">Keep the queue before and after a promotion</Heading>
        <Paragraph>This program builds two queues, before and after a promotion, and lists the urgent titles in each.</Paragraph>
        <CodeBlock language="copeland">
record Task {
    title: string;
    priority: int;
}

function Promote(task: Task): Task {
    return task with { priority: task.priority + 1 };
}

function UrgentTitles(tasks: Task[]): string[] {
    const titles = MutableList<string>();
    for (const task of tasks) {
        if (task.priority >= 5) {
            titles.append(task.title);
        }
    }

    return titles.freeze();
}

function DescribeUrgent(tasks: Task[]): string {
    const titles: string[] = UrgentTitles(tasks);
    if (titles.length == 0) {
        return "none";
    }

    return String.Join(titles, ", ");
}

export function Main(): string {
    const original: Task = { title: "Write tests", priority: 4 };
    const other: Task = { title: "Publish guide", priority: 2 };
    const before: Task[] = [original, other];
    const promoted: Task = Promote(original);
    const after: Task[] = [promoted, other];
    const originalPriority: int = before[0].priority;
    const promotedPriority: int = after[0].priority;

    return String.Join([
        `Original priority: ${originalPriority}`,
        `Promoted priority: ${promotedPriority}`,
        "Urgent before: " + DescribeUrgent(before),
        "Urgent after: " + DescribeUrgent(after),
    ], String.FromCode(10));
}
        </CodeBlock>
        <CodeBlock language="output">
Original priority: 4
Promoted priority: 5
Urgent before: none
Urgent after: Write tests
        </CodeBlock>
        <Paragraph>Both queues share `other` unchanged. `with` treats untouched fields the same way: they carry the same values into the new record. For these immutable Copeland values, sharing does not introduce a second path for mutation. To change a nested record, build its replacement with `with`, then use it in the outer `with`.</Paragraph>
        <Paragraph>Now try to mutate the task directly. Replace the body of `Promote` with these lines:</Paragraph>
        <CodeBlock language="text">
task.priority = task.priority + 1;
return task;
        </CodeBlock>
        <Paragraph>The compiler rejects the assignment, even if you first put the task in a `let` variable. A `let` lets you rebind a name to a different value; it never lets you change a value.</Paragraph>
        <Heading level="2">Build arrays with a mutable list</Heading>
        <Paragraph>`Task[]` is an ordered, immutable array. You can read its `length`, index it with an `int` (bounds are checked), and walk it with `for...of`.</Paragraph>
        <Paragraph>When you discover elements as you go, build them in a `MutableList` and call `freeze()`. `freeze()` copies the current contents into an immutable array. The builder stays usable, so each snapshot is independent.</Paragraph>
        <CodeBlock language="copeland">
export function Main(): string {
    const titles = MutableList<string>();
    titles.append("Write tests");
    const before: string[] = titles.freeze();

    titles.append("Publish guide");
    const after: string[] = titles.freeze();

    return String.Join([
        "First snapshot: " + String.Join(before, ", "),
        "Second snapshot: " + String.Join(after, ", "),
    ], String.FromCode(10));
}
        </CodeBlock>
        <CodeBlock language="output">
First snapshot: Write tests
Second snapshot: Write tests, Publish guide
        </CodeBlock>
        <Paragraph>This is the general pattern for mutation in Copeland: it's allowed, it's local, and it's explicit. Use an array literal when you have the elements, a `MutableList` when you discover them, and a `MutableArray` when you know the length and need indexed writes. Callers only ever see frozen arrays they can keep. See the [runtime arrays reference](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/language/copeland-ts-runtime-arrays.md).</Paragraph>
    </Document>;
}
