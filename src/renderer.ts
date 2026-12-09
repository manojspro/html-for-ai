import type { ElementNode, HtmlNode, ResolvedOptions } from "./types.js";

const HEADING_PREFIXES: Readonly<Record<string, string>> = {
	h1: "# ",
	h2: "## ",
	h3: "### ",
	h4: "#### ",
	h5: "##### ",
	h6: "###### ",
};

function collapseInlineWhitespace(text: string): string {
	return text.replace(/[ \t\r\n]+/g, " ");
}

function escapeMarkdownCell(text: string): string {
	return text.replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
}

function detectCodeLanguage(node: ElementNode): string {
	const checkClassAttr = (el: ElementNode): string => {
		const cls = el.attributes.class ?? "";
		const langMatch = /(?:language-|lang-)([a-zA-Z0-9_+-]+)/i.exec(cls);
		if (langMatch?.[1]) {
			return langMatch[1].toLowerCase();
		}
		const dataLang =
			el.attributes["data-lang"] ?? el.attributes["data-language"];
		return dataLang ? dataLang.trim().toLowerCase() : "";
	};

	const direct = checkClassAttr(node);
	if (direct) {
		return direct;
	}

	for (const child of node.children) {
		if (
			child.kind === "element" &&
			(child.tag === "code" || child.tag === "span")
		) {
			const nested = checkClassAttr(child);
			if (nested) {
				return nested;
			}
		}
	}

	return "";
}

function extractRawText(nodes: readonly HtmlNode[]): string {
	let out = "";
	for (const node of nodes) {
		if (node.kind === "text") {
			out += node.value;
		} else {
			out += extractRawText(node.children);
		}
	}
	return out;
}

function wrapInline(content: string, marker: string): string {
	const trimmed = content.trim();
	if (!trimmed) {
		return "";
	}
	return `${marker}${trimmed}${marker}`;
}

interface TableRowData {
	cells: string[];
	isHeader: boolean;
}

function extractTableRows(tableNode: ElementNode): TableRowData[] {
	const rows: TableRowData[] = [];

	const visit = (node: HtmlNode, inHeaderSection: boolean): void => {
		if (node.kind !== "element") {
			return;
		}
		if (node.tag === "thead") {
			for (const child of node.children) {
				visit(child, true);
			}
			return;
		}
		if (node.tag === "tbody" || node.tag === "tfoot") {
			for (const child of node.children) {
				visit(child, false);
			}
			return;
		}
		if (node.tag === "tr") {
			const cells: string[] = [];
			let hasTh = inHeaderSection;
			for (const child of node.children) {
				if (
					child.kind === "element" &&
					(child.tag === "th" || child.tag === "td")
				) {
					if (child.tag === "th") {
						hasTh = true;
					}
					cells.push(escapeMarkdownCell(extractRawText(child.children)));
				}
			}
			if (cells.some((c) => c.length > 0)) {
				rows.push({ cells, isHeader: hasTh });
			}
			return;
		}
		for (const child of node.children) {
			visit(child, inHeaderSection);
		}
	};

	visit(tableNode, false);
	return rows;
}

