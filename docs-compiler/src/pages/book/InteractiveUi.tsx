export function InteractiveUi(): Document {
    return <Document>
        <Paragraph>Now connect the reducer to real clicks. Open the [demo](/copeland-ts/book/example/) or run the example locally.</Paragraph>
        <CodeBlock language="text">
Browser event → application event → reducer → next model → view
Request result → completion event → reducer → next model → view
        </CodeBlock>
        <Paragraph>The browser handler turns a click into an application event. The reducer turns that event into a state transition. Those are different questions: the button knows what the reader chose; the reducer knows what that choice means, no matter whether it came from a click, a key or a test.</Paragraph>
        <Heading level="2">Keep one current model</Heading>
        <Paragraph>The host holds the current model between events. When a click arrives, it reads the model *at that moment*, passes it to the reducer and stores the result before rendering. A handler registered at setup runs many times; if it closed over the initial model, every click would start from scratch.</Paragraph>
        <Heading level="2">Follow a selection</Heading>
        <Paragraph>Choose **Patterns in UI**. The host calls `Select(model)`, keeps the result, reads `LatestRequest` from it, and renders the loading state immediately. Here's the bridge in `web/browser.mjs`. The timer stands in for a request so the demo can produce slow and fast responses on purpose.</Paragraph>
        <CodeBlock language="javascript">
async function select(article) {
  lastArticle = article;
  model = Select(model);
  const requestId = LatestRequest(model);
  const shouldFail = failNext.checked;
  failNext.checked = false;
  render();

  await new Promise((resolve) => setTimeout(resolve, article.delay));
  model = shouldFail
    ? Reject(model, requestId, "Demo failure")
    : Receive(model, requestId, article.title);
  render();
}
        </CodeBlock>
        <Paragraph>On completion the host calls `Receive` or `Reject` with the model that's current **at completion** and the request identity from **when this request began**. Passing a saved old model would roll the panel back; reading a fresh identity would make an old response look current.</Paragraph>
        <Paragraph>Choose **Patterns in UI**, then **Records in practice** before the first finishes. The first article is slow on purpose. When both are done, the panel still shows **Records in practice**, because the reducer only accepts a completion whose identity is still active.</Paragraph>
        <Heading level="2">Make failure and retry visible</Heading>
        <Paragraph>Check **Fail next load**, choose **Records in practice**, wait for the failure, then choose **Retry**. Retry reuses the last article, allocates a fresh request identity, and shows loading again. Two attempts can load the same article and still have different identities.</Paragraph>
        <List>
            <Item>
                <Paragraph>No loading message after a click: check that the event reaches the reducer and that the host renders the result.</Paragraph>
            </Item>
            <Item>
                <Paragraph>Loading never ends: check that both completion paths dispatch with the captured identity.</Paragraph>
            </Item>
            <Item>
                <Paragraph>An old title flashes: check which model and identity the completion carried.</Paragraph>
            </Item>
        </List>
        <Heading level="2">Component state</Heading>
        <Paragraph>The panel keeps state in the host. Copeland also has component-local `state` and `on` declarations for renderers that support Copeland component frames. Here's a counter in the React presentation profile:</Paragraph>
        <CodeBlock language="tsx">
record CounterState { count: int; }

function Counter(): ReactNode {
    state current: CounterState = { count: 0 };
    on Increment() => current with { count: current.count + 1 };
    return <span>{current.count}</span>;
}
        </CodeBlock>
        <Paragraph>`state` declares a value retained per component instance. `on Increment()` declares a transition, and the expression after the arrow computes the replacement record with `with`. It's the reducer idea scoped to one component. This fragment leaves out the host attachment; see the [component reference](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/language/components.md) for supported renderers and effects.</Paragraph>
    </Document>;
}
