export function BatchEstimates(): Document {
    return <Document>
        <Paragraph>The estimates have arrived, and the queue asks the same question of every one: does it fit the time left? Each answer depends only on that estimate and the shared limit. When that's true, the work can run in any order, or all at once.</Paragraph>
        <Paragraph>`batch` says that in the language. The compiler checks the body is pure, so a backend may parallelize it. The .NET backend does: the same source runs as a sequential loop for small arrays and as `Parallel.For` from 128 items.</Paragraph>
        <Heading level="2">One input, one output</Heading>
        <Paragraph>If you know `Array.map`, the shape is familiar. `batch` evaluates its input once, binds each element with `as`, and the body returns one result. The output has the same length and order as the input, however the work was divided.</Paragraph>
        <CodeBlock language="copeland">
record Score {
    estimate: int;
    fits: boolean;
}

function ScoreEstimates(estimates: int[], available: int): Score[] {
    return batch estimates as estimate {
        const score: Score = {
            estimate: estimate,
            fits: estimate > 0 && estimate <= available,
        };
        return score;
    };
}

function DescribeScore(score: Score): string {
    return if score.fits {
        `${score.estimate} fits`
    } else {
        `${score.estimate} defers`
    };
}

function DescribeScores(scores: Score[]): string {
    const descriptions = MutableList<string>();
    for (const score of scores) {
        descriptions.append(DescribeScore(score));
    }

    return String.Join(descriptions.freeze(), ", ");
}

function CountFits(scores: Score[]): int {
    let total: int = 0;
    for (const score of scores) {
        if (score.fits) {
            total = total + 1;
        }
    }

    return total;
}

export function Main(): string {
    const estimates: int[] = [5, 0, 2, 6];
    const scores: Score[] = ScoreEstimates(estimates, 5);
    const large: Score[] = ScoreEstimates([5, 2 ... 126, 6], 5);
    const empty: Score[] = ScoreEstimates([], 5);
    const first: Score = large[0];
    const last: Score = large[large.length - 1];
    const fits: int = CountFits(large);

    return String.Join([
        DescribeScores(scores),
        `Large batch: ${fits} of ${large.length} fit`,
        "First and last: " + DescribeScore(first) + ", " + DescribeScore(last),
        `Empty batch: ${empty.length} scores`,
    ], String.FromCode(10));
}
        </CodeBlock>
        <CodeBlock language="output">
5 fits, 0 defers, 2 fits, 6 defers
Large batch: 127 of 128 fit
First and last: 5 fits, 6 defers
Empty batch: 0 scores
        </CodeBlock>
        <Paragraph>`2 ... 126` in an array literal repeats the value 126 times, so the large input has 128 elements and takes the parallel path on .NET. The short and empty inputs take the sequential path.</Paragraph>
        <Heading level="2">Why the compiler insists on purity</Heading>
        <Paragraph>Each item gets everything it needs from its own value and read-only inputs. Formatting, counting and appending happen afterward, on the finished array, as `CountFits` does. A shared counter inside the body would make the answer depend on which worker ran when. Copeland rejects that at compile time: it checks the body is pure and that captured values are safe to read concurrently. See the [batch reference](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/language/copeland-ts-batch-cts-batch-m1.md).</Paragraph>
        <Paragraph>That's the general bargain. In JavaScript, parallelism means workers, message passing and a different programming model. In Copeland, you describe independent work once, and the target decides how to run it, with results that can't depend on scheduling.</Paragraph>
        <Heading level="2">Same output on both runtimes</Heading>
        <Paragraph>[Build both targets](/copeland-ts/book/modules-and-testing/). Both return the full array before the next statement runs. On the compiler used for this book, JavaScript runs the items in a loop; .NET switches to `Parallel.For` at 128. Identical output checks the mapping contract. Whether the parallel path saves time depends on the work per item and the machine; measure it. See the [backend policy](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/language/typescript-instinct-m26.md#branches-and-batch).</Paragraph>
        <Paragraph>Put the last two chapters together: await the load, then batch the scoring. `await` marks where you need the input; `batch` says what to compute for each item once you have it. Change the available time to 2, predict which items fit, and check both builds.</Paragraph>
    </Document>;
}
