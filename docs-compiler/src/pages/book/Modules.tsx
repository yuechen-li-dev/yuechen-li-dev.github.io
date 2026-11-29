export function Modules(): Document {
    return <Document>
        <Paragraph>This is the chapter where Copeland's biggest promise becomes concrete. You'll split the scheduling rule into its own module, build the same source for Node and for .NET, and run one test that checks both.</Paragraph>
        <Heading level="2">Choose what each module exports</Heading>
        <Paragraph>Save the rule as `src/Tasks.ts`. `QueueLabel` is public; `FitsToday` is an implementation detail.</Paragraph>
        <CodeBlock language="copeland:Tasks.ts">
function FitsToday(available: int, estimate: int): boolean {
    return estimate > 0 && estimate <= available;
}

export function QueueLabel(available: int, estimate: int): string {
    return if FitsToday(available, estimate) {
        "schedule today"
    } else {
        "defer"
    };
}
        </CodeBlock>
        <Paragraph>The entry module imports the public function and assembles the output.</Paragraph>
        <CodeBlock language="copeland">
import { QueueLabel } from "./Tasks";

export function Main(): string {
    return String.Join([
        "Under budget: " + QueueLabel(5, 2),
        "Exact fit: " + QueueLabel(5, 5),
        "Over budget: " + QueueLabel(5, 6),
        "No time left: " + QueueLabel(0, 2),
        "Zero estimate: " + QueueLabel(5, 0),
    ], String.FromCode(10));
}
        </CodeBlock>
        <CodeBlock language="output">
Under budget: schedule today
Exact fit: schedule today
Over budget: defer
No time left: defer
Zero estimate: defer
        </CodeBlock>
        <Paragraph>Remove `export` from `QueueLabel` and rebuild to see the import fail, then restore it. The private predicate can change freely while callers keep the same typed interface.</Paragraph>
        <Heading level="2">One source, two runtimes</Heading>
        <Paragraph>The workspace from [Your first program](/copeland-ts/book/first-program/) declared two targets. Build both:</Paragraph>
        <CodeBlock language="console">
tscl build --standalone . --target node --result obj/node.json
node dist/main.js

tscl build --standalone . --target clr --result obj/clr.json
dotnet dist/clr/app.dll
        </CodeBlock>
        <Paragraph>Both print the same five lines. The Node target emitted JavaScript; the CLR target built a .NET application. The source, workspace and manifest didn't change; only the `--target` did.</Paragraph>
        <Paragraph>That's possible because the language, not the runtime, defines what the program means. An `int` is a 32-bit integer on both. A record is immutable on both. `with`, `match` and `?` behave identically. Logic written against Copeland's own types is portable by construction. Code that calls a Node API still needs Node, which is why the packages chapters keep host-specific calls at the edges.</Paragraph>
        <Paragraph>Which target is faster depends on the workload; measure yours.</Paragraph>
        <Heading level="2">Test both builds with the same expectations</Heading>
        <Paragraph>This test uses Node's built-in runner to launch both builds and check them against one expected output. Checking against an expectation, not just against each other, catches a mistake both targets share.</Paragraph>
        <CodeBlock language="node-test">
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

const expected = [
    "Under budget: schedule today",
    "Exact fit: schedule today",
    "Over budget: defer",
    "No time left: defer",
    "Zero estimate: defer",
].join("\n") + "\n";

const targets = [
    { name: "Node", command: process.execPath, artifact: "dist/main.js" },
    { name: ".NET", command: "dotnet", artifact: "dist/clr/app.dll" },
];

for (const { name, command, artifact } of targets) {
    test(name + " follows the scheduling rule", () => {
        const output = execFileSync(command, [artifact], {
            encoding: "utf8",
            timeout: 10000,
        });
        assert.equal(output.replaceAll("\r\n", "\n"), expected);
    });
}
        </CodeBlock>
        <CodeBlock language="console">
node --test queue.test.mjs
        </CodeBlock>
        <Paragraph>Two tests pass. Change the fit rule to strict less-than, rebuild both, and both fail on the exact-fit line. Restore it.</Paragraph>
        <Heading level="2">Test at the boundary you ship</Heading>
        <List>
            <Item>
                <Paragraph>**Node:** build first, then test the emitted modules with your usual JavaScript runner. `--node-interop` adds a Node-friendly facade for typed boundaries such as record arguments.</Paragraph>
            </Item>
            <Item>
                <Paragraph>**.NET:** put Copeland tests in `.tsxtest` files in an SDK test project and run `dotnet test`. They run through xUnit on the CLR.</Paragraph>
            </Item>
            <Item>
                <Paragraph>**TSPack:** write `.xtest.tsx` suites against the emitted JavaScript boundary.</Paragraph>
            </Item>
        </List>
        <Heading level="2">Run a Copeland test with xUnit</Heading>
        <Paragraph>Use `dotnet test` when you want to test the rule directly on .NET rather than compare the text printed by a launcher. Make a fresh directory, copy the `Tasks.ts` module from the start of the chapter into it, and save this as `QueueTests.csproj`. The Copeland SDK discovers `.tsxtest` files and runs them through xUnit.</Paragraph>
        <CodeBlock language="xml">
<Project Sdk="Microsoft.NET.Sdk">
    <PropertyGroup>
        <TargetFramework>net10.0</TargetFramework>
    </PropertyGroup>
    <ItemGroup>
        <PackageReference Include="Copeland.TS.Sdk" Version="0.1.0-preview.2" PrivateAssets="all" />
        <CopelandCompile Include="Tasks.ts" />
    </ItemGroup>
</Project>
        </CodeBlock>
        <Paragraph>Save the assertion as `QueueTests.tsxtest` next to the project, using LF line endings. The test attribute reader in this preview does not accept CRLF.</Paragraph>
        <CodeBlock language="copeland-clr-test">
using Xunit;
import { QueueLabel } from "./Tasks";

[Fact]
export function ExactFitCanBeScheduled(): void {
    Assert.True(QueueLabel(5, 5) == "schedule today");
}
        </CodeBlock>
        <Paragraph>Copy the [preview feed configuration](/copeland-ts/book/package-targets/#run-an-npm-package-from-net) to this directory and update its feed path. Set `NUGET_PACKAGES` to the project’s absolute `obj/preview-packages` directory: use the environment variable rather than only passing `--packages` to restore, so the generated xUnit project uses the same cache.</Paragraph>
        <CodeBlock language="powershell">
$env:NUGET_PACKAGES = Join-Path (Get-Location) 'obj/preview-packages'
        </CodeBlock>
        <CodeBlock language="bash">
export NUGET_PACKAGES="$PWD/obj/preview-packages"
        </CodeBlock>
        <CodeBlock language="console">
dotnet restore --configfile NuGet.Config
dotnet test --no-restore
        </CodeBlock>
        <Paragraph>One test should pass. Change the condition in `FitsToday` from “less than or equal” to “less than.” Rerun the test: it now fails because the exact-fit task was deferred. Restore the original condition before moving on.</Paragraph>
        <Paragraph>The [Node migration guide](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/authoring/incremental-migration.md) shows how to move one export of an existing TypeScript project to Copeland while the rest stays on `tsc`. The [authoring guide](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/authoring/copeland-typescript-guide.md) covers host contracts and diagnostics.</Paragraph>
    </Document>;
}