function normalizeNewlines(markdown: string): string {
	return markdown
		.replace(/\r\n/g, "\n")
		.replace(/[ \t]+\n/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}

/**
 * Renders a filtered HTML AST into clean GitHub-Flavored Markdown.
 */
export function renderMarkdown(
	root: ElementNode,
	options: ResolvedOptions,
): string {
	const renderInlineChildren = (nodes: readonly HtmlNode[]): string => {
		let out = "";
		for (const node of nodes) {
			if (node.kind === "text") {
				out += collapseInlineWhitespace(node.value);
				continue;
			}
			out += renderInlineElement(node);
		}
		return out;
	};

	const renderInlineElement = (el: ElementNode): string => {
		switch (el.tag) {
			case "br":
				return "\n";
			case "strong":
			case "b":
				return wrapInline(renderInlineChildren(el.children), "**");
			case "em":
			case "i":
				return wrapInline(renderInlineChildren(el.children), "*");
			case "del":
			case "s":
			case "strike":
				return wrapInline(renderInlineChildren(el.children), "~~");
			case "code": {
				const raw = extractRawText(el.children);
				if (!raw) {
					return "";
				}
				const longestBacktickRun = Math.max(
					0,
					...(raw.match(/`+/g)?.map((m) => m.length) ?? []),
				);
				const fence = "`".repeat(longestBacktickRun + 1);
				const needsPad = raw.startsWith("`") || raw.endsWith("`");
				return needsPad ? `${fence} ${raw} ${fence}` : `${fence}${raw}${fence}`;
			}
			case "a": {
				const text = renderInlineChildren(el.children).trim();
				const href = (el.attributes.href ?? "").trim();
				if (options.stripLinks || !href || href.startsWith("javascript:")) {
					return text;
				}
				return text ? `[${text}](${href})` : href;
			}
			case "img": {
				if (options.stripImages) {
					return "";
				}
				const alt = (el.attributes.alt ?? "").trim();
				const src = (el.attributes.src ?? "").trim();
				if (src) {
					return `![${alt}](${src})`;
				}
				return options.keepImageAlt && alt ? alt : "";
			}
			default:
				return renderInlineChildren(el.children);
		}
	};

	const renderList = (listEl: ElementNode, depth: number): string => {
		const isOrdered = listEl.tag === "ol";
		const indent = "  ".repeat(depth);
		const lines: string[] = [];
		let itemIndex = 1;

		for (const child of listEl.children) {
			if (child.kind !== "element" || child.tag !== "li") {
				continue;
			}

			const prefix = isOrdered ? `${itemIndex}. ` : "- ";
			itemIndex++;

			const inlineParts: string[] = [];
			const nestedBlocks: string[] = [];

			for (const liChild of child.children) {
				if (
					liChild.kind === "element" &&
					(liChild.tag === "ul" || liChild.tag === "ol")
				) {
					nestedBlocks.push(renderList(liChild, depth + 1));
				} else if (liChild.kind === "element" && liChild.tag === "p") {
					const pText = renderInlineChildren(liChild.children).trim();
					if (pText) {
						inlineParts.push(pText);
					}
				} else {
					const part =
						liChild.kind === "text"
							? collapseInlineWhitespace(liChild.value)
							: renderInlineElement(liChild);
					if (part.trim()) {
						inlineParts.push(part.trim());
					}
				}
			}

			const firstLine = `${indent}${prefix}${inlineParts.join(" ").trim()}`;
			lines.push(firstLine);

			for (const nested of nestedBlocks) {
				lines.push(nested);
			}
		}

		return lines.join("\n");
	};

	const renderTable = (tableEl: ElementNode): string => {
		const rows = extractTableRows(tableEl);
		if (rows.length === 0) {
			return "";
		}

		const maxCols = Math.max(...rows.map((r) => r.cells.length));
		const role = (tableEl.attributes.role ?? "").toLowerCase();

		// Flatten single-column or presentation layout tables cleanly
		if (
			role === "presentation" ||
			maxCols <= 1 ||
			(rows.length === 1 && !rows[0]?.isHeader)
		) {
			return rows
				.map((r) => r.cells.filter(Boolean).join(" — "))
				.filter(Boolean)
				.join("\n\n");
		}

		const padRow = (cells: string[]): string[] => {
			const copy = [...cells];
			while (copy.length < maxCols) {
				copy.push("");
			}
			return copy;
		};

		const firstRow = rows[0];
		const headerRow = firstRow
			? padRow(firstRow.cells)
			: Array<string>(maxCols).fill("");
		const bodyRows = (firstRow?.isHeader ? rows.slice(1) : rows).map((r) =>
			padRow(r.cells),
		);

		const formatMdRow = (cells: string[]): string => `| ${cells.join(" | ")} |`;
		const separator = `| ${Array<string>(maxCols).fill("---").join(" | ")} |`;

		const lines = [formatMdRow(headerRow), separator];
		for (const br of bodyRows) {
			lines.push(formatMdRow(br));
		}
		return lines.join("\n");
	};

	const renderBlockElement = (el: ElementNode): string => {
		const headingPrefix = HEADING_PREFIXES[el.tag];
		if (headingPrefix !== undefined) {
			const text = renderInlineChildren(el.children)
				.replace(/\s+/g, " ")
				.trim();
			return text ? `${headingPrefix}${text}` : "";
		}

		switch (el.tag) {
			case "p": {
				const text = renderInlineChildren(el.children).trim();
				return text;
			}
			case "blockquote": {
				const inner = renderBlockChildren(el.children).trim();
				if (!inner) {
					return "";
				}
				return inner
					.split("\n")
					.map((line) => (line.trim() ? `> ${line}` : ">"))
					.join("\n");
			}
			case "pre": {
				const lang = detectCodeLanguage(el);
				const rawCode = extractRawText(el.children).replace(/\r\n/g, "\n");
				const cleanCode = rawCode.replace(/^\n+|\n+$/g, "");
				const longestBacktickRun = Math.max(
					3,
					...(cleanCode.match(/`+/g)?.map((m) => m.length + 1) ?? [3]),
				);
				const fence = "`".repeat(longestBacktickRun);
				return `${fence}${lang}\n${cleanCode}\n${fence}`;
			}
			case "ul":
			case "ol":
				return renderList(el, 0);
			case "table":
				return renderTable(el);
			case "hr":
				return "---";
			default:
				return renderBlockChildren(el.children);
		}
	};

	const renderBlockChildren = (nodes: readonly HtmlNode[]): string => {
		const blocks: string[] = [];
		let inlineBuffer: HtmlNode[] = [];

		const flushInline = (): void => {
			if (inlineBuffer.length === 0) {
				return;
			}
			const rendered = renderInlineChildren(inlineBuffer).trim();
			inlineBuffer = [];
			if (rendered) {
				blocks.push(rendered);
			}
		};

		for (const node of nodes) {
			if (node.kind === "text") {
				if (node.value.trim().length > 0) {
					inlineBuffer.push(node);
				}
				continue;
			}

			const isBlock =
				HEADING_PREFIXES[node.tag] !== undefined ||
				[
					"p",
					"div",
					"section",
					"article",
					"main",
					"header",
					"blockquote",
					"pre",
					"ul",
					"ol",
					"table",
					"hr",
				].includes(node.tag);

			if (isBlock) {
				flushInline();
				const blockOut = renderBlockElement(node).trim();
				if (blockOut) {
					blocks.push(blockOut);
				}
			} else {
				inlineBuffer.push(node);
			}
		}

		flushInline();
		return blocks.join("\n\n");
	};

	return normalizeNewlines(renderBlockChildren(root.children));
}
