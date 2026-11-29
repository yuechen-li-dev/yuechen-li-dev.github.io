export function UiTesting(): Document {
    return <Document>
        <Paragraph>The article panel has two kinds of behavior worth testing. The reducer decides which responses belong to the current selection. The browser host puts those decisions on screen and connects them to controls. Because the decisions are pure Copeland functions, the first kind needs no browser at all, and that's where most of the panel's bugs would live.</Paragraph>
        <Heading level="2">Test the compiled reducer</Heading>
        <Paragraph>From `examples/article-panel`, build the fixture and run its tests with Node. They import the same exports the browser uses, so they test the emitted code and the JavaScript boundary together.</Paragraph>
        <CodeBlock language="console">
node build.mjs
node --test tests/panel.test.mjs
        </CodeBlock>
        <Paragraph>Read the first test as a sequence of decisions: start two selections, keep both request IDs, and deliver the first result after the second selection started. The model is unchanged. A result with the active ID would update it.</Paragraph>
        <CodeBlock language="javascript">
const first = Select(Initial());
const second = Select(first);
const oldId = LatestRequest(first);
const activeId = LatestRequest(second);
assert.notEqual(oldId, activeId);
assert.deepEqual(Receive(second, oldId, "Patterns in UI"), second);
assert.deepEqual(Reject(second, oldId, "Old failure"), second);
        </CodeBlock>
        <Paragraph>This is the [stale-response race](/copeland-ts/book/stale-ui-responses/), written as five lines that run in milliseconds and fail the same way every time. No timers, no mocked network, no flakiness. Compare that with reproducing "sometimes the wrong article shows up" in a browser.</Paragraph>
        <Paragraph>The test uses structural equality on the returned model: the fields still describe the same state. It makes no assumption about whether two calls return the same JavaScript object.</Paragraph>
        <Paragraph>The other tests check that a real failure enables retry, that invalid queries produce typed errors, and that the view emits a heading and a text run. When one fails, you know which boundary broke before you open a browser.</Paragraph>
        <Heading level="2">Exercise the browser behavior</Heading>
        <Paragraph>Run `node serve.mjs` after building, or use the [live demo](/copeland-ts/book/example/). Check the visible state after each step.</Paragraph>
        <List>
            <Item>
                <Paragraph>Choose **Patterns in UI**, then **Records in practice** before the first completes. **Records in practice** stays when the old completion arrives.</Paragraph>
            </Item>
            <Item>
                <Paragraph>Check **Fail next load**, choose **Records in practice**, wait, then **Retry**. The title returns.</Paragraph>
            </Item>
            <Item>
                <Paragraph>Focus **Search articles**, enter `records`, press Enter, then submit `x`. A validation message appears, focus is on the field, and the previous results stay. Clear and submit to show both articles.</Paragraph>
            </Item>
            <Item>
                <Paragraph>Repeat the search at 320 CSS pixels. Every control is reachable by keyboard and nothing scrolls horizontally.</Paragraph>
            </Item>
        </List>
        <Paragraph>If you automate this, find controls by role and name and wait for observable outcomes, such as the retry button becoming enabled. Keep completion-order tests in the reducer suite, where you control the order exactly. A browser test still earns its place: it catches the host passing the wrong model or request ID.</Paragraph>
    </Document>;
}
