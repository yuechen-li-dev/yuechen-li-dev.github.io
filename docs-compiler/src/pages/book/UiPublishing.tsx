export function UiPublishing(): Document {
    return <Document>
        <Paragraph>Build the panel and serve the output from an empty directory. That proves the published files run on their own.</Paragraph>
        <Heading level="2">Build the deployable directory</Heading>
        <Paragraph>`build.mjs` compiles the target, then copies the page shell, browser adapter and stylesheet into `dist/`. The compiler replaces its output directory on each successful build.</Paragraph>
        <CodeBlock language="console">
node build.mjs
node --test tests/panel.test.mjs
        </CodeBlock>
        <Paragraph>`dist/index.html` loads `browser.mjs` and `style.css` from the same directory. The browser module imports the generated model and view through `src/Panel.node.js` and `src/View.node.js`, which import other generated files. Copy the whole `dist/` tree so relative imports resolve.</Paragraph>
        <Heading level="2">Test a copy from outside the project</Heading>
        <Paragraph>Make a temporary deployment copy and serve it (PowerShell):</Paragraph>
        <CodeBlock language="powershell">
$deployment = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid())
New-Item -ItemType Directory -Path $deployment
Copy-Item -Path dist/* -Destination $deployment -Recurse
node serve.mjs $deployment
        </CodeBlock>
        <Paragraph>The copied page should open on **Choose an article**. Run the [browser checks](/copeland-ts/book/test-your-ui/). If a module fails to load, check the Network tab: an HTML error page returned for a module URL usually shows up as a MIME type error.</Paragraph>
        <Heading level="2">Publish under your URL</Heading>
        <Paragraph>Put the contents of `dist/` under the document root or a subdirectory. The sample uses relative paths, so the same tree works under a prefix. Keep the trailing slash on directory URLs such as `/copeland-ts/book/example/`. The book publishes its own copy at [the live article panel](/copeland-ts/book/example/).</Paragraph>
        <Paragraph>What you've shipped is static files: an HTML page, a stylesheet, and ES modules the browser loads directly. The Copeland compiler is a build tool; nothing Copeland-specific runs on the server. Keep the source, shell and build scripts in version control and publish the generated files together.</Paragraph>
    </Document>;
}
