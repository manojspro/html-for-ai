import { decodeEntities } from "./entities.js";
import type { ElementNode, HtmlNode, TextNode } from "./types.js";

const VOID_ELEMENTS: ReadonlySet<string> = new Set([
	"area",
	"base",
	"br",
	"col",
	"embed",
	"hr",
	"img",
	"input",
	"link",
	"meta",
	"param",
	"source",
	"track",
	"wbr",
]);

const RAW_TEXT_ELEMENTS: ReadonlySet<string> = new Set([
	"script",
	"style",
	"textarea",
	"title",
	"noscript",
	"template",
]);

const P_CLOSING_BLOCKS: ReadonlySet<string> = new Set([
	"address",
	"article",
	"aside",
	"blockquote",
	"div",
	"dl",
	"fieldset",
	"footer",
	"form",
	"h1",
	"h2",
	"h3",
	"h4",
	"h5",
	"h6",
	"header",
	"hr",
	"main",
	"nav",
	"ol",
	"p",
	"pre",
	"section",
	"table",
	"ul",
]);

function createTextNode(value: string): TextNode {
	return { kind: "text", value };
}

function createElementNode(
	tag: string,
	attributes: Record<string, string>,
): ElementNode {
	return { kind: "element", tag, attributes, children: [] };
}

function appendText(target: HtmlNode[], raw: string, decode: boolean): void {
	if (raw.length === 0) {
		return;
	}
	const value = decode ? decodeEntities(raw) : raw;
	const last = target[target.length - 1];
	if (last?.kind === "text") {
		last.value += value;
	} else {
		target.push(createTextNode(value));
	}
}

