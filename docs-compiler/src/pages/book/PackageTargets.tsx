export function PackageTargets(): Document {
    return <Document>
        <Paragraph>So far each package ran on its own runtime: npm on Node, NuGet on .NET. This chapter crosses the line. A .NET app calls an npm package, and a Node app calls a NuGet library, through bridges Copeland generates from typed contracts.</Paragraph>
        <Heading level="2">Four ways a package call can run</Heading>
        <List>
            <Item>
                <Paragraph>**npm on Node**: a declared export contract and an ordinary ESM import.</Paragraph>
            </Item>
            <Item>
                <Paragraph>**NuGet on .NET**: `PackageReference`, CLR metadata, and a direct in-process call.</Paragraph>
            </Item>
            <Item>
                <Paragraph>**npm from .NET**: a generated Node guest. The contract describes inputs, result and application errors. The call is awaited, because the package runs in another process.</Paragraph>
            </Item>
            <Item>
                <Paragraph>**NuGet from Node**: a generated .NET worker. Select the package methods and declare any data shapes the CLR signatures leave open.</Paragraph>
            </Item>
        </List>
        <Paragraph>Portable code such as the queue rule builds for both targets unchanged. Package calls need compatible contracts and the right runtime assets on each target.</Paragraph>
        <Heading level="2">Run an npm package from .NET</Heading>
        <Paragraph>Use the pinned [CopelandHello sample](https://github.com/yuechen-li-dev/Copeland/tree/c8ca8506ace9869b7aed46b00be0db42ec12d756/samples/copeland-ts/CopelandHello/CopelandHello). Copy the project with its source, contract and lock, then save this `NuGet.Config` beside it, replacing the preview path with your extracted `nuget` directory. Source mapping takes Copeland packages from the preview feed and everything else from NuGet.org; the project-local cache keeps older builds of the preview out.</Paragraph>
        <CodeBlock language="xml">
<configuration>
  <packageSources>
    <clear />
    <add key="preview" value="/path/to/copeland-preview/nuget" />
    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" />
  </packageSources>
  <packageSourceMapping>
    <packageSource key="preview"><package pattern="Copeland.TS.*" /></packageSource>
    <packageSource key="nuget.org"><package pattern="*" /></packageSource>
  </packageSourceMapping>
  <fallbackPackageFolders><clear /></fallbackPackageFolders>
</configuration>
        </CodeBlock>
        <CodeBlock language="console">
npm ci
dotnet restore --configfile NuGet.Config --packages obj/preview-packages
dotnet run --no-restore
        </CodeBlock>
        <CodeBlock language="text">
C# says hello to Copeland through System.String
lodash-es says: helloFromNpm
"helloFromNpm"
        </CodeBlock>
        <Paragraph>Two runtimes and two package ecosystems contributed to that output. The `CopelandNpmContract` names the locked lodash-es export and its data. The SDK emits a Node guest and copies its dependency closure into the build. At runtime the .NET host starts Node and sends the arguments as a framed TSON message; the guest calls lodash-es and replies. The app then hands the string to Newtonsoft.Json, in-process. One program, written once, calling into both ecosystems with typed boundaries the compiler checked.</Paragraph>
        <Paragraph>A framed request costs serialization and a process hop, so keep high-frequency work inside one runtime. Ship the whole publish directory, with Node on PATH.</Paragraph>
        <Heading level="2">Call NuGet from Node and .NET</Heading>
        <Paragraph>The pinned [Newtonsoft.Json round-trip sample](https://github.com/yuechen-li-dev/Copeland/tree/c8ca8506ace9869b7aed46b00be0db42ec12d756/samples/copeland-ts/nuget-roundtrip-m5) goes the other way. Its `nuget-worker.json` selects exact overloads and declares the nested shipment record once. From the restored signatures, the compiler generates the Copeland bindings, the CLR data contracts and the TSON codecs.</Paragraph>
        <CodeBlock language="console">
tscl nuget generate .
tscl build --standalone . --target node --result obj/node.json
tscl build --standalone . --target clr --result obj/clr.json
node dist/node/main.js
dotnet dist/clr/main.dll
        </CodeBlock>
        <Paragraph>Both builds print the serialized shipment after checking it decodes back to the expected values. The Node build calls the .NET worker with a typed request; the .NET build calls the methods directly. The data includes nested records, arrays, nullable fields, and present values such as zero and `false`, which are exactly the values ad-hoc JSON bridges tend to get wrong.</Paragraph>
        <Paragraph>The worker carries declared data shapes. Live CLR objects, arbitrary generic methods and JavaScript callbacks need their own supported boundaries. Node deployment needs the worker directory and the .NET 10 runtime. See the [package interop milestones](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/architecture/copeland-package-interop-milestones.md) for the tested surface.</Paragraph>
    </Document>;
}
