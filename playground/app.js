import { htmlForAiWithStats } from "./html-for-ai.js";

const PRESETS = {
	blog: `<!doctype html>
<html>
<head>
  <title>Why Raw HTML Wastes LLM Tokens</title>
  <style>.nav{display:flex}.ad-banner{padding:20px;background:#eee}</style>
  <script>window.__ANALYTICS__ = { id: "UA-12345" };</script>
</head>
<body>
  <header><nav><a href="/">Home</a> <a href="/pricing">Pricing</a> <a href="/login">Login</a></nav></header>
  <div class="cookie-banner">We use cookies to personalize ads. <button>Accept All</button></div>
  <div class="ad-slot">Sponsored: Buy Cloud GPU Credits Today!</div>
  <main>
    <article>
      <h1>Cutting RAG Input Tokens by 75%</h1>
      <p>Feeding raw HTML directly into an LLM burns context window on <strong>navbars</strong>, <em>scripts</em>, and deeply nested layout divs.</p>
      <h2>Key Takeaways</h2>
      <ul>
        <li>Strip boilerplate before chunking
          <ul>
            <li>Remove scripts, styles, and hidden DOM nodes</li>
            <li>Keep headings, lists, and code blocks intact</li>
          </ul>
        </li>
        <li>Resolve relative links like <a href="/docs/rag">our RAG guide</a></li>
      </ul>
      <blockquote><p>Clean Markdown improves retrieval precision and cuts API costs immediately.</p></blockquote>
    </article>
  </main>
  <aside class="sidebar"><h3>Related Posts</h3><a href="/other">Other Post</a></aside>
  <footer><p>© 2026 Example Media. All rights reserved.</p></footer>
</body>
</html>`,

	docs: `<div class="docs-shell">
  <nav class="sidebar"><a href="/v1">v1</a><a href="/v2">v2</a></nav>
  <main>
    <h1>Edge-Native HTML to Markdown</h1>
    <p>Install <code>html-for-ai</code> and convert pages in Cloudflare Workers or Node.js:</p>
    <pre><code class="language-ts">import { htmlForAiWithStats } from "html-for-ai";

const { markdown, stats } = htmlForAiWithStats(rawHtml, {
  mainContentOnly: true,
});
console.log(stats.savedPercent);</code></pre>
    <h2>Runtime Support</h2>
    <table>
      <thead><tr><th>Runtime</th><th>jsdom Needed?</th><th>Gzipped Size</th></tr></thead>
      <tbody>
        <tr><td>Cloudflare Workers</td><td>No</td><td>6.68 KB</td></tr>
        <tr><td>Node.js 20+ / Bun</td><td>No</td><td>6.68 KB</td></tr>
        <tr><td>Browser (ESM)</td><td>No</td><td>6.68 KB</td></tr>
      </tbody>
    </table>
  </main>
</div>`,

	ecommerce: `<header><nav><a href="/cart">Cart (0)</a></nav></header>
<div class="newsletter-popup">Get 10% off your first order!</div>
<main>
  <article>
    <h1>Mechanical Keyboard Pro 75%</h1>
    <p><img src="/images/kb-pro.webp" alt="Mechanical Keyboard Pro 75%" /></p>
    <p><strong>Price:</strong> ₹8,499 <del>₹10,999</del></p>
    <h2>Specifications</h2>
    <ul>
      <li>Hot-swappable tactile switches</li>
      <li>Tri-mode Bluetooth 5.3 / 2.4GHz / USB-C</li>
      <li>4000mAh battery — up to 200 hours</li>
    </ul>
    <p>See full <a href="/warranty">2-year warranty terms</a>.</p>
  </article>
</main>
<div style="display:none">Hidden SEO keyword stuffing block</div>
<footer><p>Store Footer Links</p></footer>`,
};

const htmlInput = document.getElementById("html-input");
const mdOutput = document.getElementById("md-output");
const optMainOnly = document.getElementById("opt-main-only");
const optStripLinks = document.getElementById("opt-strip-links");
const optStripImages = document.getElementById("opt-strip-images");
const optBaseUrl = document.getElementById("opt-base-url");

const statChars = document.getElementById("stat-chars");
const statTokens = document.getElementById("stat-tokens");
const statSaved = document.getElementById("stat-saved");

function runConversion() {
	const raw = htmlInput.value;
	const baseUrl = optBaseUrl.value.trim();
	const options = {
		mainContentOnly: optMainOnly.checked,
		stripLinks: optStripLinks.checked,
		stripImages: optStripImages.checked,
		...(baseUrl ? { baseUrl } : {}),
	};

	const { markdown, stats } = htmlForAiWithStats(raw, options);
	mdOutput.value = markdown;
	statChars.textContent = `${stats.htmlChars.toLocaleString()} → ${stats.mdChars.toLocaleString()}`;
	statTokens.textContent = `${stats.estimatedTokensBefore.toLocaleString()} → ${stats.estimatedTokensAfter.toLocaleString()}`;
	statSaved.textContent = `${stats.savedPercent}% saved`;
}

document.querySelectorAll("[data-preset]").forEach((btn) => {
	btn.addEventListener("click", () => {
		const key = btn.getAttribute("data-preset");
		if (key && PRESETS[key]) {
			htmlInput.value = PRESETS[key];
			runConversion();
		}
	});
});

document.querySelectorAll("[data-copy-id]").forEach((btn) => {
	btn.addEventListener("click", async () => {
		const id = btn.getAttribute("data-copy-id");
		const el = id ? document.getElementById(id) : null;
		const text = el ? ("value" in el ? el.value : el.textContent) : "";
		if (!text) return;
		await navigator.clipboard.writeText(text.trim());
		const orig = btn.textContent;
		btn.textContent = "Copied!";
		setTimeout(() => {
			btn.textContent = orig;
		}, 1400);
	});
});

[htmlInput, optMainOnly, optStripLinks, optStripImages, optBaseUrl].forEach(
	(el) => {
		el.addEventListener("input", runConversion);
		el.addEventListener("change", runConversion);
	},
);

// Load initial preset
htmlInput.value = PRESETS.blog;
runConversion();
