export function Classes(): Document {
    return <Document>
        <Paragraph>A record lets anyone construct it and anyone `with` it. That's right for plain data. Some values have rules: a time budget can't go negative, and a reservation can't exceed what's left. A Copeland class is a record that owns its rules. Only the class can construct it or update it, so every value that exists has passed its checks.</Paragraph>
        <Heading level="2">The TypeScript version</Heading>
        <Paragraph>A TypeScript class keeps the used minutes in a private field and updates it through `this`.</Paragraph>
        <CodeBlock language="typescript">
class TimeBudget {
    private used = 0;

    constructor(readonly limit: number) {
        if (!Number.isInteger(limit) || limit < 0) {
            throw new RangeError("Invalid limit");
        }
    }

    remaining(): number {
        return this.limit - this.used;
    }

    reserve(minutes: number): void {
        if (!Number.isInteger(minutes) || minutes <= 0 || minutes > this.remaining()) {
            throw new RangeError("Invalid reservation");
        }
        this.used += minutes;
    }
}

const budget = new TimeBudget(30);
const saved = budget;
budget.reserve(20);
console.log(saved.remaining(), budget.remaining());
        </CodeBlock>
        <CodeBlock language="output">
10 10
        </CodeBlock>
        <Paragraph>`saved` was taken before the reservation, and it changed anyway, because it's the same object. That's what you want when everyone must see the latest state. It's not what you want when you're comparing two scheduling choices, or keeping the budget from before a change.</Paragraph>
        <Heading level="2">Construct a complete value, or an error</Heading>
        <Paragraph>A Copeland class is an immutable, named type with a constructor and associated functions. There's no inheritance and no `this`. `TimeBudget(30)` calls the constructor, and because the constructor returns `TimeBudget ! BudgetError`, an invalid limit is a typed error rather than an exception.</Paragraph>
        <CodeBlock language="copeland">
enum BudgetError {
    NegativeLimit,
    InvalidReservation,
    OverBudget,
}

class TimeBudget {
    limit: int;
    private used: int;

    constructor(limit: int): TimeBudget ! BudgetError {
        if (limit < 0) { return err(BudgetError.NegativeLimit); }
        return ok({ limit: limit, used: 0 });
    }

    remaining(value: TimeBudget): int {
        return value.limit - value.used;
    }

    reserve(value: TimeBudget, minutes: int): TimeBudget ! BudgetError {
        if (minutes <= 0) { return err(BudgetError.InvalidReservation); }
        if (minutes > TimeBudget.remaining(value)) {
            return err(BudgetError.OverBudget);
        }
        return ok(value with { used: value.used + minutes });
    }
}

function Describe(error: BudgetError): string {
    return match error {
        NegativeLimit => "The limit must be zero or more",
        InvalidReservation => "Reserve at least one minute",
        OverBudget => "Not enough time left",
    };
}

function Compare(): string ! BudgetError {
    const before: TimeBudget = TimeBudget(30)?;
    const after: TimeBudget = TimeBudget.reserve(before, 20)?;
    const original: int = TimeBudget.remaining(before);
    const updated: int = after |> TimeBudget.remaining;
    const later: string = match TimeBudget.reserve(after, 15) {
        ok(_) => "Reservation accepted",
        err(error) => Describe(error),
    };
    return ok(`${original} min before, ${updated} min after` + String.FromCode(10) + later);
}

export function Main(): string {
    return match Compare() {
        ok(message) => message,
        err(error) => Describe(error),
    };
}
        </CodeBlock>
        <CodeBlock language="output">
30 min before, 10 min after
Not enough time left
        </CodeBlock>
        <Heading level="2">Pass the value explicitly</Heading>
        <Paragraph>`TimeBudget.reserve(before, 20)` takes the budget as an ordinary argument, checks the request, and returns the next budget built with `with`. `before` still has all 30 minutes. The pipe in {"after |> TimeBudget.remaining"} is another way to write `TimeBudget.remaining(after)`.</Paragraph>
        <Paragraph>Every function names every input, so a call like `TimeBudget.remaining(after)` says exactly which value it reads. Copeland also checks the argument is a `TimeBudget`, not some other value with the same fields.</Paragraph>
        <Heading level="2">Decide who can change the value</Heading>
        <Paragraph>Outside the class, nobody can read `used`, build a budget literal, or apply `with` to a budget. The constructor and `reserve` are the only ways in, so both can enforce the rules. Try setting the limit to −1: the constructor reports "The limit must be zero or more". Try `with` on `before` from outside the class: the compiler rejects it. To support lowering a limit, add an associated function that also checks what's already reserved.</Paragraph>
        <Paragraph>See the [pure classes reference](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/architecture/copeland-ts-pure-classes-cts-class-m1.md) for the full rules.</Paragraph>
    </Document>;
}
