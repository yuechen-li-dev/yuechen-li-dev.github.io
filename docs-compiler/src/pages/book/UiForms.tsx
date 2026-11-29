export function UiForms(): Document {
    return <Document>
        <Paragraph>Search narrows the article list. The field holds a draft; a valid query applies on submit. An invalid one returns focus to the field and leaves the previous results visible.</Paragraph>
        <Heading level="2">Give the input an accessible name</Heading>
        <Paragraph>The **Search articles** label names the field, and a native **Search** button submits. Enter and a click go through the same submit listener; the host prevents navigation because search updates the page in place.</Paragraph>
        <CodeBlock language="html">
<form id="article-search" role="search" aria-label="Articles">
  <label for="query">Search articles</label>
  <div class="search-controls">
    <input id="query" name="query" type="search" aria-describedby="query-error">
    <button type="submit">Search</button>
  </div>
  <p id="query-error" hidden></p>
  <p id="search-status" role="status">2 articles</p>
</form>
        </CodeBlock>
        <Paragraph>The error sits beside the field and is tied to it with `aria-describedby`. A status region announces the result count without moving focus. See the W3C guidance on [labels](https://www.w3.org/WAI/tutorials/forms/labels/) and [status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).</Paragraph>
        <Heading level="2">Validation is a Copeland function</Heading>
        <Paragraph>The input owns the draft while you type. On submit, the host trims the text and passes it to `ValidateQuery`. The Copeland function owns which queries the application accepts: empty clears the filter; anything else must be 2 to 60 UTF-16 code units.</Paragraph>
        <CodeBlock language="copeland-fragment">
export function ValidateQuery(query: string): string ! string {
    if (query != "" && query.length < 2) { return err("Use at least 2 characters."); }
    if (query.length > 60) { return err("Use at most 60 characters."); }
    return ok(query);
}
        </CodeBlock>
        <Paragraph>`string ! string` is the [Result type](/copeland-ts/book/absence-and-failure/), with a message as its error. On `ok`, the host filters the rows and updates the count. On `err`, it shows the message, sets `aria-invalid`, keeps the old results and focuses the field. The rule lives in one typed place; the same function could validate the same query on a .NET server.</Paragraph>
        <Heading level="2">Give each outcome its own meaning</Heading>
        <List>
            <Item>
                <Paragraph>Submit `records`: the list narrows to **Records in practice**. Submit blank: both return.</Paragraph>
            </Item>
            <Item>
                <Paragraph>Submit `x` after a valid search: **Use at least 2 characters.** appears and the previous results stay.</Paragraph>
            </Item>
            <Item>
                <Paragraph>Submit `unmatched`: a valid query with zero matches. The status reads **0 articles**; the field stays valid.</Paragraph>
            </Item>
            <Item>
                <Paragraph>Choose an article with **Fail next load** checked: that failure belongs to the details and offers **Retry**. The query stays valid.</Paragraph>
            </Item>
        </List>
        <Paragraph>Four different outcomes, four different presentations. That's what typed results buy you in a UI.</Paragraph>
        <Heading level="2">Run it with a keyboard</Heading>
        <Paragraph>Tab to **Search articles**, type `records`, press Enter, and check that the status reads **1 article**. Tab to **Records in practice**, activate it, and wait for the title. Repeat with invalid input: focus returns to the field; correct it and the error clears. Repeat at a narrow width, and with a screen reader if you have one.</Paragraph>
    </Document>;
}
