export function RecordTables(): Document {
    return <Document>
        <Paragraph>Applications are full of small fixed datasets: a list of plans, a set of feature flags, a menu, a seed queue. In TypeScript they're arrays of object literals, where a TypeScript annotation can check each entry's shape, but key uniqueness takes a separate rule. A Copeland `record table` declares the schema once, enforces a key, and gives you typed queries.</Paragraph>
        <Heading level="2">A table stores columns</Heading>
        <Paragraph>Here's the queue written as columns. All the IDs are together, all the titles together, and one position across the columns is one task.</Paragraph>
        <CodeBlock language="copeland-fragment">
record table Tasks {
    key id: int = [10, 20, 30, 40];
    title: string = ["Triage inbox", "Draft the guide", "Check links", "Review a patch"];
    minutes: int = [15, 45, 10, 20];
    ready: boolean = [true, true, false, true];
}
        </CodeBlock>
        <Paragraph>`Tasks.rows()` reads those columns as a sequence of typed rows without copying them into an array of objects. You can also write the initializer one task per line, as below; the compiler organizes it into the same columns. Either way, `key id: int` says IDs identify rows and must be unique.</Paragraph>
        <Heading level="2">Filter, project and summarize</Heading>
        <Paragraph>If you know `filter` and `map`, the query reads naturally. Copeland uses LINQ's names: `where` keeps rows that pass a predicate, in order; `select` turns rows into the values you want; `summarize` reduces them to a typed record.</Paragraph>
        <CodeBlock language="copeland">
record table Tasks {
    key id: int;
    title: string;
    minutes: int;
    ready: boolean;
} = [
    { id: 10, title: "Triage inbox", minutes: 15, ready: true },
    { id: 20, title: "Draft the guide", minutes: 45, ready: true },
    { id: 30, title: "Check links", minutes: 10, ready: false },
    { id: 40, title: "Review a patch", minutes: 20, ready: true },
];

record TaskLine {
    title: string;
    minutes: int;
}

record TaskTotals {
    tasks: int;
    minutes: int;
}

function Fits(limit: int): (task: Tasks.Row) => boolean {
    return capture { limit } (task: Tasks.Row) => task.ready && task.minutes <= limit;
}

function ToLine(task: Tasks.Row): TaskLine {
    return { title: task.title, minutes: task.minutes };
}

function ReadyWithin(limit: int): TaskLine[] {
    return Tasks.rows().where(Fits(limit)).select(ToLine);
}

function TotalsWithin(limit: int): TaskTotals {
    return Tasks.rows().where(Fits(limit)).summarize<TaskTotals>(task => ({
        tasks: count(),
        minutes: sum(task.minutes),
    }));
}

export function Main(): string {
    const limit: int = 30;
    const lines = MutableList<string>();
    for (const task of ReadyWithin(limit)) {
        lines.append(`${task.title} (${task.minutes} min)`);
    }
    const totals: TaskTotals = TotalsWithin(limit);
    const label: string = if totals.tasks == 1 { "task" } else { "tasks" };
    lines.append(`${totals.tasks} ${label}, ${totals.minutes} min total`);
    return String.Join(lines.freeze(), String.FromCode(10));
}
        </CodeBlock>
        <CodeBlock language="output">
Triage inbox (15 min)
Review a patch (20 min)
2 tasks, 35 min total
        </CodeBlock>
        <Paragraph>A few things to notice:</Paragraph>
        <List>
            <Item>
                <Paragraph>`Tasks.Row` is the row type that belongs to `Tasks`. `ToLine` projects two of its fields into an ordinary record, and the query materializes a plain `TaskLine[]`.</Paragraph>
            </Item>
            <Item>
                <Paragraph>`Fits` returns a predicate that captures `limit` explicitly with {"capture { limit }"}. A closure that outlives the function that made it names what it keeps. A first-class callable must explicitly capture outer local runtime values it reads, whether it is returned or used immediately; only supported immutable values can be captured. The aggregate projection in `summarize` and a `batch` body have their own binding rules.</Paragraph>
            </Item>
            <Item>
                <Paragraph>`summarize` ends with a named result. Inside it, `count()` and `sum(task.minutes)` aggregate the surviving rows. For zero rows, both are zero.</Paragraph>
            </Item>
        </List>
        <Paragraph>The rule checks each task independently, which is why the total can exceed the limit. Choosing a *set* of tasks within a total budget is a different rule, one that tracks remaining time as it picks.</Paragraph>
        <Heading level="2">Try it</Heading>
        <Paragraph>Set `limit` to 14. The output becomes `0 tasks, 0 min total`. Mark **Check links** ready; it should be the only row. Give it ID 10 and the compiler reports the duplicate key before anything runs.</Paragraph>
        <Heading level="2">Group tasks before totaling them</Heading>
        <Paragraph>One summary answers a question about the whole filtered view. Add `groupBy` immediately before `summarize` when you want one result per key. In this standalone version, the first and third tasks have the same category. They contribute to the same summary even though they are not adjacent.</Paragraph>
        <CodeBlock language="copeland">
record table CategoryTasks {
    key id: int = [10, 20, 30];
    category: string = ["Review", "Writing", "Review"];
    minutes: int = [15, 45, 20];
}

record CategoryTotal {
    category: string;
    tasks: int;
    minutes: int;
}

function TotalsByCategory(): CategoryTotal[] {
    return CategoryTasks.rows()
        .groupBy(task => task.category)
        .summarize<CategoryTotal>(task => ({
            category: task.category,
            tasks: count(),
            minutes: sum(task.minutes),
        }));
}

export function Main(): string {
    const lines = MutableList<string>();
    for (const total of TotalsByCategory()) {
        const label: string = if total.tasks == 1 { "task" } else { "tasks" };
        lines.append(`${total.category}: ${total.tasks} ${label}, ${total.minutes} min`);
    }
    return String.Join(lines.freeze(), String.FromCode(10));
}
        </CodeBlock>
        <CodeBlock language="output">
Review: 2 tasks, 35 min
Writing: 1 task, 45 min
        </CodeBlock>
        <Paragraph>Groups come back in first-seen order. The result is an immutable array of summary records, not another table or a lazy view. The projection can copy the group key and aggregate the rows in that group. With no matching rows there are no groups; that differs from an ungrouped count, which returns one summary with zero.</Paragraph>
        <Paragraph>See the [table authoring guide](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/language/copeland-ts-table-authoring.md) and the [summaries reference](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/language/copeland-ts-table-summaries.md).</Paragraph>
    </Document>;
}
