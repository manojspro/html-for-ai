import { describe, expect, it } from "vitest";
import { htmlForAi, htmlForAiWithStats } from "../src/index.js";

describe("htmlForAi GFM rendering, edge cases & token stats", () => {
	it("renders headings, inline styles, blockquotes, and backtick-safe inline code", () => {
		const html = [
			"<h1>Title</h1>",
			"<h6>Subheading</h6>",
			"<p><strong>Bold</strong>, <em>italic</em>, <del>struck</del>, <code>npm i html-for-ai</code>, and <code data-lang='ts'>`backticked`</code>.</p>",
			"<blockquote><p>Quoted wisdom</p><p>Second line</p></blockquote>",
		].join("");

		const md = htmlForAi(html);
		expect(md).toContain("# Title");
		expect(md).toContain("###### Subheading");
		expect(md).toContain(
			"**Bold**, *italic*, ~~struck~~, `npm i html-for-ai`, and `` `backticked` ``.",
		);
		expect(md).toContain("> Quoted wisdom\n>\n> Second line");
	});

	it("renders nested ordered and unordered lists cleanly", () => {
		const html = [
			"<ul>",
			"  <li>First item",
			"    <ul>",
			"      <li>Nested bullet A</li>",
			"      <li>Nested bullet B</li>",
			"    </ul>",
			"  </li>",
			"  <li>Second item",
			"    <ol>",
			"      <li>Step one</li>",
			"      <li>Step two</li>",
			"    </ol>",
			"  </li>",
			"</ul>",
		].join("");

		const md = htmlForAi(html);
		expect(md).toBe(
			[
				"- First item",
				"  - Nested bullet A",
				"  - Nested bullet B",
				"- Second item",
				"  1. Step one",
				"  2. Step two",
			].join("\n"),
		);
	});

	it("renders fenced code blocks with detected language and preserved indentation", () => {
		const html = [
			`<pre><code class="language-ts">export function greet(name: string): string {\n  return \`Hello, \${name}!\`;\n}</code></pre>`,
			'<pre><code class="lang-python">def add(a: int, b: int) -> int:\n    return a + b</code></pre>',
		].join("");

		const md = htmlForAi(html);
		expect(md).toContain(
			`\`\`\`ts\nexport function greet(name: string): string {\n  return \`Hello, \${name}!\`;\n}\n\`\`\``,
		);
		expect(md).toContain(
			"```python\ndef add(a: int, b: int) -> int:\n    return a + b\n```",
		);
	});

	it("renders GFM data tables and flattens layout/presentation tables", () => {
		const dataTableHtml = [
			"<table>",
			"  <thead><tr><th>Runtime</th><th>Bundle</th></tr></thead>",
			"  <tbody>",
			"    <tr><td>Edge</td><td>< 8 KB</td></tr>",
			"    <tr><td>Node</td><td>Zero-dep</td></tr>",
			"  </tbody>",
			"</table>",
		].join("");

		expect(htmlForAi(dataTableHtml)).toBe(
			[
				"| Runtime | Bundle |",
				"| --- | --- |",
				"| Edge | < 8 KB |",
				"| Node | Zero-dep |",
			].join("\n"),
		);

		const layoutTableHtml = [
			'<table role="presentation">',
			"  <tr><td>Left layout block</td></tr>",
			"  <tr><td>Right layout block</td></tr>",
			"</table>",
		].join("");

		expect(htmlForAi(layoutTableHtml)).toBe(
			"Left layout block\n\nRight layout block",
		);
	});

	it("applies stripLinks, stripImages, and keepImageAlt options", () => {
		const html =
			'<p>Visit <a href="https://example.com">Example</a> or <a href="javascript:void(0)">JS Link</a> and view <img src="/pic.png" alt="Preview" /><img alt="Fallback Alt" />.</p>';

		expect(
			htmlForAi(html, {
				stripLinks: true,
				stripImages: false,
				keepImageAlt: true,
			}),
		).toBe(
			"Visit Example or JS Link and view ![Preview](/pic.png)Fallback Alt.",
		);

		expect(htmlForAi(html, { stripImages: true })).toBe(
			"Visit [Example](https://example.com) or JS Link and view .",
		);

		expect(htmlForAi(html, { stripImages: false, keepImageAlt: false })).toBe(
			"Visit [Example](https://example.com) or JS Link and view ![Preview](/pic.png).",
		);
	});

	it("computes accurate token reduction stats on bloated HTML pages", () => {
		const bloatedPage = [
			"<!doctype html><html><head><title>Bloated Page</title>",
			"<style>.header{color:#000}.ads{padding:20px}.nav{display:flex}</style>",
			"<script>window.__ANALYTICS__ = { track: true }; console.log('noise');</script>",
			"</head><body>",
			'<header class="top-bar"><nav><a href="/">Home</a><a href="/pricing">Pricing</a></nav></header>',
			'<div class="cookie-banner">We use cookies to improve your experience. Accept All Reject All.</div>',
			"<main><article><h1>Cutting RAG Tokens by 70%</h1>",
			"<p>Raw HTML is packed with tags, attributes, scripts, and navigation chrome that waste context window tokens.</p>",
			"<ul><li>Strip scripts and styles</li><li>Preserve headings, lists, and code</li></ul>",
			"</article></main>",
			"<footer><p>All rights reserved.</p></footer>",
			"</body></html>",
		].join("");

		const { markdown, stats } = htmlForAiWithStats(bloatedPage, {
			mainContentOnly: true,
			stripLinks: true,
		});

		expect(markdown).toContain("# Cutting RAG Tokens by 70%");
		expect(markdown).not.toContain("We use cookies");
		expect(stats.htmlChars).toBe(bloatedPage.length);
		expect(stats.mdChars).toBe(markdown.length);
		expect(stats.estimatedTokensAfter).toBeLessThan(
			stats.estimatedTokensBefore,
		);
		expect(stats.savedPercent).toBeGreaterThan(50);

		const emptyStats = htmlForAiWithStats("");
		expect(emptyStats.stats).toEqual({
			htmlChars: 0,
			mdChars: 0,
			estimatedTokensBefore: 0,
			estimatedTokensAfter: 0,
			savedPercent: 0,
		});
	});
});
