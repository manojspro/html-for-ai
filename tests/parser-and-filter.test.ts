import { describe, expect, it } from "vitest";
import { htmlForAi } from "../src";

describe("htmlForAi input, entities, tokenizer & noise filtering", async () => {
  it("returns empty strings for empty or whitespace-only HTML", () => {
    expect(htmlForAi("")).toBe("");
    expect(htmlForAi("  \n\t  ")).toBe("");
  });

  it("decodes named, decimal, and hex entities safely", () => {
    const html =
      `<p>Manny & Luma <3> "quotes" 'apos'   end</p>` +
      `<p>Decimal: ₹500 — Hex: ₹999 → Bad: � �</p>`;

    const md = htmlForAi(html);
    expect(md).toContain(`Manny & Luma <3> "quotes" 'apos'`);
    expect(md).toContain("end");
    expect(md).toContain("Decimal: ₹500 — Hex: ₹999 → Bad: \ufffd \ufffd");
  });

  it("handles malformed, unclosed, void, and raw-text tages without breaking", () => {
    const html = [
      "<header><nav><a href='/home>Home<a></nav></header>",
      "<script>if (a < b && c > d) { alert('<div>x</div>'); }</script>",
      "<style>.nav {display:none;}p>span{color: red}</style>",
      "<div><p>Unclosed paragraph",
      "<h2>Real Heading</h2>",
      "<p>Line 1 <br/>Line 2<hr>After rule</p>",
      "<p>Line 1 < 2 and unclosed <tail</p>",
    ].join("");
    const md = htmlForAi(html);
    expect(md).not.toContain("Home");
    expect(md).not.toContain("alert(");
    expect(md).not.toContain(".nav");
    expect(md).toContain("Unclosed paragraph");
    expect(md).toContain("## Real Heading");
    expect(md).toContain("Line 1\nLine 2");
    expect(md).toContain("---");
    expect(md).toContain("Line 1 < 2 and unclosed <tail");
  });
  it("strips hidden elements and common cookie/ad/sidebar/footer boilerplate", () => {
    const html = [
      '<div id="cookie-banner" class="cookie-consent">Accept cookies</div>',
      '<div class="ad-slot sponsored-content">Buy now!</div>',
      '<aside class="sidebar">Related links</aside>',
      "<div hidden>Secret hidden text</div>",
      '<span aria-hidden="true">Screen-reader-only icon</span>',
      '<div style="display: none;">Hidden display none</div>',
      '<div style="visibility: hidden;">Hidden visibility</div>',
      "<main><p>Visible main article text.</p></main>",
      "<footer><p>Copyright 2026</p></footer>",
    ].join("");

    const md = htmlForAi(html);
    expect(md).toBe("Visible main article text.");
  });
  it("supports mainContentOnly, custom removeTags, and custom removeSelectors", () => {
    const html = [
      '<div class="promo-box">Promo noise</div>',
      "<main>",
      "  <h1>Guide Title</h1>",
      '  <div class="callout-widget">Skip widget</div>',
      "  <custom-banner>Skip banner</custom-banner>",
      "  <p>Core documentation paragraph.</p>",
      "</main>",
    ].join("");

    const md = htmlForAi(html, {
      mainContentOnly: true,
      removeTags: ["custom-banner"],
      removeSelectors: [/callout-widget/i],
    });

    expect(md).toBe("# Guide Title\n\nCore documentation paragraph.");
  });

  it("resolves relative links and image URLs when baseUrl is provided", () => {
    const html =
      '<p>Read <a href="/docs/intro">the guide</a> and see <img src="/img/arch.png" alt="Architecture" />.</p>';

    const md = htmlForAi(html, {
      baseUrl: "https://mprifact.pages.dev/npm/html-for-aiblog/post-1",
    });

    expect(md).toBe(
      "Read [the guide](https://mprifact.pages.dev/npm/html-for-aidocs/intro) and see ![Architecture](https://mprifact.pages.dev/npm/html-for-aiimg/arch.png).",
    );
  });
});
