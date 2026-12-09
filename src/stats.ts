import type { TokenStats } from "./types.js";

/**
 * Estimates LLM token count using the standard ~4 characters-per-token heuristic.
 */
export function estimateTokens(text: string): number {
	if (text.length === 0) {
		return 0;
	}
	return Math.ceil(text.length / 4);
}

/**
 * Computes character and estimated token reduction metrics between raw HTML and Markdown.
 */
export function computeTokenStats(html: string, markdown: string): TokenStats {
	const htmlChars = html.length;
	const mdChars = markdown.length;
	const estimatedTokensBefore = estimateTokens(html);
	const estimatedTokensAfter = estimateTokens(markdown);

	if (estimatedTokensBefore === 0) {
		return {
			htmlChars,
			mdChars,
			estimatedTokensBefore: 0,
			estimatedTokensAfter,
			savedPercent: 0,
		};
	}

	const rawSaved =
		((estimatedTokensBefore - estimatedTokensAfter) / estimatedTokensBefore) *
		100;
	const savedPercent = Math.max(0, Math.min(100, Number(rawSaved.toFixed(1))));

	return {
		htmlChars,
		mdChars,
		estimatedTokensBefore,
		estimatedTokensAfter,
		savedPercent,
	};
}
