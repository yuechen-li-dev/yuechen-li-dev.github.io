export function GenericsTemplates(): Document {
    return <Document>
        <Paragraph>A queue entry can carry an estimate in minutes, or a note about where the estimate came from. A generic record keeps the same structure and lets each caller choose the payload type, and a generic function preserves that choice.</Paragraph>
        <Heading level="2">Two spellings, one meaning</Heading>
        <Paragraph>Write type parameters after the name, as in TypeScript, or put a `template` prefix before the declaration. Use trailing parameters for short signatures; the prefix reads better once there are constraints, defaults and static settings. The compiler accepts either for functions, records, aliases and interfaces. See [shared generics syntax](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Aurelian/visual-typescript-generics.md#two-spellings-one-meaning).</Paragraph>
        <Heading level="2">Types and values as parameters</Heading>
        <CodeBlock language="copeland">
record Entry<T> {
    value: T;
}

function Pack<T>(value: T): Entry<T> {
    return { value: value };
}

template<type T>
function Unpack(entry: Entry<T>): T {
    return entry.value;
}

template<static Buffer: int = 1>
function Reserve(estimate: int): int {
    return estimate + Buffer;
}

export function Main(): string {
    const duration: Entry<int> = Pack(5);
    const note: Entry<string> = Pack<string>("from the queue");
    const estimate: int = Unpack(duration);
    const padded: int = Reserve<Buffer: 2>(estimate);
    const standard: int = Reserve(estimate);

    return String.Join([
        `Estimate: ${estimate} minutes`,
        "Source: " + Unpack(note),
        `Custom reservation: ${padded} minutes`,
        `Default reservation: ${standard} minutes`,
    ], String.FromCode(10));
}
        </CodeBlock>
        <CodeBlock language="output">
Estimate: 5 minutes
Source: from the queue
Custom reservation: 7 minutes
Default reservation: 6 minutes
        </CodeBlock>
        <Paragraph>`Pack` infers `int` from `5`; the second call names `string` explicitly; `Unpack` uses the prefix form. Each caller gets back exactly the type it put in.</Paragraph>
        <Paragraph>`Reserve` shows what TypeScript generics can't do. `static Buffer: int = 1` is a *value* parameter the compiler knows at build time. {"Reserve<Buffer: 2>"} selects the two-minute specialization; the plain call uses the default. The `estimate` in parentheses is still an ordinary runtime argument. If the buffer can vary with user input, make it an ordinary parameter instead.</Paragraph>
        <Heading level="2">Specialization is real</Heading>
        <Paragraph>The compiler specializes the declaration for the type and static arguments the program actually uses. Calls with the same arguments share a specialization. JavaScript still has no Copeland type annotations or generic type parameters at runtime: it gets the specialized functions, not TypeScript-style type metadata. The CLR backend also consumes specialized code. More distinct argument combinations can increase build work and emitted size, so keep ordinary configuration as a runtime argument unless specialization earns its place.</Paragraph>
        <Heading level="2">Build an artifact with instantiate</Heading>
        <Paragraph>`template` has a second use: a declaration that *constructs a typed value during compilation*. Look at what follows the parameter list. `template` before `function` makes a generic function. `template` followed by a name and a result type declares a construction template, and `instantiate` asks for its completed value.</Paragraph>
        <Paragraph>This is code generation without a code generator. In a new directory, save this as `Presets.ts`:</Paragraph>
        <CodeBlock language="copeland-template">
template<static Name: string, static Buffer: int = 1> MakePreset: ProjectTree {
    emit(textFile("preset.txt", `${Name} buffer: ${Buffer} minutes`));
}

template<> Example: ProjectTree {
    return instantiate MakePreset<Name: "Morning", Buffer: 2>;
}
        </CodeBlock>
        <Paragraph>Materialize it:</Paragraph>
        <CodeBlock language="console">
tscl template materialize Presets.ts --entry Example --output ./preset-preview
        </CodeBlock>
        <CodeBlock language="file:preset.txt">
Morning buffer: 2 minutes
        </CodeBlock>
        <Paragraph>Leave out `Buffer` and materialize into another directory; the file uses the default. The compiler checks the template's parameters and its `ProjectTree` result before anything is written. Keep generic functions for what the running app computes; use construction templates when you want the toolchain to produce an artifact. See [construction templates](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/templates.md#declaration-and-instantiation).</Paragraph>
    </Document>;
}
