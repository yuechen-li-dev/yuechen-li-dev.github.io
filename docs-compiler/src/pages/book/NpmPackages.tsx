export function NpmPackages(): Document {
    return <Document>
        <Paragraph>The queue needs to turn a title into a camel-case label. The `change-case` package does that. Declare the dependency and the one export the queue calls; Copeland emits a normal JavaScript import and Node runs the package.</Paragraph>
        <Heading level="2">Set up the compiler and package manager</Heading>
        <Paragraph>Start in an empty directory with Node.js 22 and the .NET 10 SDK. Install [TSPack v0.1.14-m80i.2](https://github.com/yuechen-li-dev/tspack/releases/tag/v0.1.14-m80i.2). Install the [book toolchain](/copeland-ts/installation/) into `./tools` in this project, using the absolute path to the book’s feed in the installation command.</Paragraph>
        <Heading level="2">Declare the dependency and its signature</Heading>
        <Paragraph>Save this as `manifest.tsx`. On Windows, use `./tools/tscl.exe` as the compiler path; on Linux use the path shown.</Paragraph>
        <CodeBlock language="tsx">
import { define, dep, npm } from "tspack/manifest";

const changeCase = dep(npm("change-case", "5.4.4"));

export default define(
    <Workspace name="queue-npm" runtime="nodejs">
        <Package name="queue-npm" version="1.0.0" kind="app"
            compiler="tscl" compilerPath="./tools/tscl"
            dependencies={{ values: [changeCase] }}>
            <Policies types={{ missingTypes: "ignore" }} />
            <Targets rows={[{
                name: "node",
                export: ".",
                entry: "src/Main.ts",
                runtime: "dist/main.js",
                deps: [changeCase],
                npmContracts: [{
                    package: "change-case",
                    exports: [{ name: "camelCase", parameters: ["string"], result: "string" }],
                }],
            }]} />
        </Package>
    </Workspace>,
);
        </CodeBlock>
        <Paragraph>The dependency tells TSPack what to resolve and lock. The `npmContracts` entry tells Copeland the type of the one export you use: `camelCase` takes a string and returns a string. You don't need a `.d.ts` file, and you don't declare the whole library, only the call your code makes. The real function has optional settings; the queue asserts the one-argument form it needs. See the [change-case package](https://www.npmjs.com/package/change-case/v/5.4.4).</Paragraph>
        <Paragraph>Save the project identity as `Queue.csproj`:</Paragraph>
        <CodeBlock language="xml">
<Project Sdk="Microsoft.NET.Sdk" />
        </CodeBlock>
        <Paragraph>Save the workspace as `tsconfig.tsx`:</Paragraph>
        <CodeBlock language="tsx">
import { defineTypeScriptWorkspace } from "copeland/workspace";

export default defineTypeScriptWorkspace({
    ownership: "partial",
    tscl: {
        project: "./Queue.csproj",
        include: ["src/**"],
        targets: {
            node: { backend: "javascript", runtime: "node" },
        },
    },
});
        </CodeBlock>
        <Paragraph>And the entry point as `src/Main.ts`. It looks exactly like a TypeScript import.</Paragraph>
        <CodeBlock language="copeland-npm">
import { camelCase } from "change-case";

export function Main(): string {
    return camelCase("Ship the docs");
}
        </CodeBlock>
        <Heading level="2">Resolve, build and run</Heading>
        <CodeBlock language="console">
tspack update
tspack sync
tspack build node
node dist/main.js
        </CodeBlock>
        <CodeBlock language="output">
shipTheDocs
        </CodeBlock>
        <Paragraph>`update` resolves dependencies and writes the lockfile; commit it. `sync` reproduces that resolution on another checkout. Build through TSPack so it hands the resolved contract to the compiler.</Paragraph>
        <Heading level="2">What the compiler emitted</Heading>
        <Paragraph>Open `dist/src/Main.js`. The import and the call survive as written:</Paragraph>
        <CodeBlock language="javascript">
import { camelCase } from "change-case";

function Main() {
    return camelCase("Ship the docs");
}

export { Main };
        </CodeBlock>
        <Paragraph>There's no wrapper and no runtime layer. Node resolves the import to the installed package, which must be present where you run or deploy.</Paragraph>
        <Paragraph>Pass `42` to `camelCase` and the build fails before Node runs. Remove the export from the contract and the import no longer binds. The contract is an assertion about the package, so rerun your tests when you update the lockfile. A JavaScript exception thrown by the package stays a host exception unless you handle it at the boundary.</Paragraph>
        <Paragraph>A browser target needs a browser-compatible entry for the package; Node built-ins and native addons don't get browser implementations from a manifest. TSPack has a separate [browser materialization path](https://github.com/yuechen-li-dev/tspack/blob/c830bd678f3e74700f89851af4f394d5a4054012/docs/reviews/tspack-tscl-browser-m1.md) that prepares package entries and an import map.</Paragraph>
    </Document>;
}
