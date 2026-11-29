export function EditorSetup(): Document {
    return <Document>
        <Paragraph>Copeland files and ordinary TypeScript files can live in the same repository, even in the same folder, and both can end in `.ts`. That matters for adoption: you can move one module of an existing TypeScript project to Copeland and leave the rest on `tsc`. The workspace file decides which checker owns each file, and the VS Code extension routes every file to the right language server.</Paragraph>
        <Paragraph>In this chapter you'll set up that split deliberately and confirm it by putting one type error in each kind of file.</Paragraph>
        <Heading level="2">Install matching preview tools</Heading>
        <Paragraph>Install the .NET 10 SDK, Node.js, VS Code 1.99 or newer, and the matching Copeland compiler and VSIX. Put the book’s installed tool directory on PATH for these commands. The editor extension uses the separately installed compiler. Follow the [installation guide](/copeland-ts/installation/) to get the preview artifacts.</Paragraph>
        <Paragraph>Run these checks in the terminal you'll use for the book. `dotnet` should select a 10.x SDK, and the compiler and language server should report the preview version you installed. The extension version is on the Copeland TS card in VS Code's Extensions view.</Paragraph>
        <CodeBlock language="console">
dotnet --version
node --version
tscl --version
tscl language-server --version
        </CodeBlock>
        <Heading level="2">Set up a mixed workspace</Heading>
        <Paragraph>Create an empty folder called `editor-check` with this `EditorCheck.csproj`:</Paragraph>
        <CodeBlock language="xml">
<Project Sdk="Microsoft.NET.Sdk" />
        </CodeBlock>
        <Paragraph>Save this workspace as `tsconfig.tsx`. Files under `src/` belong to Copeland's checker, `tscl`. Files under `legacy/` belong to ordinary TypeScript's checker, `tsc`. The patterns don't overlap, so every file has exactly one owner.</Paragraph>
        <CodeBlock language="tsx">
import { defineTypeScriptWorkspace } from "copeland/workspace";

export default defineTypeScriptWorkspace({
    ownership: "partial",
    tscl: { project: "./EditorCheck.csproj", include: ["src/**"] },
    tsc: { include: ["legacy/**"], compilerOptions: { strict: true } },
});
        </CodeBlock>
        <Paragraph>Save this minimal manifest as `manifest.tsx`. It gives the language server the project's package context.</Paragraph>
        <CodeBlock language="tsx">
import { define } from "tspack/manifest";

export default define(
    <Workspace name="editor-check" runtime="nodejs">
        <Package name="editor-check" version="1.0.0" kind="app" />
    </Workspace>,
);
        </CodeBlock>
        <Paragraph>Put this Copeland code in `src/Main.ts`. The return value is deliberately wrong.</Paragraph>
        <CodeBlock language="copeland-fragment">
export record Label {
    text: string;
}

export function Greeting(): Label {
    return { text: 42 };
}
        </CodeBlock>
        <Paragraph>Put an ordinary TypeScript error in `legacy/Check.ts`:</Paragraph>
        <CodeBlock language="ts">
export const greeting: string = 42;
        </CodeBlock>
        <Paragraph>Open the folder with `code .`. The extension generates its ownership map when the folder opens. To run that step yourself, use **Copeland: Workspace Sync** from the Command Palette, or run:</Paragraph>
        <CodeBlock language="console">
tscl workspace sync
tscl workspace owner src/Main.ts
tscl workspace owner legacy/Check.ts
        </CodeBlock>
        <Heading level="2">Read the two diagnostics</Heading>
        <Paragraph>Open `src/Main.ts`. The status item reads **Copeland TS: tscl**, and the Problems view shows a `tscl` diagnostic saying `Label.text` expects a string. The `record` declaration itself is fine: it's Copeland syntax, and the Copeland server understands it. Now open `legacy/Check.ts`. The status item reads **TypeScript: tsc**, and the error comes from the built-in TypeScript language service.</Paragraph>
        <Paragraph>Replace both `42`s with `"Hello"` and save. Both diagnostics disappear.</Paragraph>
        <Paragraph>The habit to take away: when a file shows errors you don't expect, check its owner first, then read the error from the checker that owns it.</Paragraph>
        <Heading level="2">Troubleshoot the editor route</Heading>
        <List>
            <Item>
                <Paragraph>If the extension can't find the compiler, check PATH in the environment that launched VS Code. The extension can also use the workspace's .NET tool manifest, or an explicit path in `copeland.tsclPath`.</Paragraph>
            </Item>
            <Item>
                <Paragraph>If a file has the wrong owner, check the patterns in `tsconfig.tsx` and run `tscl workspace sync` again. The map is written to `obj/copeland/workspace/editor-ownership.generated.json` and regenerated from the workspace file.</Paragraph>
            </Item>
            <Item>
                <Paragraph>If a terminal check or formatter selects files by path, point it at the TypeScript partition. After a sync, `tsc -p obj/copeland/workspace/tsconfig.generated.json --noEmit` checks only the ordinary TypeScript files.</Paragraph>
            </Item>
        </List>
        <Paragraph>The [VS Code guide](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/vscode.md) lists the extension's commands and the order in which it looks for a compiler.</Paragraph>
    </Document>;
}
