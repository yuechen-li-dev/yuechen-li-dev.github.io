export function AsyncEstimates(): Document {
    return <Document>
        <Paragraph>The queue needs its estimates before it can decide what fits today. A real loader waits on a file or a service. `await` marks the point where a function needs the answer.</Paragraph>
        <Heading level="2">The result type is the result you'll get</Heading>
        <Paragraph>In TypeScript you annotate an async function with {"Promise<T>"}. In Copeland you write the type you'll eventually get, and a call gives you an `Async` of it. `LoadEstimates` declares an array of integers on success or an `EstimateError` on failure. Awaiting the call gives you that Result.</Paragraph>
        <CodeBlock language="copeland">
enum EstimateError {
    Unavailable,
}

function ReadFixture(available: boolean): int[] ! EstimateError {
    if (!available) {
        return err(EstimateError.Unavailable);
    }

    return ok([5, 0, 2, 6]);
}

async function LoadEstimates(available: boolean): int[] ! EstimateError {
    return ReadFixture(available);
}

function DescribeEstimates(estimates: int[]): string {
    return `Loaded ${estimates.length} estimates`;
}

async function SummarizeEstimates(available: boolean): string ! EstimateError {
    const pending: Async<int[] ! EstimateError> = LoadEstimates(available);
    const estimates: int[] = await pending?;
    return ok(DescribeEstimates(estimates));
}

function DescribeOutcome(result: string ! EstimateError): string {
    return match result {
        ok(summary) => summary,
        err(error) => match error {
            Unavailable => "Could not load: estimate feed unavailable",
        },
    };
}

function DescribeRuns(successful: string ! EstimateError, failed: string ! EstimateError): string {
    return DescribeOutcome(successful) + String.FromCode(10) + DescribeOutcome(failed);
}

export async function Main(): string {
    const successful: string ! EstimateError = await SummarizeEstimates(true);
    const failed: string ! EstimateError = await SummarizeEstimates(false);
    return DescribeRuns(successful, failed);
}
        </CodeBlock>
        <CodeBlock language="output">
Loaded 4 estimates
Could not load: estimate feed unavailable
        </CodeBlock>
        <Heading level="2">Read await and ? from left to right</Heading>
        <Paragraph>`await pending?` does two things in order. `await` produces the Result. `?` then takes the array from `ok`, or returns the error from `SummarizeEstimates` immediately, skipping `DescribeEstimates`. Waiting and failing compose with the same operators you already know; there's no separate `.catch` path or `try` around the `await`.</Paragraph>
        <Paragraph>`Main` awaits without `?`, keeps the whole Result and lets `DescribeOutcome` choose what to show. The rules are the same as in [Absence and failure](/copeland-ts/book/absence-and-failure/).</Paragraph>
        <Paragraph>The `pending` local names the computation and its type before the answer is needed. When the call and the wait belong together, write `await LoadEstimates(available)?` directly; the output stays the same.</Paragraph>
        <Heading level="2">Await where the answer is needed</Heading>
        <Paragraph>`await` suspends the current function and resumes it when the result is ready. The second call in `Main` starts after the first finishes. This fixture completes immediately, so it demonstrates types and the error path; an I/O loader would use the same code. See the [async authoring guide](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/authoring/copeland-typescript-guide.md#async).</Paragraph>
        <Paragraph>Knowing *when* a value is ready isn't enough for a UI with overlapping work. You also need to know *which* request it belongs to.</Paragraph>
    </Document>;
}
