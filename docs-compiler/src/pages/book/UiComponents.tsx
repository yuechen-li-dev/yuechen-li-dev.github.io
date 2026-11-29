export function UiComponents(): Document {
    return <Document>
        <Paragraph>Give each part of the panel the smallest set of inputs it needs. You should be able to render the details of a failed load without creating a request or a browser event.</Paragraph>
        <Heading level="2">Find the details view's inputs</Heading>
        <Paragraph>`Snapshot(model)` in `src/Panel.ts` turns the model into a status message, a title and `canRetry`. The host uses `canRetry` to enable the retry button and passes the two strings to `View`.</Paragraph>
        <CodeBlock language="text">
Current model → status and title → Copeland TSX → Document → browser renderer
        </CodeBlock>
        <Paragraph>`Snapshot` matches on the model, so by the time the view runs its inputs are plain text. `View` calls the smaller `Details` function when there's a title. Each function returns a complete document.</Paragraph>
        <CodeBlock language="tsx">
function Details(title: string): Document {
    return <Document>
        <Heading level="2">Article details</Heading>
        <Paragraph>{title}</Paragraph>
    </Document>;
}

export function View(status: string, title: string): Document {
    if (title != "") { return Details(title); }
    return <Document>
        <Heading level="2">Article details</Heading>
        <Paragraph>{status}</Paragraph>
    </Document>;
}
        </CodeBlock>
        <Paragraph>The fixture's articles always have a title and the intermediate states supply an empty one, so the view can choose by checking the title. If your app allows empty titles, pass an explicit field or the phase instead; otherwise "empty title" and "no result" mean the same thing to the view.</Paragraph>
        <Heading level="2">Give each part an owner</Heading>
        <List>
            <Item>
                <Paragraph>An article row needs a key and a label, plus a selected flag if it marks selections. When activated, it reports its key.</Paragraph>
            </Item>
            <Item>
                <Paragraph>The details view accepts presentation strings.</Paragraph>
            </Item>
            <Item>
                <Paragraph>The host connects retry to the reducer and keeps the last selected key.</Paragraph>
            </Item>
        </List>
        <Paragraph>`render` in `web/browser.mjs` replaces only the children of `#panel-view`. The form and buttons stay mounted, so they keep their identity, handlers and focus.</Paragraph>
        <Heading level="2">Identity is the key, not the position</Heading>
        <Paragraph>Filter or reorder a list and positions change: row 2 can be article B before and article C after. A callback that remembers position 2 opens the wrong article; one that remembers the key keeps naming the right one. Keys also give focus a target: if the focused article is still visible, focus stays on its button; if it disappears, move focus to something that still makes sense, such as the search field.</Paragraph>
        <Paragraph>Change the TSX view's text and rebuild; selection, retry and mid-request changes still reach the same reducer. Swap the two article buttons in `web/index.html`; each still opens the article on its label, because the host reads its `data-article` key.</Paragraph>
    </Document>;
}
