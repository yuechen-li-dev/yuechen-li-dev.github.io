export function FirstProgram(): Document {
    return <Document>
        <Paragraph>A Copeland program starts the way a TypeScript program does: a function with a typed return value. The difference you'll notice first is what the compiler does with it. It checks the program against Copeland's rules, then emits a JavaScript module you run with Node or a .NET application you run with `dotnet`. In this chapter you'll build for Node. Later, [build the same source for .NET](/copeland-ts/book/modules-and-testing/).</Paragraph>
        <Paragraph>Install the book’s Copeland CLI from the [installation guide](/copeland-ts/installation/) and make sure Node is on your PATH.</Paragraph>
        <Heading level="2">Write the source</Heading>
        <Paragraph>In an empty directory, save this as `src/Hello.ts`. The exported `Main` function is the entry point, and its return annotation says the program produces text.</Paragraph>
        <CodeBlock language="copeland">
export function Main(): string {
    return "Hello, Copeland!";
}
        </CodeBlock>
        <Heading level="2">Declare the project</Heading>
        <Paragraph>A Copeland project has three small files. Each one has one job.</Paragraph>
        <Paragraph>`Book.csproj` gives the directory a .NET project identity. Copeland uses it to decide which files it owns, and the .NET target builds from it later.</Paragraph>
        <CodeBlock language="xml">
<Project Sdk="Microsoft.NET.Sdk" />
        </CodeBlock>
        <Paragraph>`tsconfig.tsx` says which files belong to Copeland and which backends exist. It's a typed TSX file, not JSON: the compiler reads its typed workspace shape. This one declares two targets, `node` and `clr`, for JavaScript and C#.</Paragraph>
        <CodeBlock language="tsx">
import { defineTypeScriptWorkspace } from "copeland/workspace";

export default defineTypeScriptWorkspace({
    ownership: "partial",
    tscl: {
        project: "./Book.csproj",
        include: ["src/**"],
        targets: {
            node: { backend: "javascript", runtime: "node" },
            clr: { backend: "csharp", runtime: "ryujit", targetFramework: "net10.0" },
        },
    },
});
        </CodeBlock>
        <Paragraph>`manifest.tsx` is the package manifest. Both targets use the same entry file and write to their own output path.</Paragraph>
        <CodeBlock language="tsx">
import { define } from "tspack/manifest";

export default define(
    <Workspace name="book" runtime="nodejs">
        <Package name="book" version="1.0.0" kind="app">
            <Targets rows={[
                { name: "node", export: ".", entry: "src/Hello.ts", runtime: "dist/main.js", deps: [], peers: [] },
                { name: "clr", export: "./clr", entry: "src/Hello.ts", runtime: "dist/clr/app.dll", deps: [], peers: [] },
            ]} />
        </Package>
    </Workspace>,
);
        </CodeBlock>
        <Heading level="2">Build and run</Heading>
        <Paragraph>Run these commands from the directory that contains the three project files.</Paragraph>
        <CodeBlock language="console">
tscl build --standalone . --target node --result obj/build.json
node dist/main.js
        </CodeBlock>
        <CodeBlock language="output">
Hello, Copeland!
        </CodeBlock>
        <Paragraph>The launcher calls `Main` and prints what it returns.</Paragraph>
        <Heading level="2">Let the compiler say no</Heading>
        <Paragraph>Change the greeting, build and run again. Then change the return value to the integer `42` and build. The build fails, and `obj/build.json` reports that an `int` isn't a `string`. Traditional TypeScript also checks the return annotation. Copeland does not have `any` to opt out of the check. Unchecked `as` assertions are not available either; use a checked conversion where one is supported.</Paragraph>
        <Paragraph>Next, [set up your editor](/copeland-ts/book/editor-setup/). Then start the task queue in [Values and functions](/copeland-ts/book/values-and-functions/).</Paragraph>
    </Document>;
}
