export function ComingFromTypeScript(): Document {
    return <Document>
        <Paragraph>Copeland TS keeps the TypeScript syntax you already read, but it is not a drop-in compiler for TypeScript. Use this map when a familiar pattern does not transfer as written.</Paragraph>
        <Heading level="2">What carries over</Heading>
        <Paragraph>Start with functions, local `import` and `export`, annotations and local inference, `const` and `let`, familiar loops, and `async`/`await`. A `const` still prevents rebinding. A `let` lets you pick a different value, not mutate the fields of an immutable record.</Paragraph>
        <Heading level="2">Translate the intent</Heading>
        <List>
            <Item><Paragraph>Use [whole numbers and boolean conditions](/copeland-ts/book/values-and-functions/) where a TypeScript rule might use `number` and truthiness. An application condition must actually be a boolean.</Paragraph></Item>
            <Item><Paragraph>Use [records and with](/copeland-ts/book/records-and-collections/) when an object describes a value, and [classes](/copeland-ts/book/classes/) when construction and updates must protect an invariant. A Copeland class has associated functions and no mutable `this`.</Paragraph></Item>
            <Item><Paragraph>Use [payload enums and match](/copeland-ts/book/enums-and-match/) where a TypeScript union would carry a `kind` tag. Use [Option and Result](/copeland-ts/book/absence-and-failure/) for absence and failure instead of nullish values and unchecked exceptions.</Paragraph></Item>
            <Item><Paragraph>Use an [interface as a requirement](/copeland-ts/book/types-and-interfaces/) on a generic operation. Type aliases let you name an existing type; they do not turn a new record into a structural object type.</Paragraph></Item>
            <Item><Paragraph>Give a [pending operation](/copeland-ts/book/async-estimates/) the type it will eventually return in the async function’s signature. The call gives you an `Async` value; awaiting it gives you the declared result.</Paragraph></Item>
        </List>
        <Heading level="2">Where a mechanical rewrite stops</Heading>
        <Paragraph>Ordinary runtime parameters do not have default arguments: pass a value or offer a helper. Defaults on static template parameters are a separate build-time facility. Unchecked `as` assertions and `any` are not migration escape hatches. First-class callables name outer runtime values in a `capture` clause; dedicated constructs such as `batch` have their own rules.</Paragraph>
        <Heading level="2">Migrate one boundary at a time</Heading>
        <Paragraph>Use the [mixed editor workspace](/copeland-ts/book/editor-setup/) to keep `tsc` in charge of untouched files. The [incremental migration guide](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/authoring/incremental-migration.md) shows how to move one operation at a time behind a Node facade. Pair each move with an output or behavior test before switching its callers.</Paragraph>
    </Document>;
}
