import { filterAst } from "./filter.js";
import { renderMarkdown } from "./renderer.js";
import { computeTokenStats } from "./stats.js";
import { tokenizeHtml } from "./tokenizer.js";
import type {
	HtmlForAiOptions,
	HtmlForAiWithStatsResult,
	ResolvedOptions,
} from "./types.js";

function resolveOptions(options?: HtmlForAiOptions): ResolvedOptions {
	const extraRemoveTags = new Set<string>(
		(options?.removeTags ?? [])
			.map((t) => t.trim().toLowerCase())
			.filter(Boolean),
	);

	return {
		mainContentOnly: options?.mainContentOnly ?? false,
		baseUrl: options?.baseUrl,
		stripLinks: options?.stripLinks ?? false,
		stripImages: options?.stripImages ?? false,
		keepImageAlt: options?.keepImageAlt ?? true,
		extraRemoveTags,
		extraRemoveSelectors: options?.removeSelectors ?? [],
	};
}

/**
 * Converts raw HTML into clean, token-efficient GFM Markdown for LLMs and RAG pipelines.
 *
 * @param html - Raw HTML markup string.
 * @param options - Optional filtering, URL resolution, and formatting options.
 * @returns Clean Markdown string.
 */
export function htmlForAi(html: string, options?: HtmlForAiOptions): string {
	if (!html?.trim()) {
		return "";
	}
	const resolved = resolveOptions(options);
	const ast = tokenizeHtml(html);
	const filtered = filterAst(ast, resolved);
	return renderMarkdown(filtered, resolved);
}

/**
 * Converts raw HTML into clean GFM Markdown and returns character/token reduction statistics.
 *
 * @param html - Raw HTML markup string.
 * @param options - Optional filtering, URL resolution, and formatting options.
 * @returns Object containing `markdown` and `stats`.
 */
export function htmlForAiWithStats(
	html: string,
	options?: HtmlForAiOptions,
): HtmlForAiWithStatsResult {
	const markdown = htmlForAi(html, options);
	const stats = computeTokenStats(html, markdown);
	return { markdown, stats };
}

export type {
	ElementNode,
	HtmlForAiOptions,
	HtmlForAiWithStatsResult,
	HtmlNode,
	TextNode,
	TokenStats,
} from "./types.js";
