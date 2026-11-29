# Part VIII: Beyond applications

Copeland TS has *profiles*: subsets of the language, plus a few profile-specific additions, for jobs other than
application logic. You've already used one. The views in Part III were written in the `TextDocuments` profile. This
part shows two more places the language runs, both of which you can inspect today.

## 29. This book is a Copeland program

Every page you've read was produced by Copeland. The book's chapters are Copeland TSX functions that return a
`Document`. Here is the beginning of the book's index page, from `docs-compiler/src/pages/book/Book.tsx`:

```tsx
export function Book(): Document {
    return <Document>
        <Paragraph>This book is for developers who already write JavaScript or TypeScript. It assumes you know functions, modules, and how to run a Node program. Start by compiling a small Copeland program, then learn the types and control flow you’ll use in an interactive UI.</Paragraph>
```

The site generator around the chapters is Copeland too. It plans routes, builds the navigation from a typed page
table, and renders each article. Rendering can fail, so it says so in its signature, with the Result type from
chapter 7:

```ts
export function RenderArticle(plan: PagePlan, parts: DocumentPart[]): StaticFile ! string {
```

A malformed route is a build error with a message, not a 404 discovered after publishing. Even the site's
stylesheet is generated from typed Copeland records rather than written as CSS by hand.

That's the argument of this book applied to itself. Documentation is usually the least-checked code in a project:
prose in Markdown, examples that drift from the code they describe. Here the pages are typed values, and the
examples are tests. `scripts/check-book-examples.mjs` reads the book's documents through the same generated site
module, finds every Copeland program, builds it for **both** the Node and CLR targets, runs each build, and compares
what it prints with the output shown on the page. A chapter can't show a program without its expected output, and an
example that drifts from the compiler fails the check on both runtimes. Every "both builds print the same output" in
this book is enforced, not claimed.

**TODO:** a short walkthrough of adding a page: declare the page in `Site.ts`, write its `Document`, build, and watch
the navigation update. That's the best possible "Writing docs" example, and it already exists as a page
(`/copeland-ts/writing-docs/`).

## 30. Shaders in the same language

Copeland's GPU profile, called Visual TypeScript, compiles to GPU shaders: HLSL and SPIR-V for Vulkan, and WGSL for
WebGPU in the browser. Aurelian, the game engine in the Copeland repository, writes its renderer in it. Here are two
functions from its tone-mapping pass, `src/Aurelian/Aurelian.Shaders/Assets/PostProcessing/ToneMapColor3D.v.ts`:

```ts
function Filmic(x: f32): f32 {
    let limited: f32 = Min(x, 60000.0);
    return Clamp((limited * (2.51 * limited + 0.03)) / (limited * (2.43 * limited + 0.59) + 0.14), 0.0, 1.0);
}
function EncodeSrgb(x: f32): f32 {
    if (x <= 0.0031308)
    {
        return x * 12.92;
    }
    return 1.055 * Pow(x, 1.0 / 2.4) - 0.055;
}
```

You can read that without knowing anything about shaders. The profile has GPU scalar and vector types (`f32`,
`u32`, `float4`), GPU intrinsics such as `Min`, `Clamp` and `Pow`, and its own binding rule: `const` is a
compile-time constant, `let` an immutable runtime value and `var` a mutable local. Everything else, including
functions, `if`, typed parameters and generics, is the language you've been writing.

The WGSL backend is a managed .NET assembly with no native shader compiler behind it. It has been qualified running
inside browser WebAssembly, producing shaders that executed on WebGPU in Edge.

Why this matters even if you never write a shader: it's evidence that Copeland's design isn't tied to one runtime
model. The same frontend, binder and type system target JavaScript, C#, and GPU code, because the language defines
its own semantics and treats each runtime as a backend.

See the [Visual TypeScript language guide](https://github.com/yuechen-li-dev/Copeland/blob/b63aa03e/docs/Aurelian/visual-typescript-language-port.md)
and the [WGSL backend release notes](https://github.com/yuechen-li-dev/Copeland/blob/b63aa03e/docs/release/VD-WGSL-X0.md).

**Check:** pin these two links to a full commit hash, and confirm the WGSL qualification wording against
`VD-WGSL-X0.md` ("Accepted, 2026-10-05, for the existing bounded graphics profile").

## TODO chapters

These features are in the compiler and referenced by the book, but not taught:

- **TSON**: Copeland's typed data notation, used for assets and for the cross-runtime messages in chapter 28. A
  chapter should load a TSON file into records and show the schema check.
- **Record table changes and identities**: the table chapters in the language docs (`copeland-ts-table-changes.md`,
  `copeland-ts-table-identities-m0.md`).
- **Native `int64`**: `copeland-ts-native-int64.md`. One paragraph in chapter 3 would do.
