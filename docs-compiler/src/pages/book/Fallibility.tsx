export function Fallibility(): Document {
    return <Document>
        <Paragraph>On a quiet day there may be no tasks to show. When a user submits an empty task name, the queue should say what to fix. Those are different outcomes. If both came back as the same missing value, the caller would have to guess whether to show an empty state or an error.</Paragraph>
        <Paragraph>Copeland gives them different types. `Option` answers *is there a value?* A Result answers *did it work, and if not, why?* Both are visible in the signature, which is the point.</Paragraph>
        <Heading level="2">The TypeScript version</Heading>
        <Paragraph>`find` returns `undefined` when nothing matches. Validation throws an `Error`, caught where the program can show a message.</Paragraph>
        <CodeBlock language="typescript">
function firstTask(tasks: readonly string[]): string | undefined {
    return tasks.find(() => true);
}

function validateName(name: string): string {
    if (name === "") {
        throw new Error("a task needs a name");
    }
    return name;
}

function queueLabel(name: string): string {
    return "Queued: " + validateName(name);
}

function describeRequest(name: string): string {
    try {
        return queueLabel(name);
    } catch (error: unknown) {
        if (error instanceof Error) {
            return "Rejected: " + error.message;
        }
        throw error;
    }
}

console.log(firstTask([]) ?? "No tasks");
console.log(firstTask(["Write the docs"]) ?? "No tasks");
console.log(describeRequest("Write the docs"));
console.log(describeRequest(""));
        </CodeBlock>
        <CodeBlock language="output">
No tasks
Write the docs
Queued: Write the docs
Rejected: a task needs a name
        </CodeBlock>
        <Paragraph>Look at the signatures. `validateName` and `queueLabel` both say they return `string`. Neither says it can throw; you learn that from documentation or by reading the body. The `catch` variable is `unknown` because JavaScript lets you throw anything. You *can* put failure in a TypeScript return type with a discriminated union, but nothing encourages it and the standard library doesn't do it.</Paragraph>
        <Heading level="2">Absence is an Option</Heading>
        <Paragraph>Copeland has no ambient `null` or `undefined`. A function that returns `string` returns a string. A function that might not have one returns {"Option<string>"}, which is exactly one of two cases: `Some(value)` or `None`.</Paragraph>
        <CodeBlock language="copeland">
function FirstTask(tasks: string[]): Option<string> {
    if (tasks.length == 0) {
        return None;
    }
    return Some(tasks[0]);
}

function DisplayTask(task: Option<string>): string {
    return match task {
        Some(name) => name,
        None => "No tasks",
    };
}

export function Main(): string {
    const empty: string[] = [];
    const tasks: string[] = ["Write the docs"];
    const first: Option<string> = FirstTask(tasks);
    const fallback: string = FirstTask(empty) ?? "No tasks";

    return String.Join([
        DisplayTask(FirstTask(empty)),
        DisplayTask(first),
        fallback,
    ], String.FromCode(10));
}
        </CodeBlock>
        <CodeBlock language="output">
No tasks
Write the docs
No tasks
        </CodeBlock>
        <Paragraph>Matching opens the Option. In the `Some(name)` arm, `name` is an ordinary string, available only there. When all you need is a default, `??` says it directly, and it only uses the fallback for `None`; `Some("")` still wins.</Paragraph>
        <Paragraph>Optional record fields use the same model: `nickname?: string` is an {"Option<string>"}, and leaving it out supplies `None`. See the [optional values reference](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/language/copeland-ts-option.md) for `?.` and the shorthand. When a JavaScript API uses `null` or `undefined` for absence, translate it into an Option at the interop boundary, and the rest of your Copeland code never sees a sentinel.</Paragraph>
        <Heading level="2">Failure is a Result</Heading>
        <Paragraph>A Result has two cases: `ok(value)` and `err(error)`. Copeland writes the type `T ! E`, read "a T on success, or an E on failure". The notation comes from Oct; Rust spells the same idea {"Result<T, E>"}.</Paragraph>
        <CodeBlock language="text">
Result<T, E>                    Name for the two-case type
-> T ! E                        Oct return notation
function Work(): T ! E          Copeland function signature
        </CodeBlock>
        <Paragraph>A Result is an ordinary value. You can store it, pass it, return it or match on it.</Paragraph>
        <Heading level="2">Handle the error, or let it travel</Heading>
        <Paragraph>Give the queue an error enum so callers can tell an empty name from a reserved one. A request can also ask for a preview, which never fails.</Paragraph>
        <CodeBlock language="copeland">
enum NameError {
    EmptyName,
    ReservedName(name: string),
}

enum QueueAction {
    Add(name: string),
    Preview,
}

function ValidateName(name: string): string ! NameError {
    if (name == "") {
        return err(NameError.EmptyName);
    }
    if (name == "system") {
        return err(NameError.ReservedName(name));
    }
    return ok(name);
}

function QueueLabel(action: QueueAction): string ! NameError {
    return match action {
        case Add(name) => ok("Queued: " + ValidateName(name)?),
        case Preview => ok("Preview only"),
    };
}

function DescribeError(error: NameError): string {
    return match error {
        EmptyName => "a task needs a name",
        ReservedName(name) => name + " is reserved",
    };
}

function DescribeRequest(result: string ! NameError): string {
    return switch result {
        case ok(label) => label,
        case err(error) => "Rejected: " + DescribeError(error),
    };
}

export function Main(): string {
    const added: string ! NameError = QueueLabel(QueueAction.Add("Write the docs"));
    const emptyName: string ! NameError = QueueLabel(QueueAction.Add(""));
    const reservedName: string ! NameError = QueueLabel(QueueAction.Add("system"));
    const preview: string ! NameError = QueueLabel(QueueAction.Preview);

    return String.Join([
        DescribeRequest(added),
        DescribeRequest(emptyName),
        DescribeRequest(reservedName),
        DescribeRequest(preview),
    ], String.FromCode(10));
}
        </CodeBlock>
        <CodeBlock language="output">
Queued: Write the docs
Rejected: a task needs a name
Rejected: system is reserved
Preview only
        </CodeBlock>
        <Paragraph>There are two places to follow the error.</Paragraph>
        <List>
            <Item>
                <Paragraph>In `QueueLabel`, postfix `?` after `ValidateName(name)` either produces the name or returns the `err` from `QueueLabel` immediately. One character replaces a `try` block, and it's only allowed because `QueueLabel`'s own signature declares that it can fail with a `NameError`.</Paragraph>
            </Item>
            <Item>
                <Paragraph>In `DescribeRequest`, the switch is on the Result itself. The `ok` arm gets a string and the `err` arm gets a `NameError`. This is where the program decides how to present the failure, and once it does, the function returns a plain string.</Paragraph>
            </Item>
        </List>
        <Heading level="2">Choose what your caller needs to know</Heading>
        <List>
            <Item>
                <Paragraph>Return an **Option** when absence is an expected answer. An empty queue has no first task, and that's not an error.</Paragraph>
            </Item>
            <Item>
                <Paragraph>Return a **Result** when the caller needs to know why something failed. Match where you can decide; use `?` where you can't.</Paragraph>
            </Item>
            <Item>
                <Paragraph>Use **both** when the two facts vary independently. A store lookup can return `ok(None)` (reached the store, no such task), `ok(Some(task))` (found it) or `err(error)` (store unavailable). The UI can show an empty state, the task, or a retry button, and the type tells it which.</Paragraph>
            </Item>
        </List>
        <Paragraph>Try adding a third error case for names over a length limit. The build points at `DescribeError`, which needs a new arm. `QueueLabel` needs nothing: `?` already passes any `NameError` along.</Paragraph>
    </Document>;
}
