/**
 * Options controlling how raw HTML is parsed, filtered, and converted to GFM Markdown.
 */
export interface HtmlForAiOptions {
	/**
	 * When `true`, prioritizes extracting primary content from `<main>`, `<article>`,
	 * or `[role="main"]` after removing noise, instead of converting the full body.
	 * @default false
	 */
	readonly mainContentOnly?: boolean;

	/**
	 * Base URL used to resolve relative `href` and `src` attributes into absolute URLs.
	 * Relative URLs that cannot be resolved or lack a `baseUrl` are preserved as-is.
	 */
	readonly baseUrl?: string;

	/**
	 * When `true`, strips hyperlinks (`[text](url)`) while keeping their inner text.
	 * @default false
	 */
	readonly stripLinks?: boolean;

	/**
	 * When `true`, removes `<img>` elements completely.
	 * @default false
	 */
	readonly stripImages?: boolean;

	/**
	 * When `stripImages` is `false`, keeps non-empty image `alt` text even if `src` is absent.
	 * @default true
	 */
	readonly keepImageAlt?: boolean;

	/**
	 * Additional tag names (case-insensitive) to strip in addition to built-in noise tags.
	 */
	readonly removeTags?: readonly string[];

	/**
	 * Additional regular expressions tested against lowercased `id` and `class` attributes
	 * to drop boilerplate/noise containers.
	 */
	readonly removeSelectors?: readonly RegExp[];
}

/**
 * Character and token reduction metrics comparing input HTML and output Markdown.
 */
export interface TokenStats {
	readonly htmlChars: number;
	readonly mdChars: number;
	readonly estimatedTokensBefore: number;
	readonly estimatedTokensAfter: number;
	readonly savedPercent: number;
}

/**
 * Return value of {@link htmlForAiWithStats}.
 */
export interface HtmlForAiWithStatsResult {
	readonly markdown: string;
	readonly stats: TokenStats;
}

/**
 * A plain text node in the lightweight HTML AST.
 */
export interface TextNode {
	readonly kind: "text";
	value: string;
}

/**
 * An HTML element node in the lightweight HTML AST.
 */
export interface ElementNode {
	readonly kind: "element";
	readonly tag: string;
	readonly attributes: Record<string, string>;
	readonly children: HtmlNode[];
}

/**
 * Union of AST nodes produced by the tokenizer.
 */
export type HtmlNode = TextNode | ElementNode;

/**
 * Normalized internal options with defaults resolved.
 */
export interface ResolvedOptions {
	readonly mainContentOnly: boolean;
	readonly baseUrl: string | undefined;
	readonly stripLinks: boolean;
	readonly stripImages: boolean;
	readonly keepImageAlt: boolean;
	readonly extraRemoveTags: ReadonlySet<string>;
	readonly extraRemoveSelectors: readonly RegExp[];
}
