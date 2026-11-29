"""Assemble the Copeland TS book manuscript.

The manuscript is written as one Markdown file per part under ../parts. Parts refer
to code blocks in the published TSX chapters instead of copying them, so every
example stays identical to the tested source:

    {{code Records 3}}   inserts the third <CodeBlock> of Records.tsx

Usage (from the site repository root):

    python drafts/copeland-ts-book/tools/assemble.py            # writes manuscript.md
    python drafts/copeland-ts-book/tools/assemble.py --index    # lists every code block

The chapter source directory defaults to docs-compiler/src/pages/book.
"""

import argparse
import html
import pathlib
import re
import sys
import textwrap

BLOCK = re.compile(r'<CodeBlock language="([^"]*)">\n(.*?)\n\s*</CodeBlock>', re.S)
PLACEHOLDER = re.compile(r"\{\{code (\w+) (\d+)\}\}")

# Site languages that have no direct Markdown highlighter equivalent.
FENCE = {
    "copeland": "ts",
    "copeland-fragment": "ts",
    "copeland-npm": "ts",
    "copeland-nuget": "ts",
    "copeland-template": "ts",
    "copeland:Tasks.ts": "ts",
    "node-test": "js",
    "javascript": "js",
    "typescript": "ts",
    "output": "text",
    "file:preset.txt": "text",
}


def load_blocks(source: pathlib.Path) -> dict[str, list[tuple[str, str]]]:
    chapters: dict[str, list[tuple[str, str]]] = {}
    for path in sorted(source.glob("*.tsx")):
        text = path.read_text(encoding="utf-8")
        blocks = []
        for language, body in BLOCK.findall(text):
            body = textwrap.dedent(body).strip("\n")
            blocks.append((language, html.unescape(body)))
        chapters[path.stem] = blocks
    return chapters


def render(language: str, body: str) -> str:
    fence = FENCE.get(language, language)
    tag = f"<!-- site language: {language} -->\n" if fence != language else ""
    return f"{tag}```{fence}\n{body}\n```"


def main() -> int:
    here = pathlib.Path(__file__).resolve().parent
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", default="docs-compiler/src/pages/book")
    parser.add_argument("--parts", default=str(here.parent / "parts"))
    parser.add_argument("--output", default=str(here.parent / "manuscript.md"))
    parser.add_argument("--index", action="store_true")
    args = parser.parse_args()

    chapters = load_blocks(pathlib.Path(args.source))
    if args.index:
        for name, blocks in chapters.items():
            for number, (language, body) in enumerate(blocks, 1):
                first = body.splitlines()[0] if body else ""
                print(f"{name} {number} [{language}] {first[:70]}")
        return 0

    parts = sorted(pathlib.Path(args.parts).glob("*.md"))
    template = "\n\n".join(part.read_text(encoding="utf-8").strip() for part in parts) + "\n"
    missing = []

    def replace(match: re.Match[str]) -> str:
        name, number = match.group(1), int(match.group(2))
        blocks = chapters.get(name, [])
        if not 1 <= number <= len(blocks):
            missing.append(match.group(0))
            return f"> MISSING CODE: {match.group(0)}"
        return render(*blocks[number - 1])

    output = PLACEHOLDER.sub(replace, template)
    pathlib.Path(args.output).write_text(output, encoding="utf-8")
    if missing:
        print("Missing code references: " + ", ".join(missing), file=sys.stderr)
        return 1
    print(f"Wrote {args.output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
