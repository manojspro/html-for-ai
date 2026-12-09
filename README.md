# html-for-ai — AI Token Saver

**Maximize your AI efficiency and capability without burning huge tokens.** Stop wasting 60–80% of your LLM token budget on `<div>` soup, navbars, ads, and `<script>` tags.

`html-for-ai` is an **AI Token Saver**—a zero-dependency, **6.68 KB gzipped**, Edge-native TypeScript library and CLI that strips navbars, scripts, ads, hidden nodes, and DOM bloat from raw HTML, outputting crisp, token-efficient GitHub-Flavored Markdown (GFM) for LLMs, RAG pipelines, and AI agents.

[![npm version](https://img.shields.io/npm/v/html-for-ai.svg)](https://www.npmjs.com/package/html-for-ai)
[![bundle size](https://img.shields.io/bundlephobia/minzip/html-for-ai)](https://bundlephobia.com/package/html-for-ai)
[![CI](https://github.com/manojspro/html-for-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/manojspro/html-for-ai/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/html-for-ai.svg)](./LICENSE)

- **Package Docs & Hub:** [https://mprifact.pages.dev/npm/html-for-ai](https://mprifact.pages.dev/npm/html-for-ai)
- **Live Interactive Token Savings Playground:** [https://html-for-ai.pages.dev](https://html-for-ai.pages.dev)

Works everywhere JavaScript runs—with **zero `jsdom`, zero `cheerio`, and zero Puppeteer**: **Node.js 20+, Bun, Deno, Cloudflare Workers, Vercel Edge, React, Next.js, and browsers.**

[![npm version](https://img.shields.io/npm/v/html-for-ai.svg)](https://www.npmjs.com/package/html-for-ai)
[![bundle size](https://img.shields.io/bundlephobia/minzip/html-for-ai)](https://bundlephobia.com/package/html-for-ai)
[![CI](https://github.com/manojspro/html-for-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/manojspro/html-for-ai/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/html-for-ai.svg)](./LICENSE)

**Live Interactive Playground & Token Savings Meter:** [https://html-for-ai.pages.dev](https://html-for-ai.pages.dev)

Works everywhere JavaScript runs—with **zero `jsdom`, zero `cheerio`, and zero Puppeteer**: **Node.js 20+, Bun, Deno, Cloudflare Workers, Vercel Edge, React, Next.js, and browsers.**

---

## Install

```bash
npm install html-for-ai
# or
pnpm add html-for-ai
```

## 5-Line Quick Start

```ts
import { htmlForAiWithStats } from "html-for-ai";

const { markdown, stats } = htmlForAiWithStats(rawHtml, {
	mainContentOnly: true,
	baseUrl: "[https://example.com](https://example.com)",
});

console.log(markdown);
console.log(
	`Saved ${stats.savedPercent}% tokens (${stats.estimatedTokensBefore} -> ${stats.estimatedTokensAfter})`,
);
```

Just need the Markdown string? Call `htmlForAi(rawHtml, options)`.

---

## Why `html-for-ai`?

| Feature                                             | `html-for-ai` |   `turndown`   | `jsdom` + `Readability` |
| :-------------------------------------------------- | :-----------: | :------------: | :---------------------: |
| **Zero runtime dependencies**                       |      ✅       |       ❌       |     ❌ (heavy DOM)      |
| **Bundle size (gzipped)**                           |  **6.68 KB**  | ~14+ KB (+DOM) |       Several MBs       |
| **Cloudflare Workers / Vercel Edge native**         |      ✅       |    Partial     |           ❌            |
| **Strips nav, footer, scripts, ads & hidden nodes** |      ✅       |       ❌       |           ✅            |
| **GFM tables + fenced code language detection**     |      ✅       |     Plugin     |    ❌ (outputs HTML)    |
| **Built-in token savings metrics**                  |      ✅       |       ❌       |           ❌            |
| **Built-in CLI (`npx html-for-ai`)**                |      ✅       |       ❌       |           ❌            |

---

## CLI Usage

```bash
# Pipe HTML from stdin with token savings printed to stderr
cat page.html | npx html-for-ai --main-only --stats

# Or pass a local file directly
npx html-for-ai ./article.html --strip-images --strip-links --stats
```

---

## API Reference

| Export               | Signature                                                                | Description                                                        |
| :------------------- | :----------------------------------------------------------------------- | :----------------------------------------------------------------- |
| `htmlForAi`          | `(html: string, options?: HtmlForAiOptions) => string`                   | Converts raw HTML to clean GFM Markdown.                           |
| `htmlForAiWithStats` | `(html: string, options?: HtmlForAiOptions) => HtmlForAiWithStatsResult` | Returns `{ markdown, stats }` with char & token reduction metrics. |

### `HtmlForAiOptions`

| Option            | Type                |   Default   | Description                                                                     |
| :---------------- | :------------------ | :---------: | :------------------------------------------------------------------------------ |
| `mainContentOnly` | `boolean`           |   `false`   | Prioritizes `<main>`, `<article>`, or `[role="main"]` after filtering noise.    |
| `baseUrl`         | `string`            | `undefined` | Resolves relative `href` and `src` attributes into absolute URLs.               |
| `stripLinks`      | `boolean`           |   `false`   | Removes link URLs while keeping visible anchor text.                            |
| `stripImages`     | `boolean`           |   `false`   | Removes `<img>` elements completely.                                            |
| `keepImageAlt`    | `boolean`           |   `true`    | Keeps non-empty `alt` text when `src` is missing (if `stripImages` is `false`). |
| `removeTags`      | `readonly string[]` |    `[]`     | Extra lowercase tag names to strip.                                             |
| `removeSelectors` | `readonly RegExp[]` |    `[]`     | Extra regex patterns tested against `id` and `class` attributes.                |

---

## License

[MIT](./LICENSE) © 2026 Manoj ([`manojspro`](https://github.com/manojspro))