function parseAttributes(rawAttrs: string): Record<string, string> {
	const attrs: Record<string, string> = {};
	const len = rawAttrs.length;
	let i = 0;

	while (i < len) {
		while (i < len && /\s/.test(rawAttrs.charAt(i))) {
			i++;
		}
		if (i >= len) {
			break;
		}
		if (rawAttrs.charAt(i) === "/" && rawAttrs.slice(i, i + 2) === "/>") {
			break;
		}

		const nameStart = i;
		while (i < len && !/[\s=/>"']/.test(rawAttrs.charAt(i))) {
			i++;
		}
		const attrName = rawAttrs.slice(nameStart, i).toLowerCase();
		if (!attrName) {
			i++;
			continue;
		}

		while (i < len && /\s/.test(rawAttrs.charAt(i))) {
			i++;
		}

		let attrValue = "";
		if (rawAttrs.charAt(i) === "=") {
			i++;
			while (i < len && /\s/.test(rawAttrs.charAt(i))) {
				i++;
			}

			const quote = rawAttrs.charAt(i);
			if (quote === '"' || quote === "'") {
				i++;
				const valStart = i;
				while (i < len && rawAttrs.charAt(i) !== quote) {
					i++;
				}
				attrValue = decodeEntities(rawAttrs.slice(valStart, i));
				if (i < len && rawAttrs.charAt(i) === quote) {
					i++;
				}
			} else {
				const valStart = i;
				while (i < len && !/[\s>]/.test(rawAttrs.charAt(i))) {
					i++;
				}
				attrValue = decodeEntities(rawAttrs.slice(valStart, i));
			}
		}

		attrs[attrName] = attrValue;
	}

	return attrs;
}

function findRawClosingTag(
	html: string,
	startIndex: number,
	tagName: string,
): { contentEnd: number; nextIndex: number } {
	const lowerHtml = html.toLowerCase();
	const closeNeedle = `</${tagName.toLowerCase()}`;
	let searchFrom = startIndex;

	while (searchFrom < html.length) {
		const foundAt = lowerHtml.indexOf(closeNeedle, searchFrom);
		if (foundAt === -1) {
			return { contentEnd: html.length, nextIndex: html.length };
		}
		const afterName = lowerHtml.charAt(foundAt + closeNeedle.length);
		if (
			afterName === ">" ||
			afterName === "/" ||
			afterName === "" ||
			/\s/.test(afterName)
		) {
			const tagClose = html.indexOf(">", foundAt + closeNeedle.length);
			return {
				contentEnd: foundAt,
				nextIndex: tagClose === -1 ? html.length : tagClose + 1,
			};
		}
		searchFrom = foundAt + closeNeedle.length;
	}

	return { contentEnd: html.length, nextIndex: html.length };
}

function hasUnquotedLt(str: string): boolean {
	let quote: string | undefined;
	for (let i = 0; i < str.length; i++) {
		const ch = str.charAt(i);
		if (quote !== undefined) {
			if (ch === quote) {
				quote = undefined;
			}
		} else if (ch === '"' || ch === "'") {
			quote = ch;
		} else if (ch === "<") {
			return true;
		}
	}
	return false;
}

/**
 * Tokenizes raw HTML into a lightweight, fault-tolerant AST without DOM dependencies.
 */
export function tokenizeHtml(html: string): ElementNode {
	const root = createElementNode("#root", {});
	const stack: ElementNode[] = [root];

	const currentParent = (): ElementNode => {
		const top = stack[stack.length - 1];
		return top ?? root;
	};

	const len = html.length;
	let i = 0;

	while (i < len) {
		const ch = html.charAt(i);

		if (ch !== "<") {
			const nextLt = html.indexOf("<", i);
			const end = nextLt === -1 ? len : nextLt;
			const parent = currentParent();
			const preserveRaw = parent.tag === "pre" || parent.tag === "code";
			appendText(parent.children, html.slice(i, end), !preserveRaw);
			i = end;
			continue;
		}

		// HTML comment: <!-- ... -->
		if (html.startsWith("<!--", i)) {
			const commentEnd = html.indexOf("-->", i + 4);
			i = commentEnd === -1 ? len : commentEnd + 3;
			continue;
		}

		// DOCTYPE or processing instruction: <!...> or <?...>
		if (html.startsWith("<!", i) || html.startsWith("<?", i)) {
			const declEnd = html.indexOf(">", i + 2);
			i = declEnd === -1 ? len : declEnd + 1;
			continue;
		}

		// Closing tag: </tag>
		if (html.startsWith("</", i)) {
			const closeEnd = html.indexOf(">", i + 2);
			if (closeEnd === -1) {
				appendText(currentParent().children, html.slice(i), true);
				break;
			}
			const rawTag = html
				.slice(i + 2, closeEnd)
				.trim()
				.toLowerCase();
			const tagName = rawTag.split(/[\s/]/)[0] ?? "";
			i = closeEnd + 1;

			if (!tagName) {
				continue;
			}

			let matchIdx = -1;
			for (let s = stack.length - 1; s >= 1; s--) {
				if (stack[s]?.tag === tagName) {
					matchIdx = s;
					break;
				}
			}

			if (matchIdx !== -1) {
				stack.splice(matchIdx);
			}
			continue;
		}

		// Opening or self-closing tag: <tag ...>
		const tagEnd = html.indexOf(">", i + 1);
		if (tagEnd === -1) {
			appendText(currentParent().children, html.slice(i), true);
			break;
		}

		const inner = html.slice(i + 1, tagEnd);

		// Real HTML tags start immediately with an ASCII letter (no leading space) and have no unquoted '<'
		if (!/^[a-zA-Z]/.test(inner) || hasUnquotedLt(inner)) {
			appendText(currentParent().children, "<", true);
			i++;
			continue;
		}

		const trimmedInner = inner.trim();
		const nameMatch = /^([a-zA-Z][a-zA-Z0-9:-]*)/.exec(trimmedInner);
		const tagName = (nameMatch?.[1] ?? "").toLowerCase();
		const attrSlice = trimmedInner.slice(tagName.length);
		const isSelfClosing =
			trimmedInner.endsWith("/") || VOID_ELEMENTS.has(tagName);
		const attributes = parseAttributes(attrSlice);

		i = tagEnd + 1;

		if (RAW_TEXT_ELEMENTS.has(tagName) && !isSelfClosing) {
			const { contentEnd, nextIndex } = findRawClosingTag(html, i, tagName);
			const element = createElementNode(tagName, attributes);
			if (contentEnd > i) {
				element.children.push(createTextNode(html.slice(i, contentEnd)));
			}
			currentParent().children.push(element);
			i = nextIndex;
			continue;
		}

		// HTML5 auto-closes an open <p> when a block-level element starts
		if (P_CLOSING_BLOCKS.has(tagName) && currentParent().tag === "p") {
			stack.pop();
		}

		const element = createElementNode(tagName, attributes);
		currentParent().children.push(element);

		if (!isSelfClosing) {
			stack.push(element);
		}
	}

	return root;
}
