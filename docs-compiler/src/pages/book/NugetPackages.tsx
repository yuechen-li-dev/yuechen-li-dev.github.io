export function NugetPackages(): Document {
    return <Document>
        <Paragraph>On .NET, the queue can use Newtonsoft.Json to quote a task title. Keep the normal NuGet setup; call the library from Copeland.</Paragraph>
        <Heading level="2">Use a normal SDK project</Heading>
        <Paragraph>The Copeland SDK package adds the compiler to the MSBuild pipeline. Newtonsoft.Json is an ordinary dependency, and `CopelandCompile` lists the Copeland source. See the [Newtonsoft.Json package](https://www.nuget.org/packages/Newtonsoft.Json/13.0.4).</Paragraph>
        <CodeBlock language="xml">
<Project Sdk="Microsoft.NET.Sdk">
    <PropertyGroup>
        <OutputType>Exe</OutputType>
        <TargetFramework>net10.0</TargetFramework>
    </PropertyGroup>
    <ItemGroup>
        <PackageReference Include="Copeland.TS.Sdk" Version="0.1.0-preview.2" PrivateAssets="all" />
        <PackageReference Include="Newtonsoft.Json" Version="13.0.4" />
        <CopelandCompile Include="QueueJson.ts" />
    </ItemGroup>
</Project>
        </CodeBlock>
        <Paragraph>Save this as `QueueJson.ts`. `using` opens a CLR namespace, which may differ from the package ID.</Paragraph>
        <CodeBlock language="copeland-nuget">
using Newtonsoft.Json;

export function Encode(title: string): string {
    return JsonConvert.ToString(title);
}
        </CodeBlock>
        <Paragraph>Call it from `Program.cs`. The SDK generates `Queue.Copeland.QueueJson` for the module, and C# calls it like any other .NET method.</Paragraph>
        <CodeBlock language="csharp">
using Queue.Copeland;

System.Console.WriteLine(QueueJson.Encode("Ship the docs"));
        </CodeBlock>
        <Heading level="2">Restore and run</Heading>
        <Paragraph>Before restoring, copy the [NuGet.Config shown in the next chapter](/copeland-ts/book/package-targets/#run-an-npm-package-from-net) beside the project and update the preview feed path. The package-source mapping selects the same SDK build used by the rest of the book.</Paragraph>
        <CodeBlock language="console">
dotnet restore --configfile NuGet.Config --packages obj/preview-packages
dotnet run --no-restore
        </CodeBlock>
        <CodeBlock language="output">
"Ship the docs"
        </CodeBlock>
        <Heading level="2">What the compiler emitted</Heading>
        <Paragraph>NuGet picks the version and assets for the target framework. MSBuild passes the reference assemblies to Copeland, which reads their metadata, checks the argument and selects the `string` overload. MSBuild then compiles the generated C# together with `Program.cs`. Open `obj/Debug/net10.0/Copeland/QueueJson.g.cs`:</Paragraph>
        <CodeBlock language="csharp">
return global::Newtonsoft.Json.JsonConvert.ToString(title);
        </CodeBlock>
        <Paragraph>A direct call to the library. No reflection, no marshalling, no Node process.</Paragraph>
        <Paragraph>Constructors, readable properties and supported overloads also bind. When a CLR signature is too complex to express, write a small C# wrapper with the simpler signature your module needs. Note that a CLR `null` or a thrown CLR exception doesn't become an `Option` or Result automatically; convert at the boundary. See the [CLR interop guide](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/authoring/copeland-typescript-guide.md#clr-interop).</Paragraph>
        <Paragraph>A NuGet package written *for* Copeland can also ship a package contract that exposes named Copeland modules you `import`. Its build-transitive targets hand the contract to Copeland on restore. See the [Copeland NuGet package design](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/architecture/copeland-nuget-packages.md).</Paragraph>
    </Document>;
}
