import type { ElementNode, HtmlNode, ResolvedOptions } from "./types.js";

const DEFAULT_NOISE_TAGS: ReadonlySet<string> = new Set([
	"script",
	"style",
	"noscript",
	"template",
	"svg",
	"canvas",
	"iframe",
	"object",
	"embed",
	"head",
	"link",
	"meta",
	"base",
	"nav",
	"footer",
	"aside",
	"form",
	"button",
]);

const DEFAULT_NOISE_PATTERNS: readonly RegExp[] = [
	/\bcookie[-_]?consent\b/i,
	/\bcookie[-_]?banner\b/i,
	/\bgdpr\b/i,
	/\bprivacy[-_]?modal\b/i,
	/\bnewsletter[-_]?popup\b/i,
	/\bpopup[-_]?overlay\b/i,
	/\bad[-_]?slot\b/i,
	/\bad[-_]?banner\b/i,
	/\badvertisement\b/i,
	/\bsponsored[-_]?content\b/i,
	/\bsocial[-_]?share\b/i,
	/\bshare[-_]?buttons\b/i,
	/\bbreadcrumb\b/i,
	/\bsidebar\b/i,
];

function isHiddenElement(node: ElementNode): boolean {
	const attrs = node.attributes;
	if ("hidden" in attrs) {
		return true;
	}
	const ariaHidden = attrs["aria-hidden"];
	if (ariaHidden !== undefined && ariaHidden.trim().toLowerCase() === "true") {
		return true;
	}
	const style = attrs.style;
	if (style !== undefined) {
		const normalized = style.replace(/\s+/g, "").toLowerCase();
		if (
			normalized.includes("display:none") ||
			normalized.includes("visibility:hidden")
		) {
			return true;
		}
	}
	return false;
}

function matchesNoiseSelector(
	node: ElementNode,
	extraSelectors: readonly RegExp[],
): boolean {
	const id = node.attributes.id ?? "";
	const cls = node.attributes.class ?? "";
	const combined = `${id} ${cls}`.trim();
	if (!combined) {
		return false;
	}

	for (const pattern of DEFAULT_NOISE_PATTERNS) {
		if (pattern.test(combined)) {
			return true;
		}
	}
	for (const customPattern of extraSelectors) {
		if (customPattern.test(combined)) {
			return true;
		}
	}
	return false;
}

function scoreMainCandidate(node: ElementNode): number {
	let score = 0;
	if (node.tag === "main") {
		score += 100;
	} else if (node.tag === "article") {
		score += 80;
	} else if (node.attributes.role?.toLowerCase() === "main") {
		score += 70;
	}

	const countTextAndParagraphs = (
		el: ElementNode,
	): { textLen: number; pCount: number } => {
		let textLen = 0;
		let pCount = el.tag === "p" ? 1 : 0;
		for (const child of el.children) {
			if (child.kind === "text") {
				textLen += child.value.trim().length;
			} else {
				const sub = countTextAndParagraphs(child);
				textLen += sub.textLen;
				pCount += sub.pCount;
			}
		}
		return { textLen, pCount };
	};

	const stats = countTextAndParagraphs(node);
	score += Math.min(200, Math.floor(stats.textLen / 20)) + stats.pCount * 10;
	return score;
}

function findPrimaryContent(root: ElementNode): ElementNode | undefined {
	let bestNode: ElementNode | undefined;
	let bestScore = -1;

	const walk = (node: ElementNode): void => {
		const isCandidate =
			node.tag === "main" ||
			node.tag === "article" ||
			node.attributes.role?.toLowerCase() === "main";

		if (isCandidate) {
			const candidateScore = scoreMainCandidate(node);
			if (candidateScore > bestScore) {
				bestScore = candidateScore;
				bestNode = node;
			}
		}

		for (const child of node.children) {
			if (child.kind === "element") {
				walk(child);
			}
		}
	};

	walk(root);
	return bestNode;
}

function resolveUrl(rawUrl: string, baseUrl: string | undefined): string {
	const trimmed = rawUrl.trim();
	if (!trimmed || !baseUrl) {
		return trimmed;
	}
	try {
		return new URL(trimmed, baseUrl).toString();
	} catch {
		return trimmed;
	}
}

/**
 * Strips noise/boilerplate nodes, optionally narrows to primary content,
 * and resolves relative URLs in-place on the AST.
 */
export function filterAst(
	root: ElementNode,
	options: ResolvedOptions,
): ElementNode {
	const filterChildren = (nodes: HtmlNode[]): HtmlNode[] => {
		const out: HtmlNode[] = [];
		for (const node of nodes) {
			if (node.kind === "text") {
				out.push(node);
				continue;
			}

			if (
				DEFAULT_NOISE_TAGS.has(node.tag) ||
				options.extraRemoveTags.has(node.tag) ||
				isHiddenElement(node) ||
				matchesNoiseSelector(node, options.extraRemoveSelectors)
			) {
				continue;
			}

			if (node.tag === "a" && options.baseUrl && node.attributes.href) {
				node.attributes.href = resolveUrl(
					node.attributes.href,
					options.baseUrl,
				);
			}

			if (node.tag === "img" && options.baseUrl && node.attributes.src) {
				node.attributes.src = resolveUrl(node.attributes.src, options.baseUrl);
			}

			node.children.splice(
				0,
				node.children.length,
				...filterChildren(node.children),
			);
			out.push(node);
		}
		return out;
	};

	root.children.splice(
		0,
		root.children.length,
		...filterChildren(root.children),
	);

	if (options.mainContentOnly) {
		const primary = findPrimaryContent(root);
		if (primary) {
			return primary;
		}
	}

	return root;
}
