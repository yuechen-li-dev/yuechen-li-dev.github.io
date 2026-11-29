export function Installation(): Document {
    return <Document>
        <Paragraph>The book targets the **Copeland TS 0.1.0-preview.2 book build**, with the **.NET 10 SDK** and **Node.js 22**. For editor support, also install **VS Code 1.99 or newer**. Use the specific artifact below: earlier previews do not contain the complete book toolchain.</Paragraph>
        <Heading level="2">Get the book build</Heading>
        <Paragraph>Sign in to GitHub and download the `copeland-ts-0.1.0-preview.2` from the [qualified GitHub Actions run](https://github.com/yuechen-li-dev/Copeland/actions/runs/46218281965). Extract it into a directory named `copeland-preview`. It contains the NuGet feed and the VS Code extension. This is a workflow artifact, not a registry release.</Paragraph>
        <Paragraph>If the artifact is no longer available, clone [the pinned Copeland source](https://github.com/yuechen-li-dev/Copeland/tree/c8ca8506ace9869b7aed46b00be0db42ec12d756) and check out `c8ca8506ace9869b7aed46b00be0db42ec12d756`. Run these commands from the checkout to recreate the tool and SDK feed. The same source tree builds both packages on Windows or Linux. Run `dotnet --version` in the checkout first: it must select a 10.x SDK. If it selects a newer major, add a `global.json` in the checkout that selects one of the .NET 10 SDKs shown by `dotnet --list-sdks`.</Paragraph>
        <CodeBlock language="console">
dotnet pack src/Copeland/Copeland.Cli/Copeland.Cli.csproj -c Release -o copeland-preview/nuget
dotnet pack src/Copeland/Copeland.TS.MSBuild/Copeland.TS.MSBuild.csproj -c Release -o copeland-preview/nuget
        </CodeBlock>
        <Paragraph>If you also need the extension after the download expires, the [preview release build script](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/tools/Build-CopelandPreviewRelease.ps1) builds the full archive on Windows. Use its `artifacts/releases/0.1.0-preview.2` directory in place of `copeland-preview`.</Paragraph>
        <Heading level="2">Install an isolated copy of the compiler</Heading>
        <Paragraph>Create `BookTool.Config` in your working directory. Replace the source value with the absolute path to the extracted or rebuilt `copeland-preview/nuget` directory. The configuration clears other feeds so the install cannot select a different same-version package.</Paragraph>
        <CodeBlock language="xml">
<configuration>
  <packageSources>
    <clear />
    <add key="book-preview" value="/absolute/path/to/copeland-preview/nuget" />
  </packageSources>
</configuration>
        </CodeBlock>
        <CodeBlock language="console">
dotnet tool install Copeland.TS.Tool --version 0.1.0-preview.2 --tool-path ./tools --configfile BookTool.Config --no-cache
        </CodeBlock>
        <Paragraph>Use a fresh `tools` directory if you already installed another preview there. Choose the command for your shell to put the installed tool first on PATH for this terminal.</Paragraph>
        <CodeBlock language="powershell">
$env:PATH = "$(Resolve-Path ./tools);$env:PATH"
tscl --version
        </CodeBlock>
        <CodeBlock language="bash">
export PATH="$(pwd)/tools:$PATH"
tscl --version
        </CodeBlock>
        <Paragraph>The tool should print `0.1.0-preview.2`. If you want the extension, run the following from the directory containing the downloaded archive, then [verify editor ownership](/copeland-ts/book/editor-setup/). For an existing VS Code window, set `copeland.tsclPath` to the absolute path of this compiler if the window did not inherit your terminal's PATH.</Paragraph>
        <CodeBlock language="console">
code --install-extension ./copeland-preview/vscode/copeland-ts-0.1.0-preview.2.vsix --force
        </CodeBlock>
        <Paragraph>Install the [pinned TSPack release](https://github.com/yuechen-li-dev/tspack/releases/tag/v0.1.14-m80i.2) when you reach the npm chapter. You do not need it to run [your first program](/copeland-ts/book/first-program/) or the article panel.</Paragraph>
    </Document>;
}
