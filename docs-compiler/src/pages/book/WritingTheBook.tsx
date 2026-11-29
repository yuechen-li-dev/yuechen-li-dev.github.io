export function WritingTheBook(): Document {
    return <Document>
        <Paragraph>The book is written in the same language it teaches. Each chapter is a Copeland TSX function that returns a typed Document. The site compiler uses those documents to build routes, navigation and outlines, and renders regular static HTML. Its stylesheet comes from typed Copeland records.</Paragraph>
        <Heading level="2">The example comes from the page</Heading>
        <Paragraph>The example checker reads the typed document after compilation. It pulls out complete, labeled programs and their expected output and runs the portable examples on both Node and .NET. TypeScript comparisons run on Node, and backend-specific recipes have separate checks. Fragments illustrate syntax; they are not standalone programs.</Paragraph>
        <Heading level="2">Add a chapter</Heading>
        <Paragraph>Create a new function returning a Document, then register its page ID, title and slug in the site’s typed route registry. Run the docs build and explore the chapter from the book index: the entry in the registry also supplies the navigation and chapter order. The [authoring guide](/copeland-ts/writing-docs/) includes the minimal page and build commands.</Paragraph>
    </Document>;
}
