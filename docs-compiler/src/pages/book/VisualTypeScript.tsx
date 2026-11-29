export function VisualTypeScript(): Document {
    return <Document>
        <Paragraph>Visual TypeScript is Copeland’s GPU profile. It shares familiar syntax such as typed functions and generic parameters but has shader-specific types and rules. In the pinned compiler source, Aurelian uses it for post-processing, including [tone mapping](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/src/Aurelian/Aurelian.Shaders/Assets/PostProcessing/ToneMapColor3D.v.ts).</Paragraph>
        <Heading level="2">Read it as shader code</Heading>
        <Paragraph>In this profile, `f32` is a GPU scalar, and operations such as `Clamp` are shader intrinsics rather than JavaScript library calls. The binding rules are also profile-specific: `const` declares a compile-time constant, `let` an immutable runtime value and `var` a mutable local.</Paragraph>
        <Heading level="2">What was qualified</Heading>
        <Paragraph>The managed WGSL emitter was run inside browser WebAssembly and produced shaders that executed on Edge WebGPU. This was a qualification of the bounded graphics profile, not a claim that every Visual TypeScript shader is portable to WGSL. The Vulkan path uses separate shader tooling.</Paragraph>
        <Paragraph>See the [Visual TypeScript language guide](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Aurelian/visual-typescript-language-port.md) and the [WGSL qualification report](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/release/VD-WGSL-X0.md).</Paragraph>
    </Document>;
}
