export function Values(): Document {
    return <Document>
        <Paragraph>You have five minutes left and a task that takes two. Can you schedule it today? The rule is small: a task fits when its estimate is positive and no greater than the time available. An exact fit counts. With zero minutes left, every positive-duration task waits.</Paragraph>
        <Paragraph>Small rules like this are where most bugs live. In this chapter Copeland gives the rule two things TypeScript can't: a type that means *whole minutes*, and conditions that must be real booleans.</Paragraph>
        <Heading level="2">The TypeScript version</Heading>
        <Paragraph>In TypeScript both quantities are `number`. The comparisons express the rule and the ternary picks the label.</Paragraph>
        <CodeBlock language="typescript">
function fitsToday(available: number, estimate: number): boolean {
    return estimate > 0 && estimate <= available;
}

function queueLabel(available: number, estimate: number): string {
    return fitsToday(available, estimate) ? "schedule today" : "defer";
}

console.log("Under budget: " + queueLabel(5, 2));
console.log("Exact fit: " + queueLabel(5, 5));
console.log("Over budget: " + queueLabel(5, 6));
console.log("No time left: " + queueLabel(0, 2));
console.log("Zero estimate: " + queueLabel(5, 0));
console.log("Whole two-minute slots: " + Math.floor(5 / 2));
console.log("Fractional ratio: " + (5 / 2));
        </CodeBlock>
        <CodeBlock language="output">
Under budget: schedule today
Exact fit: schedule today
Over budget: defer
No time left: defer
Zero estimate: defer
Whole two-minute slots: 2
Fractional ratio: 2.5
        </CodeBlock>
        <Paragraph>Two things in that program are quietly doing extra work. `number` is a double, so the slot count needs `Math.floor` to stay whole. And nothing stops a caller from passing `2.5` minutes, or from writing `if (estimate)` and treating zero as false and `-3` as true.</Paragraph>
        <Heading level="2">The Copeland version</Heading>
        <Paragraph>Copeland has `int`, a signed 32-bit integer, alongside `number`, its double-precision float. An unannotated literal like `5` is an `int`; a literal like `5.0` is a float. The rule takes whole minutes, so it says so.</Paragraph>
        <CodeBlock language="copeland">
function FitsToday(available: int, estimate: int): boolean {
    return estimate > 0 && estimate <= available;
}

function QueueLabel(available: int, estimate: int): string {
    return if FitsToday(available, estimate) {
        "schedule today"
    } else {
        "defer"
    };
}

export function Main(): string {
    const available = 5;
    const estimate: int = 2;
    const fullSlots: int = available / estimate;
    const fractionalRatio: number = 5.0 / 2.0;

    return String.Join([
        "Under budget: " + QueueLabel(available, estimate),
        "Exact fit: " + QueueLabel(available, available),
        "Over budget: " + QueueLabel(available, 6),
        "No time left: " + QueueLabel(0, estimate),
        "Zero estimate: " + QueueLabel(available, 0),
        `Whole two-minute slots: ${fullSlots}`,
        `Fractional ratio: ${fractionalRatio}`,
    ], String.FromCode(10));
}
        </CodeBlock>
        <CodeBlock language="output">
Under budget: schedule today
Exact fit: schedule today
Over budget: defer
No time left: defer
Zero estimate: defer
Whole two-minute slots: 2
Fractional ratio: 2.5
        </CodeBlock>
        <Paragraph>Read the program for three differences.</Paragraph>
        <List>
            <Item>
                <Paragraph>**Division follows the operand types.** Two `int`s divide as integers and truncate toward zero, so `available / estimate` counts whole slots without `Math.floor`. Two floats keep the fraction. Integer division by zero fails, so a function that accepts divisors from callers should check first. The [numeric policy](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/language/typescript-instinct-m26.md#numeric-and-mutation-policy) covers range, rounding and overflow.</Paragraph>
            </Item>
            <Item>
                <Paragraph>**Conditions are booleans.** There is no truthiness. `if (estimate)` is a type error, so the rule has to say what it means: positive, and within the time available.</Paragraph>
            </Item>
            <Item>
                <Paragraph>**`if` is an expression.** `QueueLabel` returns an `if` whose branches each produce a string. The last expression in a branch is its value. Copeland has no ternary operator because it doesn't need one.</Paragraph>
            </Item>
        </List>
        <Paragraph>You'll also notice the function names are PascalCase. That's the book's convention for operations a module exposes, as a book convention, in the style of .NET methods. Ordinary functions can also use camelCase. Keep the exported name `Main` in these launcher examples.</Paragraph>
        <Heading level="2">Try the boundaries</Heading>
        <Paragraph>Change the fit comparison to strict less-than and rebuild. The exact-fit line changes to `defer` while the under-budget line stays the same. Restore it, then pass `2.5` as the estimate and read the diagnostic in `obj/build.json`. A quoted `"2"` fails the same check. If the scheduler should accept fractional minutes, that's a decision for the function's signature, not something a caller can slip past it.</Paragraph>
    </Document>;
}
