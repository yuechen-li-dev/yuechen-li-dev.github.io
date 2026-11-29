export function UiLayout(): Document {
    return <Document>
        <Paragraph>Select **Patterns in UI**, then **Records in practice**. The search controls and list stay put while the details change. On a wide screen the list and details sit side by side; on a narrow one they stack.</Paragraph>
        <Heading level="2">The CSS the example uses</Heading>
        <Paragraph>The browser shell owns two regions: the search form and article list, then the details. Keep that order in the markup so a keyboard user reaches the controls before the content they change. `.article-layout` keeps the list between 14 and 20 rem and gives the details the rest; the zero minimum lets the details shrink below an unbroken title's width.</Paragraph>
        <CodeBlock language="css">
.article-layout {
  display: grid;
  grid-template-columns: minmax(14rem, 20rem) minmax(0, 1fr);
  gap: var(--space);
  align-items: start;
}

@media (max-width: 44rem) {
  .article-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
        </CodeBlock>
        <Paragraph>The media query changes placement without changing document order. `overflow-wrap: anywhere` lets a long title wrap inside the narrowed track.</Paragraph>
        <Heading level="2">Layout as a typed declaration</Heading>
        <Paragraph>CSS layout is a set of rules the browser resolves at runtime; a typo in a class name or a grid area fails silently. Copeland has a layout language where structure is a typed declaration the compiler checks: slot names, dimensions and supported style fields. It's absolute-position-first. You can read where every region is from the source.</Paragraph>
        <CodeBlock language="copeland-fragment">
layout ReadingRoom<0px, 0px> {
    width: 720px;
    height: 360px;

    row root {
        gap: 12px;
        slot list { width: 200px; height: fill; }
        slot detail {
            width: fill;
            height: fill;
            style: { fill: "#fffefb" };
        }
    }
}

layout RoomierReadingRoom<0px, 0px> = ReadingRoom with { root.gap: 24px; };
        </CodeBlock>
        <Paragraph>Each layout declares its origin. The detail slot fills the rest of the row and carries its own surface style. The derived layout uses `with` to change one gap and keep everything else, the same update you use on records, applied to a layout. Save the declarations as `ReadingRoom.ts` outside a TSPack workspace and inspect the result:</Paragraph>
        <CodeBlock language="console">
tscl layout inspect RoomierReadingRoom --source ReadingRoom.ts
        </CodeBlock>
        <Heading level="2">Streams put content into slots</Heading>
        <Paragraph>A layout reserves named slots. A `stream` supplies the content for each name. `bind Layout using Stream` joins them by name and returns a renderable view.</Paragraph>
        <CodeBlock language="copeland-fragment">
layout CompactReadingRoom<0px, 0px> {
    width: 320px;
    height: 360px;
    column root {
        gap: 12px;
        slot list { height: 72px; }
        slot detail { height: fill; }
    }
}

export function ReadingView(title: string, narrow: boolean): View {
    stream Content {
        list: <aside>Choose an article</aside>;
        detail: <article><h2>{title}</h2></article>;
    }
    if (narrow) {
        return bind CompactReadingRoom using Content;
    }
    return bind ReadingRoom using Content;
}
        </CodeBlock>
        <Paragraph>Read it in three steps: build the two contributions once, choose an arrangement, place the contributions in its slots. Rearranging the slots never touches the content, and no generated class names travel through your views. The compiler checks that every slot has exactly one contribution. Rename `detail` to `details` in the stream and it tells you the layout still expects `detail`.</Paragraph>
        <Paragraph>When content and placement always go together, put both in one stream with an origin:</Paragraph>
        <CodeBlock language="copeland-fragment">
stream ReadingColumn<0px, 0px> {
    width: 320px;
    height: 360px;
    list: <aside>Choose an article</aside> { height: 72px; }
    detail: <article>Article details</article> { height: fill; }
}
        </CodeBlock>
        <Paragraph>Call `ReadingColumnStream()` for the composed view. Both forms need a supported presentation target; the article panel demo uses the CSS above. See the [layout guide](https://github.com/yuechen-li-dev/Copeland/blob/c8ca8506ace9869b7aed46b00be0db42ec12d756/docs/Copeland/language/layout.md).</Paragraph>
        <Heading level="2">Check with real content</Heading>
        <List>
            <Item>
                <Paragraph>At a wide viewport, both regions are visible and the details fill the space beside the list.</Paragraph>
            </Item>
            <Item>
                <Paragraph>At 320 CSS pixels, the list comes first, the details follow, and only vertical scrolling is needed.</Paragraph>
            </Item>
            <Item>
                <Paragraph>Give an article a long unbroken title in `web/browser.mjs`, rebuild, and confirm it wraps at 320 pixels. Tab through the controls at both widths and check their order and focus indicators.</Paragraph>
            </Item>
        </List>
        <Paragraph>The [W3C reflow guide](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) explains why the narrow check matters.</Paragraph>
    </Document>;
}
