export function FirstView(): Document {
    return <Document>
        <Paragraph>Most of the bugs we will tackle are decisions, not drawing: whether a response is current, whether retry is legal, and whether a query is valid. Copeland owns those decisions and the document they produce. A small JavaScript host listens for browser events, starts requests, and draws the result. Keeping the decisions separate lets us test them without opening a browser.</Paragraph>
        <Paragraph>Open the [article panel example](/copeland-ts/book/example/). Before you select anything, the details say "Choose an article". That's the first view you'll build: some text with a little structure.</Paragraph>
        <Heading level="2">Build and open the example</Heading>
        <Paragraph>Open `examples/article-panel` in the [book's source checkout](https://github.com/yuechen-li-dev/yuechen-li-dev.github.io) and run these commands from that directory. Put the book’s installed tool directory on PATH first, as shown in the [installation guide](/copeland-ts/installation/). Leave the server running.</Paragraph>
        <CodeBlock language="console">
node build.mjs
node serve.mjs
        </CodeBlock>
        <Paragraph>Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/). You should see the article list and a section headed "Article details".</Paragraph>
        <Heading level="2">A view is a function that returns a document</Heading>
        <Paragraph>Open `src/View.tsx`. The signature `View(status: string, title: string): Document` says everything the view needs and what it produces.</Paragraph>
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
        <Paragraph>The workspace enables `TextDocuments`, so a {"<Document>"} expression builds a typed Copeland value, not a string of markup and not a framework's virtual DOM. Braces fill text slots. Ordinary Copeland control flow picks which document to return.</Paragraph>
        <Paragraph>This makes the view trivially testable. It's a function from two strings to a value; a test can call it directly and inspect what it returns. Anything more complicated than choosing a string, such as computing a label from several fields, belongs in a Copeland function you pass the result of, where it's even easier to test.</Paragraph>
        <Heading level="2">Follow the document into the browser</Heading>
        <Paragraph>The build compiles the `node` target with `--node-interop`. The browser host imports `View` from the generated adapter `dist/src/View.node.js`, which is portable JavaScript the browser can load directly. `web/browser.mjs` gets the current strings from the Copeland model and calls `View`, and `web/document.mjs` turns the returned document into DOM nodes. Dynamic strings are inserted as text, so a title containing angle brackets displays as text and can't inject markup.</Paragraph>
        <Heading level="2">Change a heading and trace it</Heading>
        <Paragraph>Replace both "Article details" headings in `src/View.tsx` with "Read an article", run `node build.mjs` in a second terminal, and refresh. The heading changes; the prompt doesn't. Select an article and the same heading appears above its title. You changed a Copeland view, rebuilt its module, and the same host picked it up.</Paragraph>
        <Paragraph>If the page is blank, check the build output and the browser console. Serve the page over HTTP so the browser can load ES modules. If a TSX file shows TypeScript errors, [check its owner](/copeland-ts/book/editor-setup/).</Paragraph>
    </Document>;
}
