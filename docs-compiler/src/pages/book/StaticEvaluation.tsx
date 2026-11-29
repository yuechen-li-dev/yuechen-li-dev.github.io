export function StaticEvaluation(): Document {
    return <Document>
        <Paragraph>The queue can estimate how many tasks of a given length fit a budget. A preset budget is known when you build; the task's length arrives at runtime. Copeland can compute the preset's answers during the build and leave only the lookup for runtime. That's partial evaluation, and in Copeland it's one keyword in front of an ordinary call.</Paragraph>
        <Heading level="2">Evaluate one call during the build</Heading>
        <Paragraph>`static` before an expression asks the compiler to evaluate it. The helper is an ordinary function: called with known values under `static`, it runs in the compiler; called with runtime values, it runs at runtime. You don't write two versions.</Paragraph>
        <CodeBlock language="copeland">
function BuildSlots(budget: int, limit: int): int[] {
    const slots = MutableArray<int>(limit + 1);
    let duration: int = 1;
    while (duration <= limit) {
        slots[duration] = budget / duration;
        duration = duration + 1;
    }
    return slots.freeze();
}

function LookupSlots(slots: int[], duration: int): int {
    if (duration <= 0 || duration >= slots.length) {
        return 0;
    }
    return slots[duration];
}

function PresetSlots(duration: int): int {
    const slots: int[] = static BuildSlots(24, 8);
    return LookupSlots(slots, duration);
}

function CustomSlots(budget: int, duration: int): int {
    const slots: int[] = BuildSlots(budget, 8);
    return LookupSlots(slots, duration);
}

export function Main(): string {
    const preset: int = PresetSlots(3);
    const custom: int = CustomSlots(18, 3);
    const zero: int = PresetSlots(0);

    return String.Join([
        `Preset budget of 24: ${preset} slots`,
        `Custom budget of 18: ${custom} slots`,
        `Zero-minute task: ${zero} slots`,
    ], String.FromCode(10));
}
        </CodeBlock>
        <CodeBlock language="output">
Preset budget of 24: 8 slots
Custom budget of 18: 6 slots
Zero-minute task: 0 slots
        </CodeBlock>
        <Heading level="2">Look at what the compiler emitted</Heading>
        <Paragraph>Build for Node and open `dist/src/Hello.js`. The preset path contains the computed array `[0, 24, 12, 8, 6, 4, 4, 3, 3]`; the loop that built it is gone. The custom path still calls `BuildSlots`. Both keep the lookup, because it uses the caller's duration. The compiler embeds the value before lowering, so .NET gets the same constant. See [static evaluation](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/architecture/cts-static-meta-m1.md#post-static-phase-and-backend-boundary).</Paragraph>
        <Paragraph>Notice what `BuildSlots` does: it allocates a `MutableArray`, writes to it in a loop, and freezes it. Local mutation is allowed in a static-safe helper; the compiler only needs the result to be deterministic and immutable.</Paragraph>
        <Paragraph>Now put `static` before `BuildSlots` in `CustomSlots` and build. The compiler reports that `budget` has no value at that call site: a runtime parameter doesn't exist during the build. You can't accidentally bake user input into the binary.</Paragraph>
        <Heading level="2">Choose what's worth precomputing</Heading>
        <List>
            <Item>
                <Paragraph>Use `static` when the inputs are fixed for the build, the work is deterministic, and the result is useful at runtime: lookup tables, fixed coefficients, presets derived from configuration.</Paragraph>
            </Item>
            <Item>
                <Paragraph>Keep work that depends on requests, environment or I/O at runtime. The evaluator accepts a bounded set of operations and reports a diagnostic when a computation or its result exceeds its limits.</Paragraph>
            </Item>
            <Item>
                <Paragraph>Weigh computing against embedding. A large embedded value grows the artifact and still costs time to load. For a rule as cheap as one division, a table may not pay for itself.</Paragraph>
            </Item>
        </List>
        <Paragraph>The three build-time tools fit together. A type parameter selects a type. A static parameter fixes a value for one specialization. A `static` expression runs a computation in the compiler. Choose the one that matches the decision your program actually makes.</Paragraph>
    </Document>;
}
