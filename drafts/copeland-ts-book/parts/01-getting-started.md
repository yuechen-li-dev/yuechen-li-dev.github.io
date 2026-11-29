# Part I: Getting started

## 1. Your first program

A Copeland program starts the way a TypeScript program does: a function with a typed return value. The difference
you'll notice first is what the compiler does with it. It checks the program against Copeland's rules, then emits a
JavaScript module you run with Node or a .NET application you run with `dotnet`. In this chapter you'll build for
Node. In chapter 10 you'll build the same source for .NET.

Install the Copeland CLI from the [preview feed](/copeland-ts/installation/) and make sure Node is on your PATH.

### Write the source

In an empty directory, save this as `src/Hello.ts`. The exported `Main` function is the entry point, and its return
annotation says the program produces text.

{{code FirstProgram 1}}

### Declare the project

A Copeland project has three small files. Each one has one job.

`Book.csproj` gives the directory a .NET project identity. Copeland uses it to decide which files it owns, and the
.NET target builds from it later.

{{code FirstProgram 2}}

`tsconfig.tsx` says which files belong to Copeland and which backends exist. It's a typed TSX file, not JSON: your
editor checks it like code. This one declares two targets, `node` and `clr`, for JavaScript and C#.

{{code FirstProgram 3}}

`manifest.tsx` is the package manifest. Both targets use the same entry file and write to their own output path.

{{code FirstProgram 4}}

**TODO:** once `tscl new` (or a `dotnet new` template) exists, replace this section with one command and show the
three files as its output. Three hand-written files for hello world is the first impression the book gives; see
audit item P2.

### Build and run

Run these commands from the directory that contains the three project files.

{{code FirstProgram 5}}

{{code FirstProgram 6}}

The launcher calls `Main` and prints what it returns.

### Let the compiler say no

Change the greeting, build and run again. Then change the return value to the integer `42` and build. The build
fails, and `obj/build.json` reports that an `int` isn't a `string`. In TypeScript you'd get the same error from
`tsc`. The difference is that in Copeland the check is the compiler's, not a separate pass, and there's no `any` to
opt out of it. **Check:** whether `as` type assertions are rejected too; if so, say so here.

Next, set up your editor. Then start the task queue in [Values and functions](#3-values-and-functions).

## 2. Set up your editor

Copeland files and ordinary TypeScript files can live in the same repository, even in the same folder, and both can
end in `.ts`. That matters for adoption: you can move one module of an existing TypeScript project to Copeland and
leave the rest on `tsc`. The workspace file decides which checker owns each file, and the VS Code extension routes
every file to the right language server.

In this chapter you'll set up that split deliberately and confirm it by putting one type error in each kind of file.

### Install matching preview tools

Install the .NET 10 SDK, Node.js, VS Code 1.99 or newer, and the matching Copeland compiler and VSIX. The editor
extension uses the separately installed compiler. Follow the [installation guide](/copeland-ts/installation/) to get
the preview artifacts.

Run these checks in the terminal you'll use for the book. `dotnet` should select a 10.x SDK, and the compiler and
language server should report the preview version you installed. The extension version is on the Copeland TS card
in VS Code's Extensions view.

{{code EditorSetup 1}}

### Set up a mixed workspace

Create an empty folder called `editor-check` with this `EditorCheck.csproj`:

{{code EditorSetup 2}}

Save this workspace as `tsconfig.tsx`. Files under `src/` belong to Copeland's checker, `tscl`. Files under
`legacy/` belong to ordinary TypeScript's checker, `tsc`. The patterns don't overlap, so every file has exactly one
owner.

{{code EditorSetup 3}}

Save this minimal manifest as `manifest.tsx`. It gives the language server the project's package context.

{{code EditorSetup 4}}

Put this Copeland code in `src/Main.ts`. The return value is deliberately wrong.

{{code EditorSetup 5}}

Put an ordinary TypeScript error in `legacy/Check.ts`:

{{code EditorSetup 6}}

Open the folder with `code .`. The extension generates its ownership map when the folder opens. To run that step
yourself, use **Copeland: Workspace Sync** from the Command Palette, or run:

{{code EditorSetup 7}}

### Read the two diagnostics

Open `src/Main.ts`. The status item reads **Copeland TS: tscl**, and the Problems view shows a `tscl` diagnostic
saying `Label.text` expects a string. The `record` declaration itself is fine: it's Copeland syntax, and the Copeland
server understands it. Now open `legacy/Check.ts`. The status item reads **TypeScript: tsc**, and the error comes
from the built-in TypeScript language service.

Replace both `42`s with `"Hello"` and save. Both diagnostics disappear.

The habit to take away: when a file shows errors you don't expect, check its owner first, then read the error from
the checker that owns it.

### Troubleshoot the editor route

- If the extension can't find the compiler, check PATH in the environment that launched VS Code. The extension can
  also use the workspace's .NET tool manifest, or an explicit path in `copeland.tsclPath`.
- If a file has the wrong owner, check the patterns in `tsconfig.tsx` and run `tscl workspace sync` again. The map
  is written to `obj/copeland/workspace/editor-ownership.generated.json` and regenerated from the workspace file.
- If a terminal check or formatter selects files by path, point it at the TypeScript partition. After a sync,
  `tsc -p obj/copeland/workspace/tsconfig.generated.json --noEmit` checks only the ordinary TypeScript files.

The [VS Code guide](https://github.com/yuechen-li-dev/Copeland/blob/e1a2773c830a1dbc2e68c7e06a7c32d13b593124/docs/Copeland/vscode.md)
lists the extension's commands and the order in which it looks for a compiler.
