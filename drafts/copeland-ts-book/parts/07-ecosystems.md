# Part VII: Two ecosystems

A new language usually means a new, empty package ecosystem. Copeland starts with two full ones. On Node it imports
npm packages and emits ordinary ESM imports. On .NET it reads NuGet assemblies' metadata and emits direct C# calls.
And when a call has to cross from one runtime to the other, Copeland can generate both ends of the bridge from one
typed contract.

## 26. Use npm packages

The queue needs to turn a title into a camel-case label. The `change-case` package does that. Declare the dependency
and the one export the queue calls; Copeland emits a normal JavaScript import and Node runs the package.

### Set up the compiler and package manager

Start in an empty directory with Node, .NET 10 and
[TSPack v0.1.14-m80i.2](https://github.com/yuechen-li-dev/tspack/releases/tag/v0.1.14-m80i.2). Build the compiler
revision this book uses into `tools`. The published Preview 1 CLI rejects this TSPack request with
`COPE-TSCL-0005`.

{{code NpmPackages 1}}

**TODO (audit P1):** remove this step once a preview release supports the TSPack build path.

### Declare the dependency and its signature

Save this as `manifest.tsx`. On Windows, use `./tools/Copeland.Cli.exe` as the compiler path.

{{code NpmPackages 2}}

The dependency tells TSPack what to resolve and lock. The `npmContracts` entry tells Copeland the type of the one
export you use: `camelCase` takes a string and returns a string. You don't need a `.d.ts` file, and you don't
declare the whole library, only the call your code makes. The real function has optional settings; the queue
asserts the one-argument form it needs. See the [change-case package](https://www.npmjs.com/package/change-case/v/5.4.4).

Save the project identity as `Queue.csproj`:

{{code NpmPackages 3}}

Save the workspace as `tsconfig.tsx`:

{{code NpmPackages 4}}

And the entry point as `src/Main.ts`. It looks exactly like a TypeScript import.

{{code NpmPackages 5}}

### Resolve, build and run

{{code NpmPackages 6}}

{{code NpmPackages 7}}

`update` resolves dependencies and writes the lockfile; commit it. `sync` reproduces that resolution on another
checkout. Build through TSPack so it hands the resolved contract to the compiler.

### What the compiler emitted

Open `dist/src/Main.js`. The import and the call survive as written:

{{code NpmPackages 8}}

There's no wrapper and no runtime layer. Node resolves the import to the installed package, which must be present
where you run or deploy.

Pass `42` to `camelCase` and the build fails before Node runs. Remove the export from the contract and the import no
longer binds. The contract is an assertion about the package, so rerun your tests when you update the lockfile. A
JavaScript exception thrown by the package stays a host exception unless you handle it at the boundary.

A browser target needs a browser-compatible entry for the package; Node built-ins and native addons don't get
browser implementations from a manifest. TSPack has a separate
[browser materialization path](https://github.com/yuechen-li-dev/tspack/blob/c830bd678f3e74700f89851af4f394d5a4054012/docs/reviews/tspack-tscl-browser-m1.md)
that prepares package entries and an import map.

## 27. Use NuGet packages

On .NET, the queue can use Newtonsoft.Json to quote a task title. Keep the normal NuGet setup; call the library from
Copeland.

### Use a normal SDK project

The Copeland SDK package adds the compiler to the MSBuild pipeline. Newtonsoft.Json is an ordinary dependency, and
`CopelandCompile` lists the Copeland source. See the
[Newtonsoft.Json package](https://www.nuget.org/packages/Newtonsoft.Json/13.0.4).

{{code NugetPackages 1}}

Save this as `QueueJson.ts`. `using` opens a CLR namespace, which may differ from the package ID.

{{code NugetPackages 2}}

Call it from `Program.cs`. The SDK generates `Queue.Copeland.QueueJson` for the module, and C# calls it like any
other .NET method.

{{code NugetPackages 3}}

### Restore and run

{{code NugetPackages 4}}

{{code NugetPackages 5}}

### What the compiler emitted

NuGet picks the version and assets for the target framework. MSBuild passes the reference assemblies to Copeland,
which reads their metadata, checks the argument and selects the `string` overload. MSBuild then compiles the
generated C# together with `Program.cs`. Open `obj/Debug/net10.0/Copeland/QueueJson.g.cs`:

{{code NugetPackages 6}}

A direct call to the library. No reflection, no marshalling, no Node process.

Constructors, readable properties and supported overloads also bind. When a CLR signature is too complex to
express, write a small C# wrapper with the simpler signature your module needs. Note that a CLR `null` or a thrown
CLR exception doesn't become an `Option` or Result automatically; convert at the boundary. See the
[CLR interop guide](https://github.com/yuechen-li-dev/Copeland/blob/101b5b3826f7fbf3f2f564036756bd8991d51b3b/docs/Copeland/authoring/copeland-typescript-guide.md#clr-interop).

A NuGet package written *for* Copeland can also ship a package contract that exposes named Copeland modules you
`import`. Its build-transitive targets hand the contract to Copeland on restore. See the
[Copeland NuGet package design](https://github.com/yuechen-li-dev/Copeland/blob/101b5b3826f7fbf3f2f564036756bd8991d51b3b/docs/Copeland/architecture/copeland-nuget-packages.md).

## 28. Use both ecosystems in one app

So far each package ran on its own runtime: npm on Node, NuGet on .NET. This chapter crosses the line. A .NET app
calls an npm package, and a Node app calls a NuGet library, through bridges Copeland generates from typed contracts.

### Four ways a package call can run

- **npm on Node**: a declared export contract and an ordinary ESM import.
- **NuGet on .NET**: `PackageReference`, CLR metadata, and a direct in-process call.
- **npm from .NET**: a generated Node guest. The contract describes inputs, result and application errors. The call
  is awaited, because the package runs in another process.
- **NuGet from Node**: a generated .NET worker. Select the package methods and declare any data shapes the CLR
  signatures leave open.

Portable code such as the queue rule builds for both targets unchanged. Package calls need compatible contracts and
the right runtime assets on each target.

### Run an npm package from .NET

Use the pinned [CopelandHello sample](https://github.com/yuechen-li-dev/Copeland/tree/e1a2773c830a1dbc2e68c7e06a7c32d13b593124/samples/copeland-ts/CopelandHello/CopelandHello).
Copy the project with its source, contract and lock, then save this `NuGet.Config` beside it, replacing the preview
path with your extracted `nuget` directory. Source mapping takes Copeland packages from the preview feed and
everything else from NuGet.org; the project-local cache keeps older builds of the preview out.

{{code PackageTargets 1}}

{{code PackageTargets 2}}

{{code PackageTargets 3}}

Two runtimes and two package ecosystems contributed to that output. The `CopelandNpmContract` names the locked lodash-es export and its data.
The SDK emits a Node guest and copies its dependency closure into the build. At runtime the .NET host starts Node and
sends the arguments as a framed TSON message; the guest calls lodash-es and replies. The app then hands the string to
Newtonsoft.Json, in-process. One program, written once, calling into both ecosystems with typed boundaries the
compiler checked.

A framed request costs serialization and a process hop, so keep high-frequency work inside one runtime. Ship the
whole publish directory, with Node on PATH.

### Call NuGet from Node and .NET

The pinned [Newtonsoft.Json round-trip sample](https://github.com/yuechen-li-dev/Copeland/tree/e1a2773c830a1dbc2e68c7e06a7c32d13b593124/samples/copeland-ts/nuget-roundtrip-m5)
goes the other way. Its `nuget-worker.json` selects exact overloads and declares the nested shipment record once.
From the restored signatures, the compiler generates the Copeland bindings, the CLR data contracts and the TSON
codecs.

{{code PackageTargets 4}}

Both builds print the serialized shipment after checking it decodes back to the expected values. The Node build
calls the .NET worker with a typed request; the .NET build calls the methods directly. The data includes nested
records, arrays, nullable fields, and present values such as zero and `false`, which are exactly the values ad-hoc
JSON bridges tend to get wrong.

The worker carries declared data shapes. Live CLR objects, arbitrary generic methods and JavaScript callbacks need
their own supported boundaries. Node deployment needs the worker directory and the .NET 10 runtime. See the
[package interop milestones](https://github.com/yuechen-li-dev/Copeland/blob/e1a2773c830a1dbc2e68c7e06a7c32d13b593124/docs/Copeland/architecture/copeland-package-interop-milestones.md)
for the tested surface.
