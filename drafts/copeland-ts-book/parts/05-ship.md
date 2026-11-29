# Part V: Ship the UI

## 22. Test the UI

The article panel has two kinds of behavior worth testing. The reducer decides which responses belong to the
current selection. The browser host puts those decisions on screen and connects them to controls. Because the
decisions are pure Copeland functions, the first kind needs no browser at all, and that's where most of the panel's
bugs would live.

### Test the compiled reducer

From `examples/article-panel`, build the fixture and run its tests with Node. They import the same exports the
browser uses, so they test the emitted code and the JavaScript boundary together.

{{code UiTesting 1}}

Read the first test as a sequence of decisions: start two selections, keep both request IDs, and deliver the first
result after the second selection started. The model is unchanged. A result with the active ID would update it.

{{code UiTesting 2}}

This is the race from chapter 19, written as five lines that run in milliseconds and fail the same way every time.
No timers, no mocked network, no flakiness. Compare that with reproducing "sometimes the wrong article shows up" in
a browser.

The test uses structural equality on the returned model: the fields still describe the same state. It makes no
assumption about whether two calls return the same JavaScript object.

The other tests check that a real failure enables retry, that invalid queries produce typed errors, and that the
view emits a heading and a text run. When one fails, you know which boundary broke before you open a browser.

### Exercise the browser behavior

Run `node serve.mjs` after building, or use the [live demo](/copeland-ts/book/example/). Check the visible state
after each step.

- Choose **Patterns in UI**, then **Records in practice** before the first completes. **Records in practice**
  stays when the old completion arrives.
- Check **Fail next load**, choose **Records in practice**, wait, then **Retry**. The title returns.
- Focus **Search articles**, enter `records`, press Enter, then submit `x`. A validation message appears, focus is
  on the field, and the previous results stay. Clear and submit to show both articles.
- Repeat the search at 320 CSS pixels. Every control is reachable by keyboard and nothing scrolls horizontally.

If you automate this, find controls by role and name and wait for observable outcomes, such as the retry button
becoming enabled. Keep completion-order tests in the reducer suite, where you control the order exactly. A browser
test still earns its place: it catches the host passing the wrong model or request ID.

## 23. Build and publish the UI

Build the panel and serve the output from an empty directory. That proves the published files run on their own.

### Build the deployable directory

`build.mjs` compiles the target, then copies the page shell, browser adapter and stylesheet into `dist/`. The
compiler replaces its output directory on each successful build.

{{code UiPublishing 1}}

`dist/index.html` loads `browser.mjs` and `style.css` from the same directory. The browser module imports the
generated model and view through `src/Panel.node.js` and `src/View.node.js`, which import other generated files.
Copy the whole `dist/` tree so relative imports resolve.

### Test a copy from outside the project

Make a temporary deployment copy and serve it (PowerShell):

{{code UiPublishing 2}}

The copied page should open on **Choose an article**. Run the browser checks from chapter 22. If a module fails to
load, check the Network tab: an HTML error page returned for a module URL usually shows up as a MIME type error.

### Publish under your URL

Put the contents of `dist/` under the document root or a subdirectory. The sample uses relative paths, so the same
tree works under a prefix. Keep the trailing slash on directory URLs such as `/copeland-ts/book/example/`. The book
publishes its own copy at [the live article panel](/copeland-ts/book/example/).

What you've shipped is static files: an HTML page, a stylesheet, and ES modules the browser loads directly. The
Copeland compiler is a build tool; nothing Copeland-specific runs on the server. Keep the source, shell and build
scripts in version control and publish the generated files together.
